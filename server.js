require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const pool = require('./db/pool');
const { getCsrfToken, csrfProtection } = require('./middleware/csrf');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Render sits behind a proxy; needed for secure cookies
app.set('trust proxy', 1);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Server-side sessions stored in PostgreSQL
app.use(session({
  store: new PgStore({ pool, createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 2 * 60 * 60 * 1000
  }
}));

// CSRF protection: must come after the session and before the routes
app.get('/api/csrf-token', getCsrfToken);
app.use('/api', csrfProtection);

app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/briefings'));
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api', require('./routes/public-data'));
app.use('/api/admin/updates', require('./routes/admin-updates'));
app.use('/api/admin/feedback', require('./routes/admin-feedback'));
app.use('/api/admin/disruptions', require('./routes/admin-disruptions'));
app.use('/api/admin/guides', require('./routes/admin-guides'));
app.use('/api/admin/briefings', require('./routes/admin-briefings'));
app.use('/api/admin/tasks', require('./routes/admin-tasks'));
app.use('/api/admin/checkin', require('./routes/admin-checkin'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/admin', require('./routes/export'));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, error: 'Server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
