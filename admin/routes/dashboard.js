const router = require('express').Router();
const db = require('../../shared/db');
const { orderFromRow, designFromRow, STATUS } = require('../../shared/models');

const day = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const sum = a => a.reduce((s, x) => s + x.total, 0);

router.get('/', (req, res) => {
  const orders = db.prepare('SELECT * FROM orders').all().map(orderFromRow);
  const designs = db.prepare('SELECT * FROM design_orders').all().map(designFromRow);
  const all = orders.map(o => ({ ...o, kind: 'order' })).concat(designs.map(d => ({ ...d, kind: 'design' })));
  const live = all.filter(x => x.status !== 'cancel');

  const now = new Date(), today = day(now), month = today.slice(0, 7);
  const inDay = (x, k) => day(new Date(x.createdAt)) === k;

  const series = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = day(d), rows = live.filter(x => inDay(x, k));
    series.push({ date: k, revenue: sum(rows), orders: rows.length });
  }

  const top = {};
  orders.filter(o => o.status !== 'cancel').forEach(o => o.items.forEach(i => {
    const t = top[i.name] || (top[i.name] = { name: i.name, qty: 0, revenue: 0 });
    t.qty += i.qty; t.revenue += i.price * i.qty;
  }));
  designs.filter(d => d.status !== 'cancel').forEach(d => {
    const n = 'Tự thiết kế: ' + d.productName;
    const t = top[n] || (top[n] = { name: n, qty: 0, revenue: 0 });
    t.qty += d.qty; t.revenue += d.total;
  });

  const monthAgo = Date.now() - 30 * 24 * 3600e3;
  res.json({
    counts: {
      products: db.prepare('SELECT COUNT(*) n FROM products').get().n,
      customers: db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'customer'").get().n,
      newCustomers30: db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'customer' AND created_at > ?").get(new Date(monthAgo).toISOString()).n,
      orders: orders.length, designs: designs.length,
      pending: all.filter(x => x.status === 'new').length
    },
    revenue: {
      today: sum(live.filter(x => inDay(x, today))),
      month: sum(live.filter(x => day(new Date(x.createdAt)).slice(0, 7) === month)),
      total: sum(live)
    },
    series,
    status: STATUS.map(s => ({ status: s, count: all.filter(x => x.status === s).length })),
    top: Object.values(top).sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    recent: all.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 8)
      .map(x => ({ id: x.id, kind: x.kind, createdAt: x.createdAt, name: x.customer.name, total: x.total, status: x.status }))
  });
});

module.exports = router;
