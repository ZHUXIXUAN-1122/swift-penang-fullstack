const express = require('express');
const crypto = require('crypto');
const QRCode = require('qrcode');
const pool = require('../db/pool');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });

function requireLogin(req, res, next) {
  if (!req.session.user) return fail(res, 401, 'Please log in first');
  next();
}

router.get('/briefings', async (req, res) => {
  const result = await pool.query(
    `SELECT b.id, b.title, b.description, b.venue, b.starts_at,
            b.capacity - COUNT(r.id)::int AS places_left
     FROM briefings b LEFT JOIN registrations r ON r.briefing_id = b.id
     GROUP BY b.id ORDER BY b.starts_at`
  );
  res.json({ success: true, data: result.rows });
});

router.post('/briefings/:id/register', requireLogin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return fail(res, 400, 'Invalid session');

  // Transaction with a row lock so a session cannot be overbooked
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const session = await client.query('SELECT capacity FROM briefings WHERE id = $1 FOR UPDATE', [id]);
    if (!session.rows[0]) {
      await client.query('ROLLBACK');
      return fail(res, 404, 'Session not found');
    }
    const taken = await client.query('SELECT COUNT(*)::int AS n FROM registrations WHERE briefing_id = $1', [id]);
    if (taken.rows[0].n >= session.rows[0].capacity) {
      await client.query('ROLLBACK');
      return fail(res, 409, 'Session is full');
    }
    const inserted = await client.query(
      `INSERT INTO registrations (briefing_id, user_id, qr_code) VALUES ($1, $2, $3)
       ON CONFLICT (briefing_id, user_id) DO NOTHING RETURNING id`,
      [id, req.session.user.id, crypto.randomUUID()]
    );
    await client.query('COMMIT');
    if (!inserted.rows[0]) return fail(res, 409, 'You have already registered');
    res.status(201).json({ success: true, data: {} });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

router.get('/registrations/me', requireLogin, async (req, res) => {
  const result = await pool.query(
    `SELECT b.title, b.venue, b.starts_at, r.qr_code, r.checked_in_at
     FROM registrations r JOIN briefings b ON b.id = r.briefing_id
     WHERE r.user_id = $1 ORDER BY b.starts_at`,
    [req.session.user.id]
  );
  const data = await Promise.all(result.rows.map(async (row) => ({
    ...row,
    qr_image: await QRCode.toDataURL(row.qr_code)
  })));
  res.json({ success: true, data });
});

module.exports = router;
