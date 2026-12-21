// Giới hạn số lần gọi theo IP + đường dẫn (chống dò mật khẩu, spam)
const hits = new Map();

module.exports = (max, windowMs) => (req, res, next) => {
  const key = req.ip + '|' + req.baseUrl + req.path;
  const now = Date.now();
  const r = hits.get(key);
  if (!r || now - r.t > windowMs) { hits.set(key, { n: 1, t: now }); return next(); }
  if (++r.n > max) return res.status(429).json({ error: 'Bạn thao tác quá nhanh, hãy thử lại sau ít phút' });
  next();
};

setInterval(() => {
  const n = Date.now();
  for (const [k, v] of hits) if (n - v.t > 3600e3) hits.delete(k);
}, 600e3).unref();
