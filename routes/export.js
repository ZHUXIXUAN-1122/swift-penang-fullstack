const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

// Role-based access: only admins can export
function requireAdmin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ success: false, error: 'Please log in first' });
  if (req.session.user.role !== 'admin') return res.status(403).json({ success: false, error: 'Admins only' });
  next();
}

const reports = {
  feedback: `SELECT ref, name, email, reporter_role, area, category, location, description, status,
             to_char(created_at AT TIME ZONE 'Asia/Kuala_Lumpur', 'YYYY-MM-DD HH24:MI') AS submitted
             FROM feedback ORDER BY created_at`,
  registrations: `SELECT b.title AS session, u.name, u.email,
             to_char(r.registered_at AT TIME ZONE 'Asia/Kuala_Lumpur', 'YYYY-MM-DD HH24:MI') AS registered,
             CASE WHEN r.checked_in_at IS NULL THEN 'No' ELSE 'Yes' END AS attended
             FROM registrations r
             JOIN users u ON u.id = r.user_id
             JOIN briefings b ON b.id = r.briefing_id
             ORDER BY b.title, u.name`
};

// Quote every cell, and stop spreadsheet programs from running user text as a formula
function cell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

router.get('/export.csv', requireAdmin, async (req, res) => {
  const type = req.query.type === 'registrations' ? 'registrations' : 'feedback';
  const result = await pool.query(reports[type]);
  const headers = result.fields.map((field) => field.name);
  const lines = [headers, ...result.rows.map((row) => headers.map((h) => row[h]))]
    .map((row) => row.map(cell).join(','));

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${type}.csv"`);
  res.send('\uFEFF' + lines.join('\r\n'));
});

module.exports = router;
