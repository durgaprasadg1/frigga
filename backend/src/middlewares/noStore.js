// API responses are per-user and must never be kept by shared caches.
module.exports = function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
};
