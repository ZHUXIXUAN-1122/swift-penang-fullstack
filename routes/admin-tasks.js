const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });
const validId = (id) => /^[1-9]\d{0,8}$/.test(id);
const invalid = 'Choose a briefing, type and status, and enter a title';

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;

function read(body = {}) {
  const [briefing, title, type, assignee, status, due] =
    ['briefing_id', 'title', 'type', 'assignee', 'status', 'due_date'].map((f) => String(body[f] || '').trim());
  const ok = validId(briefing) && title && title.length <= 500 && assignee.length <= 100 &&
    !/[<>]/.test(title + assignee) && ['task', 'logistics'].includes(type) &&
    ['To Do', 'In Progress', 'Done'].includes(status) && (!due || isDate(due));
  return ok ? [briefing, title, type, assignee || null, status, due || null] : null;
}

router.get('/', requireAdmin, async (req, res) => {
  const result = await pool.query(
    `SELECT t.id, t.briefing_id, b.title AS briefing, t.title, t.type, t.assignee, t.status,
            to_char(t.due_date, 'YYYY-MM-DD') AS due_date
     FROM tasks t JOIN briefings b ON b.id = t.briefing_id
     ORDER BY t.due_date NULLS LAST, t.id`);
  res.json({ success: true, data: result.rows });
});

// Inserting from the briefings table means an unknown briefing adds nothing
router.post('/', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!values) return fail(res, 400, invalid);
  const result = await pool.query(
    `INSERT INTO tasks (briefing_id, title, type, assignee, status, due_date)
     SELECT id, $2, $3, $4, $5, $6::date FROM briefings WHERE id = $1`, values);
  if (!result.rowCount) return fail(res, 404, 'Briefing not found');
  res.status(201).json({ success: true, data: {} });
});

router.put('/:id', requireAdmin, async (req, res) => {
  const values = read(req.body);
  if (!validId(req.params.id) || !values) return fail(res, 400, invalid);
  const result = await pool.query(
    `UPDATE tasks SET briefing_id = b.id, title = $2, type = $3, assignee = $4, status = $5, due_date = $6::date
     FROM briefings b WHERE b.id = $1 AND tasks.id = $7`, [...values, req.params.id]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, 'Invalid id');
  const result = await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

module.exports = router;
