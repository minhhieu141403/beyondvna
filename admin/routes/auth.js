const router = require('express').Router();
const db = require('../../shared/db');
const limit = require('../../shared/limit');
const { checkPw } = require('../../shared/auth');
const { createSession, destroySession } = require('../session');

const pub = u => u && { id: u.id, email: u.email, name: u.name, role: u.role };
const shopUrl = () => 'http://localhost:' + (process.env.SHOP_PORT || 3000);

router.get('/me', (req, res) => res.json({ user: req.user && req.user.role === 'admin' ? pub(req.user) : null, shopUrl: shopUrl() }));

router.post('/login', limit(10, 15 * 60e3), (req, res) => {
  const b = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(b.email || '').trim().toLowerCase());
  if (!u || !checkPw(String(b.password || ''), u.password_hash)) return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
  if (u.role !== 'admin') return res.status(403).json({ error: 'Tài khoản này không có quyền quản trị' });
  createSession(res, u.id);
  res.json({ user: pub(u) });
});

router.post('/logout', (req, res) => { destroySession(req, res); res.json({ ok: true }); });

module.exports = router;
