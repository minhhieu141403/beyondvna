const router = require('express').Router();
const db = require('../../shared/db');
const { productFromRow } = require('../../shared/models');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM products ORDER BY ord, name').all().map(productFromRow));
});

router.get('/:id', (req, res) => {
  const r = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!r) return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
  res.json(productFromRow(r));
});

module.exports = router;
