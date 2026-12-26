const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });
const statuses = ['Submitted', 'In Progress', 'Resolved'];

router.get('/', requireAdmin, async (req, res) => {
  const result = await pool.query(
    `SELECT id, ref, name, email, phone, area, category, location, description, status,
     to_char(created_at AT TIME ZONE 'Asia/Kuala_Lumpur', 'DD Mon YYYY') AS created
     FROM feedback ORDER BY created_at DESC`);
  res.json({ success: true, data: result.rows });
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const status = String(req.body?.status || '');
  const note = String(req.body?.note || '').trim();
  if (!/^[1-9]\d{0,8}$/.test(req.params.id) || !statuses.includes(status) || !note || note.length > 500) {
    return fail(res, 400, 'Choose a status and write a note');
  }
  // One statement, so the status and its history are saved together or not at all
  const result = await pool.query(
    `WITH changed AS (
       UPDATE feedback SET status = $1 WHERE id = $2 RETURNING id, status
     )
     INSERT INTO feedback_history (feedback_id, status, note)
     SELECT id, status, $3 FROM changed RETURNING feedback_id`,
    [status, req.params.id, note]);
  if (!result.rowCount) return fail(res, 404, 'Not found');
  res.json({ success: true, data: {} });
});

module.exports = router;
