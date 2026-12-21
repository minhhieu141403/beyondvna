const router = require('express').Router();
const db = require('../../shared/db');
const limit = require('../../shared/limit');
const { orderFromRow } = require('../../shared/models');
const { requireUser } = require('../session');

const digits = s => String(s || '').replace(/\D/g, '');

// Khách đặt hàng: không cần đăng nhập. Nếu đã đăng nhập thì đơn gắn với tài khoản để theo dõi.
router.post('/', limit(20, 3600e3), (req, res) => {
  const b = req.body || {}, c = b.customer || {};
  if (!c.name || !c.phone || !c.address) return res.status(400).json({ error: 'Thiếu thông tin giao hàng' });
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50) return res.status(400).json({ error: 'Giỏ hàng trống' });
  const items = b.items.map(i => ({
    name: String(i.name || '').slice(0, 200), price: Math.max(0, Math.round(Number(i.price) || 0)),
    qty: Math.min(99, Math.max(1, Math.round(Number(i.qty) || 1))),
    color: String(i.color || '').slice(0, 60), engrave: String(i.engrave || '').slice(0, 30), mode: i.mode === 'stamp' ? 'stamp' : 'laser'
  }));
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = Math.min(Math.max(0, Math.round(Number(b.discount) || 0)), Math.round(subtotal * 0.05));
  const id = 'DH' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  db.prepare(`INSERT INTO orders(id,user_id,created_at,status,customer,note,payment,items,subtotal,discount,total)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, req.user ? req.user.id : null, new Date().toISOString(), 'new',
    JSON.stringify({ name: String(c.name).slice(0, 120), phone: String(c.phone).slice(0, 30), email: String(c.email || '').slice(0, 120),
      address: String(c.address).slice(0, 400), street: c.street || '', ward: c.ward || '', district: c.district || '', province: c.province || '' }),
    String(b.note || '').slice(0, 500), b.payment === 'bank' ? 'bank' : 'cod',
    JSON.stringify(items), subtotal, discount, subtotal - discount);
  res.json({ ok: true, id });
});

// Đơn của tôi (đã đăng nhập)
router.get('/mine', requireUser, (req, res) => {
  res.json(db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id).map(orderFromRow));
});

// Tra cứu đơn không cần đăng nhập: mã đơn + số điện thoại
router.get('/track', limit(20, 15 * 60e3), (req, res) => {
  const r = db.prepare('SELECT * FROM orders WHERE id = ?').get(String(req.query.id || '').trim().toUpperCase());
  if (!r || !digits(req.query.phone) || digits(JSON.parse(r.customer).phone) !== digits(req.query.phone)) {
    return res.status(404).json({ error: 'Không tìm thấy đơn hàng với mã và số điện thoại này' });
  }
  const o = orderFromRow(r);
  res.json({ id: o.id, createdAt: o.createdAt, status: o.status, items: o.items, total: o.total });
});

module.exports = router;
