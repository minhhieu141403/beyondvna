const router = require('express').Router();
const db = require('../../shared/db');
const { productFromRow } = require('../../shared/models');

const ID = /^[a-z0-9-]{1,80}$/;
const CATS = ['wallets', 'keychains', 'travel', 'frames', 'mirrors'];
const SHAPES = ['round', 'arch', 'circle', 'mirror'];
const num = (v, min, max, def) => { v = Number(v); return Number.isFinite(v) && v >= min && v <= max ? v : def; };

// Cấu hình "tự thiết kế" của sản phẩm: kích thước thật (mm) và vùng đặt chữ (tỉ lệ 0..1 so với ảnh)
function cleanDesign(d) {
  d = d || {};
  if (!d.enabled) return { enabled: false };
  const z = d.zone || {};
  const x = num(z.x, 0, 1, 0.15), y = num(z.y, 0, 1, 0.6);
  let w = num(z.w, 0.05, 1, 0.7), h = num(z.h, 0.05, 1, 0.25);
  if (x + w > 1) w = 1 - x;
  if (y + h > 1) h = 1 - y;
  return {
    enabled: true, w: num(d.w, 10, 400, 70), h: num(d.h, 10, 400, 70),
    shape: SHAPES.includes(d.shape) ? d.shape : 'round', radius: num(d.radius, 0, 50, 4),
    zone: { x: +x.toFixed(4), y: +y.toFixed(4), w: +w.toFixed(4), h: +h.toFixed(4) }
  };
}

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM products ORDER BY ord, name').all().map(productFromRow));
});

// Thêm mới hoặc cập nhật
router.put('/:id', (req, res) => {
  const id = req.params.id, b = req.body || {};
  if (!ID.test(id)) return res.status(400).json({ error: 'Mã sản phẩm không hợp lệ' });
  if (!b.name || !(Number(b.price) >= 0)) return res.status(400).json({ error: 'Thiếu tên hoặc giá' });
  if (!CATS.includes(b.category)) return res.status(400).json({ error: 'Danh mục không hợp lệ' });
  db.prepare(`INSERT INTO products(id,name,price,category,shape,description,specs,ord,featured,personalisation,colors,images,design)
    VALUES(@id,@name,@price,@category,@shape,@description,@specs,@ord,@featured,@personalisation,@colors,@images,@design)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, price=excluded.price, category=excluded.category,
      shape=excluded.shape, description=excluded.description, specs=excluded.specs, ord=excluded.ord,
      featured=excluded.featured, personalisation=excluded.personalisation, colors=excluded.colors,
      images=excluded.images, design=excluded.design`)
    .run({
      id, name: String(b.name), price: Math.round(Number(b.price)), category: b.category,
      shape: b.shape || 'card', description: b.description || '', specs: b.specs || '',
      ord: Number(b.order) || 0, featured: b.featured ? 1 : 0, personalisation: b.personalisation === false ? 0 : 1,
      colors: JSON.stringify(Array.isArray(b.colors) ? b.colors : []),
      images: JSON.stringify(Array.isArray(b.images) ? b.images : []),
      design: JSON.stringify(cleanDesign(b.design))
    });
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
