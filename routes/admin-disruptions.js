const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });
const fields = ['status', 'type', 'location', 'area', 'start_date', 'end_date', 'impact', 'alternate'];
const statuses = ['Active', 'Scheduled', 'Resolved'];
const types = ['Road Closure', 'Pedestrian Access', 'Business Access'];

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;

function read(body = {}) {
  const values = fields.map((f) => String(body[f] || '').trim());
  const [status, type, , , start, end] = values;
  // The public page inserts this text as HTML, so angle brackets are refused
  const ok = values.every((v) => v && v.length <= 500 && !/[<>]/.test(v)) &&
    statuses.includes(status) && types.includes(type) && isDate(start) && isDate(end) && start <= end;
  return ok ? values : null;
}
const validId = (id) => /^[1-9]\d{0,8}$/.test(id);
const invalid = 'Complete every field, without < or >, and end on or after the start date';

router.get('/', requireAdmin, async (req, res) => {
  const result = await pool.query(
    `SELECT id, status, type, location, area, to_char(start_date, 'YYYY-MM-DD') AS start_date,
     to_char(end_date, 'YYYY-MM-DD') AS end_date, impact, alternate
     FROM disruptions ORDER BY start_date DESC, id DESC`);
  res.json({ success: true, data: result.rows });
});

router.post('/', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!values) return fail(res, 400, invalid);
  await pool.query(
    'INSERT INTO disruptions (status, type, location, area, start_date, end_date, impact, alternate) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', values);
  res.status(201).json({ success: true, data: {} });
});

router.put('/:id', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!validId(req.params.id) || !values) return fail(res, 400, invalid);
  const result = await pool.query(
    'UPDATE disruptions SET status=$1, type=$2, location=$3, area=$4, start_date=$5, end_date=$6, impact=$7, alternate=$8 WHERE id=$9',
    [...values, req.params.id]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, 'Invalid id');
  const result = await pool.query('DELETE FROM disruptions WHERE id=$1', [req.params.id]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

module.exports = router;
