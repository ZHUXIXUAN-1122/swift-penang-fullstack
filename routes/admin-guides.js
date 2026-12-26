const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });
const fields = ['type', 'area', 'title', 'summary'];
const types = ['Road Closures', 'Pedestrian Access', 'Business Access'];

function read(body = {}) {
  const values = fields.map((f) => String(body[f] || '').trim());
  // The public page inserts this text as HTML, so angle brackets are refused
  const ok = values.every((v) => v && v.length <= 500 && !/[<>]/.test(v)) && types.includes(values[0]);
  return ok ? values : null;
}
const validId = (id) => /^[1-9]\d{0,8}$/.test(id);
const invalid = 'Complete every field, without < or >';

router.get('/', requireAdmin, async (req, res) => {
  const result = await pool.query(
    'SELECT id, type, area, title, summary FROM access_guides ORDER BY id DESC');
  res.json({ success: true, data: result.rows });
});

router.post('/', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!values) return fail(res, 400, invalid);
  await pool.query(
    'INSERT INTO access_guides (type, area, title, summary) VALUES ($1,$2,$3,$4)', values);
  res.status(201).json({ success: true, data: {} });
});

router.put('/:id', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!validId(req.params.id) || !values) return fail(res, 400, invalid);
  const result = await pool.query(
    'UPDATE access_guides SET type=$1, area=$2, title=$3, summary=$4 WHERE id=$5',
    [...values, req.params.id]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, 'Invalid id');
  const result = await pool.query('DELETE FROM access_guides WHERE id=$1', [req.params.id]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

module.exports = router;
