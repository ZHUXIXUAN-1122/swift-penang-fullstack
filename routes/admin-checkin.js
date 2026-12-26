const express = require('express');
const pool = require('../db/pool');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });
const time = (column) => `to_char(${column} AT TIME ZONE 'Asia/Kuala_Lumpur', 'DD Mon YYYY, HH12:MI AM')`;
const details = `SELECT u.name, b.title AS session, ${time('r.checked_in_at')} AS checked_in
  FROM registrations r JOIN users u ON u.id = r.user_id JOIN briefings b ON b.id = r.briefing_id
  WHERE r.qr_code = $1`;

router.post('/', requireAdmin, async (req, res) => {
  const code = String(req.body?.code || '').trim().toLowerCase();
  if (!code || code.length > 100) return fail(res, 400, 'Enter the code from the pass');

  // Only an unused code is updated, so two staff cannot check in the same pass twice
  const updated = await pool.query(
    'UPDATE registrations SET checked_in_at = now() WHERE qr_code = $1 AND checked_in_at IS NULL', [code]);
  const found = (await pool.query(details, [code])).rows[0];
  if (!found) return fail(res, 404, 'Code not found');
  if (!updated.rowCount) return fail(res, 409, `Already checked in: ${found.name}, ${found.checked_in}`);
  res.json({ success: true, data: found });
});

module.exports = router;
