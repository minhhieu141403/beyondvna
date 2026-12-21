const crypto = require('crypto');
const db = require('./db');

const SESSION_MS = 14 * 24 * 3600 * 1000;
const newId = () => crypto.randomBytes(8).toString('hex');

function hashPw(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 64);
  return salt.toString('hex') + ':' + h.toString('hex');
}
function checkPw(pw, stored) {
  if (!stored) return false;
  const [s, h] = stored.split(':');
  const x = crypto.scryptSync(pw, Buffer.from(s, 'hex'), 64);
  const y = Buffer.from(h, 'hex');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Mỗi ứng dụng dùng một tên cookie riêng (cửa hàng: "sid", quản trị: "asid")
// để phiên đăng nhập của khách và của admin không lẫn vào nhau dù cùng chạy trên localhost.
function makeAuth(cookie) {
  function createSession(res, userId) {
    const t = crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)').run(t, userId, Date.now() + SESSION_MS);
    res.cookie(cookie, t, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: SESSION_MS });
  }
  function destroySession(req, res) {
    if (req.cookies && req.cookies[cookie]) db.prepare('DELETE FROM sessions WHERE token = ?').run(req.cookies[cookie]);
    res.clearCookie(cookie);
  }
  function attachUser(req, res, next) {
    req.user = null;
    const t = req.cookies && req.cookies[cookie];
    if (t) {
      const u = db.prepare(`SELECT u.id, u.email, u.name, u.phone, u.role FROM sessions s
        JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?`).get(t, Date.now());
      if (u) req.user = u;
    }
    next();
  }
  const requireUser = (req, res, next) => req.user ? next() : res.status(401).json({ error: 'Cần đăng nhập' });
  const requireAdmin = (req, res, next) =>
    req.user && req.user.role === 'admin' ? next() : res.status(req.user ? 403 : 401).json({ error: 'Cần quyền quản trị' });
  return { createSession, destroySession, attachUser, requireUser, requireAdmin };
}

// Tạo tài khoản admin đầu tiên từ ADMIN_EMAIL + ADMIN_PASSWORD trong .env
function seedAdmin() {
  db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const pw = process.env.ADMIN_PASSWORD || '';
  if (!email || !pw) { console.warn('CẢNH BÁO: chưa đặt ADMIN_EMAIL / ADMIN_PASSWORD trong .env, chưa có tài khoản quản trị.'); return; }
  const u = db.prepare('SELECT id, role FROM users WHERE email = ?').get(email);
  if (!u) {
    db.prepare('INSERT OR IGNORE INTO users(id,email,name,password_hash,role,created_at) VALUES(?,?,?,?,?,?)')
      .run(newId(), email, 'Quản trị viên', hashPw(pw), 'admin', new Date().toISOString());
    console.log('Đã tạo tài khoản quản trị: ' + email);
  } else if (u.role !== 'admin') {
    console.warn('Email ' + email + ' đã tồn tại với vai trò khách hàng nên KHÔNG tự nâng quyền. Hãy dùng email khác cho ADMIN_EMAIL.');
  }
}

module.exports = { newId, hashPw, checkPw, makeAuth, seedAdmin };
