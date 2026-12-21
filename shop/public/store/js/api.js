// Lớp kết nối giữa giao diện (app.js) và máy chủ Express.
// app.js gọi store.use('db' | 'assets' | 'user'); file này chuyển các lời gọi đó thành request tới /api/...
(function () {
  var EP = { products: '/api/products', orders: '/api/orders', addresses: '/api/addresses' };
  var subs = { products: [], orders: [], addresses: [] };

  async function j(url, opt) {
    var o = opt || {};
    var r = await fetch(url, Object.assign({ credentials: 'same-origin' }, o, {
      headers: Object.assign({ 'Content-Type': 'application/json' }, o.headers || {})
    }));
    var d = await r.json().catch(function () { return {}; });
    if (!r.ok) throw d;
    return d;
  }
  function wrap(rows) {
    return { docs: rows.map(function (r) {
      return { id: r.id, data: function () { var x = Object.assign({}, r); delete x.id; return x; } };
    }) };
  }
  async function refresh(n) {
    try {
      var rows = await j(EP[n]);
      subs[n].forEach(function (s) { s.ok(wrap(rows)); });
    } catch (e) {
      subs[n].forEach(function (s) { if (s.err) s.err(e); });
    }
  }
  function collection(n) {
    return {
      onSnapshot: function (ok, err) { subs[n].push({ ok: ok, err: err }); refresh(n); return function () {}; },
      doc: function (id) {
        var u = EP[n] + '/' + encodeURIComponent(id);
        return {
          set: function (d) {
            var req = n === 'orders'
              ? j(EP.orders, { method: 'POST', body: JSON.stringify(Object.assign({}, d, { id: id })) })
              : j(u, { method: 'PUT', body: JSON.stringify(d) });
            return req.then(function () { return refresh(n); });
          },
          update: function (d) { return j(u, { method: 'PATCH', body: JSON.stringify(d) }).then(function () { return refresh(n); }); },
          delete: function () { return j(u, { method: 'DELETE' }).then(function () { return refresh(n); }); }
        };
      }
    };
  }
  var db = { collection: collection };
  var assets = {
    upload: async function (file) {
      var fd = new FormData(); fd.append('file', file);
      var r = await fetch('/api/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok) throw d;
      return d; // { id: 'ten-file.jpg', url: '/uploads/ten-file.jpg' }
    }
  };
  var user = {
    canEdit: function () { return j('/api/admin/me').then(function (d) { return !!d.admin; }).catch(function () { return false; }); }
  };
  window.store = { use: async function (name) { return ({ db: db, assets: assets, user: user })[name] || null; } };

  // Tự làm mới dữ liệu mỗi 15 giây (đơn hàng chỉ làm mới khi đang mở trang quản trị)
  setInterval(function () {
    var ad = document.getElementById('v-admin');
    Object.keys(subs).forEach(function (n) {
      if (!subs[n].length) return;
      if (n === 'orders' && (!ad || ad.hidden)) return;
      refresh(n);
    });
  }, 15000);
})();
