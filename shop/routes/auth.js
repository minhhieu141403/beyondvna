const router = require('express').Router();
const db = require('../../shared/db');
const limit = require('../../shared/limit');
const { newId, hashPw, checkPw } = require('../../shared/auth');
const { createSession, destroySession, requireUser } = require('../session');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const pub = u => u && { id: u.id, email: u.email, name: u.name, phone: u.phone, role: u.role };

router.get('/config', (req, res) => res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || '' }));
router.get('/me', (req, res) => res.json({ user: pub(req.user) }));

router.post('/register', limit(10, 15 * 60e3), (req, res) => {
  const b = req.body || {};
  const email = String(b.email || '').trim().toLowerCase();
  const name = String(b.name || '').trim().slice(0, 100);
  const phone = String(b.phone || '').trim().slice(0, 30);
  const pw = String(b.password || '');
  if (!EMAIL.test(email)) return res.status(400).json({ error: 'Email không hợp lệ' });
  if (!name) return res.status(400).json({ error: 'Vui lòng nhập họ tên' });
  if (pw.length < 8) return res.status(400).json({ error: 'Mật khẩu tối thiểu 8 ký tự' });
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return res.status(409).json({ error: 'Email này đã được đăng ký' });
  const id = newId();
  db.prepare('INSERT INTO users(id,email,name,phone,password_hash,role,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(id, email, name, phone, hashPw(pw), 'customer', new Date().toISOString());
  createSession(res, id);
  res.json({ user: pub({ id, email, name, phone, role: 'customer' }) });
});

router.post('/login', limit(10, 15 * 60e3), (req, res) => {
  const b = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(b.email || '').trim().toLowerCase());
  if (u && !u.password_hash) return res.status(401).json({ error: 'Tài khoản này đăng nhập bằng Google' });
  if (!u || !checkPw(String(b.password || ''), u.password_hash)) return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
  createSession(res, u.id);
  res.json({ user: pub(u) });
});

// Đăng nhập / đăng ký bằng Google (Google Identity Services gửi lên "credential" là ID token)
router.post('/google', limit(20, 15 * 60e3), async (req, res) => {
  const cid = process.env.GOOGLE_CLIENT_ID;
  if (!cid) return res.status(503).json({ error: 'Chưa cấu hình đăng nhập Google' });
  let p;
  try {
    const { OAuth2Client } = require('google-auth-library');
    const t = await new OAuth2Client(cid).verifyIdToken({ idToken: String((req.body || {}).credential || ''), audience: cid });
    p = t.getPayload();
  } catch (e) { return res.status(401).json({ error: 'Đăng nhập Google không hợp lệ' }); }
  if (!p || !p.sub || !p.email || p.email_verified !== true) return res.status(401).json({ error: 'Email Google chưa được xác minh' });
  const email = p.email.toLowerCase();
  // Google sub là định danh ổn định. Không liên kết lại theo email đã đổi chủ.
  let u = db.prepare('SELECT * FROM users WHERE google_id = ?').get(p.sub);
  if (!u) {
    u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (u && (u.google_id || (!email.endsWith('@gmail.com') && !p.hd))) {
      return res.status(409).json({ error: 'Không thể tự liên kết email này. Hãy dùng cách đăng nhập ban đầu.' });
    }
  }
  if (u && u.role !== 'customer') {
    return res.status(403).json({ error: 'Đăng nhập Google chỉ dành cho khách hàng.' });
  }
  if (u) {
    if (!u.google_id) db.prepare('UPDATE users SET google_id = ? WHERE id = ?').run(p.sub, u.id);
  } else {
    const id = newId();
    const name = String(p.name || email.split('@')[0]).slice(0, 100);
    db.prepare('INSERT INTO users(id,email,name,google_id,role,created_at) VALUES(?,?,?,?,?,?)')
      .run(id, email, name, p.sub, 'customer', new Date().toISOString());
    u = { id, email, name, phone: '', role: 'customer' };
  }
  createSession(res, u.id);
  res.json({ user: pub(u) });
});

router.post('/logout', (req, res) => { destroySession(req, res); res.json({ ok: true }); });

router.patch('/me', requireUser, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || req.user.name).trim().slice(0, 100) || req.user.name;
  const phone = String(b.phone == null ? req.user.phone : b.phone).trim().slice(0, 30);
  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(name, phone, req.user.id);
  res.json({ user: pub({ ...req.user, name, phone }) });
});

module.exports = router;
