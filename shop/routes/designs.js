const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const db = require('../../shared/db');
const limit = require('../../shared/limit');
const { DESIGN_DIR } = require('../../shared/paths');
const PHOTOBOOTH = require('../../shared/photobooth');
const { designFromRow, productFromRow } = require('../../shared/models');
const { requireUser } = require('../session');

const digits = s => String(s || '').replace(/\D/g, '');

const upload = multer({
  storage: multer.diskStorage({
    destination: DESIGN_DIR,
    filename: (req, file, cb) => {
      const ext = file.fieldname === 'pdf' ? '.pdf' : (file.mimetype === 'image/png' ? '.png' : '.jpg');
      cb(null, crypto.randomBytes(14).toString('hex') + ext);
    }
  }),
  limits: { fileSize: 15 * 1024 * 1024, files: 2 },
  fileFilter: (req, file, cb) => {
    const ok = file.fieldname === 'pdf' ? file.mimetype === 'application/pdf'
      : file.fieldname === 'preview' && ['image/png', 'image/jpeg'].includes(file.mimetype);
    cb(ok ? null : new Error('Định dạng file không hợp lệ'), ok);
  }
});

function magic(file, sig) {
  const want = Buffer.from(sig);
  const b = Buffer.alloc(want.length);
  const fd = fs.openSync(file, 'r');
  fs.readSync(fd, b, 0, want.length, 0);
  fs.closeSync(fd);
  return b.equals(want);
}

// Danh sách sản phẩm cho phép tự thiết kế: lấy từ cùng bảng sản phẩm mà admin đăng
// (tên, giá, danh mục, màu, ảnh từng màu) cộng với cấu hình thiết kế (kích thước, vùng đặt chữ).
router.get('/products', (req, res) => {
  const list = db.prepare('SELECT * FROM products ORDER BY ord, name').all().map(productFromRow)
    .filter(p => p.design && p.design.enabled)
    .map(p => ({ id: p.id, name: p.name, category: p.category, shape: p.shape, price: p.price, colors: p.colors, images: p.images, design: p.design }));
  // Khung ảnh Photo Booth có trình thiết kế riêng (hai mặt, in màu), nằm ở /photobooth/
  list.push({ id: PHOTOBOOTH.id, name: PHOTOBOOTH.name, category: 'frames', shape: 'frame', price: PHOTOBOOTH.price, colors: [], images: [], design: { enabled: true }, link: '/photobooth/', desc: 'Thiết kế hai mặt, có sticker' });
  res.json(list);
});

router.get('/photobooth', (req, res) => res.json(PHOTOBOOTH));

// Khách gửi thiết kế (PDF + ảnh xem trước) để đặt hàng. Không cần đăng nhập.
router.post('/', limit(8, 3600e3), upload.fields([{ name: 'pdf', maxCount: 1 }, { name: 'preview', maxCount: 1 }]), (req, res) => {
  const f = req.files || {};
  const pdf = f.pdf && f.pdf[0], pv = f.preview && f.preview[0];
  const cleanup = () => [pdf, pv].forEach(x => x && fs.unlink(x.path, () => {}));
  const b = req.body || {};
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(String(b.product || ''));
  const prod = row && productFromRow(row);
  const isBooth = b.product === 'photobooth';
  const pr = isBooth ? { name: PHOTOBOOTH.name, price: PHOTOBOOTH.price } : (prod && prod.design && prod.design.enabled ? { name: prod.name, price: prod.price } : null);
  if (!pdf || !pv || !pr || !b.name || !b.phone || !b.address) { cleanup(); return res.status(400).json({ error: 'Thiếu thông tin hoặc file thiết kế' }); }
  const imgOk = magic(pv.path, [0x89, 0x50, 0x4E, 0x47]) || magic(pv.path, [0xFF, 0xD8, 0xFF]);
  if (!magic(pdf.path, '%PDF') || !imgOk) { cleanup(); return res.status(400).json({ error: 'File thiết kế không hợp lệ' }); }
  const qty = Math.min(99, Math.max(1, parseInt(b.qty, 10) || 1));
  const id = 'TK' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  db.prepare(`INSERT INTO design_orders(id,user_id,created_at,status,product,product_name,qty,unit_price,customer,note,pdf,preview,color)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    id, req.user ? req.user.id : null, new Date().toISOString(), 'new', isBooth ? 'photobooth' : prod.id, pr.name, qty, pr.price,
    JSON.stringify({ name: String(b.name).slice(0, 120), phone: String(b.phone).slice(0, 30), email: String(b.email || '').slice(0, 120), address: String(b.address).slice(0, 400) }),
    String(b.note || '').slice(0, 500), pdf.filename, pv.filename, String(b.color || '').slice(0, 60));
  res.json({ ok: true, id, total: pr.price * qty });
});

router.get('/mine', requireUser, (req, res) => {
  res.json(db.prepare('SELECT * FROM design_orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id).map(designFromRow));
});

router.get('/track', limit(20, 15 * 60e3), (req, res) => {
  const r = db.prepare('SELECT * FROM design_orders WHERE id = ?').get(String(req.query.id || '').trim().toUpperCase());
  if (!r || !digits(req.query.phone) || digits(JSON.parse(r.customer).phone) !== digits(req.query.phone)) {
    return res.status(404).json({ error: 'Không tìm thấy đơn thiết kế với mã và số điện thoại này' });
  }
  const o = designFromRow(r);
  res.json({ id: o.id, createdAt: o.createdAt, status: o.status, productName: o.productName, qty: o.qty, total: o.total });
});

// Chủ đơn xem lại PDF / ảnh của chính mình (admin xem ở trang quản trị)
function ownFile(kind) {
  return (req, res) => {
    const r = db.prepare('SELECT * FROM design_orders WHERE id = ?').get(req.params.id);
    if (!r || r.user_id !== req.user.id) return res.status(404).json({ error: 'Không tìm thấy' });
    if (kind === 'pdf') res.setHeader('Content-Disposition', 'inline; filename="' + r.id + '.pdf"');
    res.sendFile(path.join(DESIGN_DIR, path.basename(kind === 'pdf' ? r.pdf : r.preview)));
  };
}
router.get('/:id/pdf', requireUser, ownFile('pdf'));
router.get('/:id/preview', requireUser, ownFile('preview'));

module.exports = router;
