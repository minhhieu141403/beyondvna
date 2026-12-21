const router = require('express').Router();
const multer = require('multer');
const crypto = require('crypto');
const { UPLOAD_DIR } = require('../../shared/paths');

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + EXT[file.mimetype])
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(EXT[file.mimetype] ? null : new Error('Chỉ nhận ảnh jpg, png, webp, gif'), !!EXT[file.mimetype])
});

router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Chưa chọn ảnh' });
  res.json({ id: req.file.filename, url: '/uploads/' + req.file.filename });
});

module.exports = router;
