const router = require('express').Router();
const db = require('../../shared/db');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM addresses ORDER BY name').all()
    .map(r => ({ id: r.id, name: r.name, districts: JSON.parse(r.districts) })));
});

// Nhập / ghi đè một tỉnh
router.put('/:id', (req, res) => {
  const b = req.body || {};
  if (!b.name || !Array.isArray(b.districts)) return res.status(400).json({ error: 'Dữ liệu tỉnh không hợp lệ' });
  db.prepare(`INSERT INTO addresses(id,name,districts) VALUES(?,?,?)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, districts=excluded.districts`)
    .run(req.params.id, String(b.name), JSON.stringify(b.districts));
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM addresses WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
