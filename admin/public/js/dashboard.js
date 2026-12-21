// Tổng quan: số liệu, biểu đồ doanh thu, trạng thái đơn, sản phẩm bán chạy, đơn gần đây
(function (A) {
  function short(n) { return n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' tr' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)); }

  function chart(series) {
    var W = 700, H = 230, pl = 46, pb = 28, pt = 12;
    var max = Math.max.apply(null, [1].concat(series.map(function (s) { return s.revenue; })));
    var bw = (W - pl) / series.length, g = '';
    for (var i = 0; i <= 4; i++) {
      var y = pt + (H - pt - pb) * (1 - i / 4);
      g += '<line x1="' + pl + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" class="ax" text-anchor="end">' + short(max * i / 4) + '</text>';
    }
    series.forEach(function (s, i) {
      var h = (H - pt - pb) * s.revenue / max, x = pl + i * bw + bw * 0.18;
      g += '<rect x="' + x + '" y="' + (H - pb - h) + '" width="' + (bw * 0.64) + '" height="' + Math.max(h, 1.5) + '" rx="3" class="bar"><title>' + s.date + ': ' + A.fmt(s.revenue) + ' (' + s.orders + ' đơn)</title></rect>';
      if (i % 2 === 0) g += '<text x="' + (x + bw * 0.32) + '" y="' + (H - 9) + '" class="ax" text-anchor="middle">' + s.date.slice(8) + '/' + s.date.slice(5, 7) + '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="Doanh thu 14 ngày gần nhất">' + g + '</svg>';
  }

  var COL = { 'new': '#e0a050', proc: '#2563a8', ship: '#6b3fa0', done: '#2c7a3f', cancel: '#b3261e' };

  A.views.dashboard = function (el) {
    return A.api('/api/dashboard').then(function (d) {
      var c = d.counts, maxS = Math.max.apply(null, [1].concat(d.status.map(function (s) { return s.count; })));
      A.badgeNew = c.pending;
      el.innerHTML =
        '<div class="cards">' +
        '<div class="card hl"><div class="k">Doanh thu hôm nay</div><div class="v">' + A.fmt(d.revenue.today) + '</div><div class="s">Không tính đơn đã hủy</div></div>' +
        '<div class="card"><div class="k">Doanh thu tháng này</div><div class="v">' + A.fmt(d.revenue.month) + '</div><div class="s">Tổng cộng: ' + A.fmt(d.revenue.total) + '</div></div>' +
        '<div class="card"><div class="k">Đơn chờ xử lý</div><div class="v">' + c.pending + '</div><div class="s">' + c.orders + ' đơn hàng · ' + c.designs + ' đơn thiết kế</div></div>' +
        '<div class="card"><div class="k">Khách hàng</div><div class="v">' + c.customers + '</div><div class="s">+' + c.newCustomers30 + ' trong 30 ngày qua</div></div>' +
        '<div class="card"><div class="k">Sản phẩm</div><div class="v">' + c.products + '</div><div class="s">đang bán trên cửa hàng</div></div></div>' +
        '<div class="grid2"><div class="card"><h2>Doanh thu 14 ngày gần nhất</h2>' + chart(d.series) + '</div>' +
        '<div class="card"><h2>Trạng thái đơn</h2>' + d.status.map(function (s) {
          return '<div class="sbar"><span>' + A.esc(A.ST[s.status]) + '</span><span class="t"><i style="width:' + (s.count / maxS * 100) + '%;background:' + COL[s.status] + '"></i></span><b>' + s.count + '</b></div>';
        }).join('') + '</div></div>' +
        '<div class="grid2"><div class="card"><h2>Đơn gần đây</h2><div class="tw"><table class="tbl"><tr><th>Mã</th><th>Khách</th><th>Tổng</th><th>Trạng thái</th></tr>' +
        (d.recent.map(function (o) {
          return '<tr><td><a href="#' + (o.kind === 'design' ? 'designs' : 'orders') + '">' + A.esc(o.id) + '</a><br><small>' + A.when(o.createdAt) + '</small></td><td>' + A.esc(o.name) + (o.kind === 'design' ? '<span class="tag">Thiết kế</span>' : '') + '</td><td>' + A.fmt(o.total) + '</td><td>' + A.badge(o.status) + '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="empty">Chưa có đơn nào.</td></tr>') + '</table></div></div>' +
        '<div class="card"><h2>Bán chạy nhất</h2>' + (d.top.map(function (t) {
          return '<div class="oc"><b>' + A.esc(t.name) + '</b><br><small>' + t.qty + ' sản phẩm · ' + A.fmt(t.revenue) + '</small></div>';
        }).join('') || '<p class="empty">Chưa có dữ liệu.</p>') + '</div></div>';
      A.refreshBadge();
    });
  };
})(window.Admin);
