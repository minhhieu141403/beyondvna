require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const Database = require('better-sqlite3');
const path = require('path');
const { DATA_DIR } = require('./paths');

// Cả cửa hàng và trang quản trị dùng chung file này
// Hai ứng dụng (cửa hàng + quản trị) có thể mở file này cùng lúc khi khởi động,
// nên thử lại vài lần nếu file đang bị khóa thay vì báo lỗi "database is locked".
function retry(fn) {
  for (let i = 0; ; i++) {
    try { return fn(); }
    catch (e) {
      if ((e.code !== 'SQLITE_BUSY' && e.code !== 'SQLITE_LOCKED') || i >= 40) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
  }
}

const db = new Database(path.join(DATA_DIR, 'beyond.db'), { timeout: 10000 });
retry(() => db.pragma('journal_mode = WAL'));

retry(() => db.exec(`
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  category TEXT NOT NULL,
  shape TEXT NOT NULL DEFAULT 'card',
  description TEXT NOT NULL DEFAULT '',
  specs TEXT NOT NULL DEFAULT '',
  ord INTEGER NOT NULL DEFAULT 0,
  featured INTEGER NOT NULL DEFAULT 0,
  personalisation INTEGER NOT NULL DEFAULT 1,
  colors TEXT NOT NULL DEFAULT '[]',
  images TEXT NOT NULL DEFAULT '[]',
  design TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT,
  google_id TEXT,
  role TEXT NOT NULL DEFAULT 'customer',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  customer TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  payment TEXT NOT NULL DEFAULT 'cod',
  items TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS design_orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  product TEXT NOT NULL,
  product_name TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1,
  unit_price INTEGER NOT NULL DEFAULT 0,
  customer TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  pdf TEXT NOT NULL,
  preview TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  districts TEXT NOT NULL DEFAULT '[]'
);
`));

// Nâng cấp CSDL của bản cũ (chưa có cột user_id trong bảng orders)
if (!db.prepare('PRAGMA table_info(orders)').all().some(c => c.name === 'user_id')) {
  retry(() => db.exec('ALTER TABLE orders ADD COLUMN user_id TEXT'));
}

// Thêm cột mới cho CSDL của bản cũ
function addColumn(table, col, ddl) {
  if (!db.prepare('PRAGMA table_info(' + table + ')').all().some(c => c.name === col)) retry(() => db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + ddl));
}
addColumn('products', 'design', "design TEXT NOT NULL DEFAULT '{}'");
addColumn('design_orders', 'color', "color TEXT NOT NULL DEFAULT ''");

// Nạp sản phẩm mẫu lần đầu
if (db.prepare('SELECT COUNT(*) AS n FROM products').get().n === 0) {
  const seed = require('../data/seed.json');
  const ins = db.prepare(`INSERT OR IGNORE INTO products(id,name,price,category,shape,description,specs,ord,featured,personalisation,colors,images)
    VALUES(@id,@name,@price,@category,@shape,@description,@specs,@order,@featured,@personalisation,@colors,'[]')`);
  db.transaction(list => list.forEach(p => ins.run({
    ...p, featured: p.featured ? 1 : 0, personalisation: 1, colors: JSON.stringify(p.colors)
  })))(seed);
  console.log('Đã nạp ' + seed.length + ' sản phẩm mẫu.');
}

// Lần đầu: bật "cho khách tự thiết kế" cho vài sản phẩm mẫu (sau đó admin tự bật/tắt trong trang quản trị).
// design.zone là vùng đặt chữ, tính theo tỉ lệ 0 đến 1 so với ảnh sản phẩm.
if (db.pragma('user_version', { simple: true }) < 1) {
  const DEF = {
    'vi-magsafe':   { w: 66,  h: 92, shape: 'round', radius: 6, zone: { x: 0.15, y: 0.63, w: 0.70, h: 0.26 } },
    'vi-dung-the':  { w: 100, h: 70, shape: 'round', radius: 4, zone: { x: 0.14, y: 0.31, w: 0.72, h: 0.38 } },
    'moc-khoa-da':  { w: 80,  h: 30, shape: 'round', radius: 5, zone: { x: 0.22, y: 0.20, w: 0.60, h: 0.60 } },
    'day-deo-the':  { w: 54,  h: 86, shape: 'round', radius: 4, zone: { x: 0.15, y: 0.40, w: 0.70, h: 0.35 } }
  };
  const up = db.prepare('UPDATE products SET design = ? WHERE id = ?');
  Object.keys(DEF).forEach(id => up.run(JSON.stringify({ enabled: true, ...DEF[id] }), id));
  retry(() => db.pragma('user_version = 1'));
}

module.exports = db;
