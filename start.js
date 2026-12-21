// Chạy đồng thời cửa hàng (cổng 3000) và trang quản trị (cổng 3001)
const { fork } = require('child_process');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Khởi tạo cơ sở dữ liệu MỘT LẦN trước khi mở hai server, để chúng không tranh nhau tạo bảng / khóa file
const db = require('./shared/db');
require('./shared/auth').seedAdmin();
db.close();

const procs = ['shop', 'admin'].map(name => {
  const p = fork(path.join(__dirname, name, 'server.js'), { stdio: 'inherit' });
  p.on('exit', code => {
    console.log('[' + name + '] đã dừng (mã ' + code + ')');
    if (code) { console.log('Có lỗi, dừng toàn bộ.'); stop(1); }
  });
  return p;
});
function stop(code) { procs.forEach(p => { try { p.kill(); } catch (e) {} }); process.exit(code || 0); }
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
