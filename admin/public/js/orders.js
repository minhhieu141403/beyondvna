// Đơn hàng: lọc theo trạng thái, tìm kiếm, đổi trạng thái, xóa
(function (A) {
  var esc = A.esc, filter = '', q = '';

  function card(o) {
    var c = o.customer || {};
    return '<div class="oc"><b>' + esc(o.id) + '</b>' + (o.userId ? '<span class="tag">Thành viên</span>' : '') + ' · ' + A.when(o.createdAt) + ' ' + A.badge(o.status) + '<br>' +
      esc(c.name) + ' · ' + esc(c.phone) + (c.email ? ' · ' + esc(c.email) : '') + '<br>' + esc(c.address) + '<br>' +
      (o.items || []).map(function (i) { return esc(i.name) + ' (' + esc(i.color) + ') × ' + i.qty + (i.engrave ? ' · Khắc: ' + esc(i.engrave) + ' (' + (i.mode === 'stamp' ? 'dập nhũ' : 'laser') + ')' : ''); }).join('<br>') +
      '<br><b>' + A.fmt(o.total) + '</b>' + (o.discount ? ' (giảm ' + A.fmt(o.discount) + ')' : '') + ' · ' + (o.payment === 'bank' ? 'Chuyển khoản' : 'Khi nhận hàng') + (o.note ? '<br>Ghi chú: ' + esc(o.note) : '') +
      '<div class="bar" style="margin:10px 0 0">' + A.statusSelect('data-so', o.id, o.status) + '<button class="btn ghost sm del" data-xo="' + esc(o.id) + '">Xóa</button></div></div>';
  }

  A.views.orders = function (el) {
    return A.api('/api/orders').then(function (L) {
      function draw() {
        var rows = L.filter(function (o) {
          if (filter && o.status !== filter) return false;
          var t = (o.id + ' ' + (o.customer.name || '') + ' ' + (o.customer.phone || '')).toLowerCase();
          return !q || t.indexOf(q) >= 0;
        });
        $list.innerHTML = rows.map(card).join('') || '<p class="empty">Không có đơn nào.</p>';
        [].forEach.call($list.querySelectorAll('[data-so]'), function (s) {
          s.onchange = function () { A.api('/api/orders/' + encodeURIComponent(s.dataset.so), { method: 'PATCH', body: { status: s.value } }).then(function () { A.toast('Đã cập nhật trạng thái'); A.reload(); }, function (e) { A.toast(e.message); }); };
        });
        [].forEach.call($list.querySelectorAll('[data-xo]'), function (b) { A.confirmDelete(b, function () { return A.api('/api/orders/' + encodeURIComponent(b.dataset.xo), { method: 'DELETE' }); }, A.reload); });
      }
      el.innerHTML = '<div class="card"><div class="bar"><select class="sel" id="of" aria-label="Lọc trạng thái"><option value="">Tất cả trạng thái</option>' + Object.keys(A.ST).map(function (k) { return '<option value="' + k + '"' + (filter === k ? ' selected' : '') + '>' + A.ST[k] + '</option>'; }).join('') + '</select><input type="text" id="oq" placeholder="Tìm mã đơn, tên, số điện thoại" value="' + esc(q) + '" style="min-width:260px"><span class="empty" style="padding:0">' + L.length + ' đơn</span></div><div id="ol"></div></div>';
      var $list = A.$('ol');
      A.$('of').onchange = function () { filter = this.value; draw(); };
      A.$('oq').oninput = function () { q = this.value.trim().toLowerCase(); draw(); };
      draw();
    });
  };
})(window.Admin);
