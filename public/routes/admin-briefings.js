const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });
const validId = (id) => /^[1-9]\d{0,8}$/.test(id);
const invalid = 'Complete every field, without < or >. Capacity is 1 to 10000';

function read(body = {}) {
  const [title, description, venue, startsAt] =
    ['title', 'description', 'venue', 'starts_at'].map((f) => String(body[f] || '').trim());
  const capacity = Number(body.capacity);
  const textOk = [title, description, venue].every((v) => v && v.length <= 500 && !/[<>]/.test(v));
  const day = startsAt.slice(0, 10);
  const timeOk = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(startsAt) &&
    !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
  if (!textOk || !timeOk || !Number.isInteger(capacity) || capacity < 1 || capacity > 10000) return null;
  return [title, description, venue, startsAt, capacity];
}

router.get('/', requireAdmin, async (req, res) => {
  const result = await pool.query(
    `SELECT b.id, b.title, b.description, b.venue, b.capacity,
            to_char(b.starts_at AT TIME ZONE 'Asia/Kuala_Lumpur', 'YYYY-MM-DD"T"HH24:MI') AS starts_at,
            COUNT(r.id)::int AS registered
     FROM briefings b LEFT JOIN registrations r ON r.briefing_id = b.id
     GROUP BY b.id ORDER BY b.starts_at`);
  res.json({ success: true, data: result.rows });
});

router.post('/', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!values) return fail(res, 400, invalid);
  await pool.query(
    `INSERT INTO briefings (title, description, venue, starts_at, capacity)
     VALUES ($1, $2, $3, $4::timestamp AT TIME ZONE 'Asia/Kuala_Lumpur', $5)`, values);
  res.status(201).json({ success: true, data: {} });
});

// Locks the session first, so nobody can register while it is being changed
async function withLock(res, id, task) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const found = await client.query('SELECT id FROM briefings WHERE id = $1 FOR UPDATE', [id]);
    if (!found.rows[0]) {
      await client.query('ROLLBACK');
      return fail(res, 404, 'Session not found');
    }
    const count = await client.query('SELECT COUNT(*)::int AS n FROM registrations WHERE briefing_id = $1', [id]);
    const error = await task(client, count.rows[0].n);
    await client.query(error ? 'ROLLBACK' : 'COMMIT');
    if (error) return fail(res, 409, error);
    res.json({ success: true, data: {} });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

router.put('/:id', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!validId(req.params.id) || !values) return fail(res, 400, invalid);
  await withLock(res, req.params.id, async (client, registered) => {
    if (values[4] < registered) return `${registered} people are already registered`;
    await client.query(
      `UPDATE briefings SET title = $1, description = $2, venue = $3,
       starts_at = $4::timestamp AT TIME ZONE 'Asia/Kuala_Lumpur', capacity = $5 WHERE id = $6`,
      [...values, req.params.id]);
  });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, 'Invalid id');
  await withLock(res, req.params.id, async (client, registered) => {
    if (registered) return 'People have registered, so this session cannot be deleted';
    await client.query('DELETE FROM briefings WHERE id = $1', [req.params.id]);
  });
});

module.exports = router;
