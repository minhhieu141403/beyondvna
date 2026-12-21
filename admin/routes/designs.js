const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const db = require('../../shared/db');
const { DESIGN_DIR } = require('../../shared/paths');
const { designFromRow, STATUS } = require('../../shared/models');

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM design_orders ORDER BY created_at DESC').all().map(designFromRow));
});

function sendFileOf(kind) {
  return (req, res) => {
    const r = db.prepare('SELECT * FROM design_orders WHERE id = ?').get(req.params.id);
    if (!r) return res.status(404).json({ error: 'Không tìm thấy' });
    if (kind === 'pdf') res.setHeader('Content-Disposition', 'inline; filename="' + r.id + '.pdf"');
    res.sendFile(path.join(DESIGN_DIR, path.basename(kind === 'pdf' ? r.pdf : r.preview)));
  };
}
router.get('/:id/pdf', sendFileOf('pdf'));
router.get('/:id/preview', sendFileOf('preview'));

router.patch('/:id', (req, res) => {
  const s = (req.body || {}).status;
  if (!STATUS.includes(s)) return res.status(400).json({ error: 'Trạng thái không hợp lệ' });
  db.prepare('UPDATE design_orders SET status = ? WHERE id = ?').run(s, req.params.id);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const r = db.prepare('SELECT * FROM design_orders WHERE id = ?').get(req.params.id);
  if (r) {
    [r.pdf, r.preview].forEach(n => fs.unlink(path.join(DESIGN_DIR, path.basename(n)), () => {}));
    db.prepare('DELETE FROM design_orders WHERE id = ?').run(r.id);
  }
  res.json({ ok: true });
});

module.exports = router;
