function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'unauthenticated' });
  // req.user.is_admin may be 1/0 or boolean
  const isAdmin = req.user.is_admin === 1 || req.user.is_admin === true || req.user.is_admin === '1';
  if (!isAdmin) return res.status(403).json({ error: 'forbidden' });
  return next();
}

module.exports = requireAdmin;
