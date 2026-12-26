const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });
const fields = ['published_date', 'location', 'category', 'title', 'summary'];

function read(body = {}) {
  const values = fields.map((f) => String(body[f] || '').trim());
  const date = values[0];
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
  return validDate && values.every((v) => v && v.length <= 500) ? values : null;
}
const validId = (id) => /^[1-9]\d{0,8}$/.test(id);

router.get('/', requireAdmin, async (req, res) => {
  const result = await pool.query(
    `SELECT id, to_char(published_date, 'YYYY-MM-DD') AS published_date, location, category, title, summary
     FROM construction_updates ORDER BY published_date DESC, id DESC`);
  res.json({ success: true, data: result.rows });
});

router.post('/', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!values) return fail(res, 400, 'Please complete every field');
  await pool.query(
    'INSERT INTO construction_updates (published_date, location, category, title, summary) VALUES ($1,$2,$3,$4,$5)', values);
  res.status(201).json({ success: true, data: {} });
});

router.put('/:id', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!validId(req.params.id) || !values) return fail(res, 400, 'Please complete every field');
  const result = await pool.query(
    'UPDATE construction_updates SET published_date=$1, location=$2, category=$3, title=$4, summary=$5 WHERE id=$6',
    [...values, req.params.id]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, 'Invalid id');
  const result = await pool.query('DELETE FROM construction_updates WHERE id=$1', [req.params.id]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

module.exports = router;
