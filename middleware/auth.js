function requireAdmin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ success: false, error: 'Please log in first' });
  if (req.session.user.role !== 'admin') return res.status(403).json({ success: false, error: 'Admins only' });
  next();
}

module.exports = { requireAdmin };
