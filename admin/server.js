const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const express = require('express');
const cookieParser = require('cookie-parser');
const { UPLOAD_DIR } = require('../shared/paths');
const { seedAdmin } = require('../shared/auth');
const session = require('./session');

const app = express();
const PORT = process.env.ADMIN_PORT || 3001;
const HOST = process.env.ADMIN_HOST || '127.0.0.1'; // chỉ mở trên máy bạn; đổi thành 0.0.0.0 nếu muốn truy cập từ máy khác

seedAdmin();

app.use(express.json({ limit: '12mb' }));
app.use(cookieParser());
app.use(session.attachUser);

app.use('/api/auth', require('./routes/auth'));
// Từ đây trở xuống mọi API đều yêu cầu đăng nhập bằng tài khoản admin
app.use('/api', session.requireAdmin);
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/designs', require('./routes/designs'));
app.use('/api/users', require('./routes/users'));
app.use('/api/addresses', require('./routes/addresses'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Không tìm thấy' }));

app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/', express.static(path.join(__dirname, 'public')));

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).json({ error: status === 500 ? 'Lỗi máy chủ' : (err.message || 'Yêu cầu không hợp lệ') });
});

app.listen(PORT, HOST, () => console.log('[admin] Quản trị: http://' + (HOST === '0.0.0.0' ? 'localhost' : HOST) + ':' + PORT));
