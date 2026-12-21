const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(ROOT, 'uploads');          // ảnh sản phẩm (công khai, cửa hàng phục vụ tại /uploads)
const DESIGN_DIR = path.join(DATA_DIR, 'designs');      // PDF thiết kế của khách (riêng tư)

[DATA_DIR, UPLOAD_DIR, DESIGN_DIR].forEach(d => fs.mkdirSync(d, { recursive: true }));

module.exports = { ROOT, DATA_DIR, UPLOAD_DIR, DESIGN_DIR };
