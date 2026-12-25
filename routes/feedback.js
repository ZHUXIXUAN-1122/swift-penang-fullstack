const express = require('express');
const crypto = require('crypto');
const pool = require('../db/pool');

const router = express.Router();
const fail = (res, code, error) => res.status(code).json({ success: false, error });

function makeReference() {
  // YYMMDD in Malaysia time
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
  return `SP-${day.replace(/-/g, '').slice(2)}-${crypto.randomInt(1000, 10000)}`;
}

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

router.post('/', async (req, res) => {
  const body = req.body || {};
  const text = (key) => String(body[key] || '').trim();
  const [name, email, phone, role, area, category, location, observed, description] =
    ['name', 'email', 'phone', 'role', 'area', 'category', 'location', 'observed', 'description'].map(text);

  // Server-side validation (browser checks can be bypassed)
  if (name.length < 2 || name.length > 80) return fail(res, 400, 'Please enter your name.');
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, 'Invalid email.');
  if (phone && !/^[0-9+\-\s]{9,15}$/.test(phone)) return fail(res, 400, 'Invalid phone number.');
  if (![role, area, category].every((v) => v && v.length <= 60)) return fail(res, 400, 'Please complete all choices.');
  if (location.length < 5 || location.length > 200) return fail(res, 400, 'Please describe the location.');
  if (description.length < 20 || description.length > 500) return fail(res, 400, 'Description must be 20 to 500 characters.');
  if (observed && !isDate(observed)) return fail(res, 400, 'Invalid date.');

  // Parameterized query; retries if a reference number is already taken
  for (let attempt = 0; attempt < 5; attempt++) {
    const result = await pool.query(
      `WITH new_row AS (
         INSERT INTO feedback (ref, name, email, phone, reporter_role, area, category, location, observed, description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (ref) DO NOTHING RETURNING id, ref
       ), history AS (
         INSERT INTO feedback_history (feedback_id, status, note)
         SELECT id, 'Submitted', 'Concern received. A community officer will review it.' FROM new_row
       )
       SELECT ref FROM new_row`,
      [makeReference(), name, email, phone || null, role, area, category, location, observed || null, description]
    );
    if (result.rows[0]) return res.status(201).json({ success: true, data: result.rows[0] });
  }
  fail(res, 500, 'Please try again.');
});

// Public tracking: never returns name, email or phone
router.get('/:ref', async (req, res) => {
  const found = await pool.query(
    'SELECT id, ref, category, area, location, description, status, created_at FROM feedback WHERE ref = $1',
    [req.params.ref.toUpperCase()]
  );
  if (!found.rows[0]) return fail(res, 404, 'Not found');
  const { id, ...concern } = found.rows[0];
  const history = await pool.query(
    'SELECT status, note, created_at FROM feedback_history WHERE feedback_id = $1 ORDER BY created_at, id', [id]
  );
  res.json({ success: true, data: { ...concern, history: history.rows } });
});

module.exports = router;
