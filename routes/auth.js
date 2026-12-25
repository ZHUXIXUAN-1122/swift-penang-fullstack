const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db/pool');

const router = express.Router();

const fail = (res, code, error) => res.status(code).json({ success: false, error });

// Regenerate the session ID on login to prevent session fixation
function startSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.user = { id: user.id, name: user.name, role: user.role };
      resolve(req.session.user);
    });
  });
}

router.post('/register', async (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (name.length < 2 || name.length > 80) return fail(res, 400, 'Name must be 2 to 80 characters');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, 'Invalid email');
  if (password.length < 8 || password.length > 72) return fail(res, 400, 'Password must be 8 to 72 characters');

  const hash = await bcrypt.hash(password, 10);

  // Parameterized query; role is always the database default (participant)
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, role`,
    [name, email, hash]
  );
  if (!result.rows[0]) return fail(res, 409, 'Email already registered');

  const user = await startSession(req, result.rows[0]);
  res.status(201).json({ success: true, data: user });
});

router.post('/login', async (req, res) => {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  const ok = user && await bcrypt.compare(password, user.password_hash);
  if (!ok) return fail(res, 401, 'Wrong email or password');

  res.json({ success: true, data: await startSession(req, user) });
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.json({ success: true, data: {} });
  });
});

router.get('/me', (req, res) => {
  if (!req.session.user) return fail(res, 401, 'Not logged in');
  res.json({ success: true, data: req.session.user });
});

module.exports = router;
