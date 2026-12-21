const router = require('express').Router();
const db = require('../../shared/db');
const { orderFromRow, STATUS } = require('../../shared/models');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all().map(orderFromRow));
});

router.patch('/:id', (req, res) => {
  const s = (req.body || {}).status;
  if (!STATUS.includes(s)) return res.status(400).json({ error: 'Trạng thái không hợp lệ' });
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(s, req.params.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
