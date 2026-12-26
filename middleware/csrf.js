const crypto = require('crypto');

function getCsrfToken(req, res) {
  req.session.csrfToken ||= crypto.randomBytes(32).toString('hex');
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: { csrfToken: req.session.csrfToken } });
}

function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const sent = Buffer.from(req.get('X-CSRF-Token') || '');
  const expected = Buffer.from(req.session?.csrfToken || '');

  if (expected.length && sent.length === expected.length &&
      crypto.timingSafeEqual(sent, expected)) return next();

  res.status(403).json({ success: false, error: 'Invalid CSRF token' });
}

module.exports = { getCsrfToken, csrfProtection };
