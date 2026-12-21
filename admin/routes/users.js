const router = require('express').Router();
const db = require('../../shared/db');

router.get('/', (req, res) => {
  res.json(db.prepare(`SELECT u.id, u.email, u.name, u.phone, u.role, u.created_at AS createdAt,
    (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders,
    (SELECT COUNT(*) FROM design_orders d WHERE d.user_id = u.id) AS designs
    FROM users u ORDER BY u.created_at DESC`).all());
});

router.patch('/:id', (req, res) => {
  const role = (req.body || {}).role;
  if (!['customer', 'admin'].includes(role)) return res.status(400).json({ error: 'Vai trò không hợp lệ' });
  if (req.params.id === req.user.id && role !== 'admin') return res.status(400).json({ error: 'Không thể tự hạ quyền của chính mình' });
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
  res.json({ ok: true });
});

module.exports = router;
