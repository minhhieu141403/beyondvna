const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const express = require('express');
const cookieParser = require('cookie-parser');
const { UPLOAD_DIR } = require('../shared/paths');
const { seedAdmin } = require('../shared/auth');
const session = require('./session');

const app = express();
const PORT = process.env.SHOP_PORT || 3000;
const PUB = path.join(__dirname, 'public');

seedAdmin();

app.use('/api/ai', require('./ai/server')());
app.use(express.json({ limit: '12mb' }));
app.use(cookieParser());
app.use(session.attachUser);

// API công khai cho khách
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/designs', require('./routes/designs'));
app.use('/api/addresses', require('./routes/addresses'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Không tìm thấy' }));

// Mỗi chức năng một thư mục giao diện riêng
app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/common', express.static(path.join(PUB, 'common')));   // CSS dùng chung
app.use('/account', express.static(path.join(PUB, 'account'))); // đăng nhập, đơn hàng của tôi
app.use('/design', express.static(path.join(PUB, 'design')));   // trình thiết kế
app.use('/photobooth', express.static(path.join(PUB, 'photobooth'))); // thiết kế khung ảnh Photo Booth hai mặt
app.use('/', express.static(path.join(PUB, 'store')));          // cửa hàng

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).json({ error: status === 500 ? 'Lỗi máy chủ' : (err.message || 'Yêu cầu không hợp lệ') });
});

app.listen(PORT, () => console.log('[shop]  Cửa hàng:  http://localhost:' + PORT));

