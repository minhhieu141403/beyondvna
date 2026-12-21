// Đơn thiết kế: xem ảnh, mở PDF thiết kế, đổi trạng thái, xóa
(function (A) {
  var esc = A.esc, filter = '';

  A.views.designs = function (el) {
    return A.api('/api/designs').then(function (L) {
      function draw() {
        var rows = L.filter(function (d) { return !filter || d.status === filter; });
        $list.innerHTML = rows.map(function (d) {
          var c = d.customer || {};
          return '<div class="dz"><a href="/api/designs/' + esc(d.id) + '/preview" target="_blank" rel="noopener"><img src="/api/designs/' + esc(d.id) + '/preview" alt="Xem trước thiết kế"></a><div style="flex:1;line-height:1.7"><b>' + esc(d.id) + '</b>' + (d.userId ? '<span class="tag">Thành viên</span>' : '') + ' · ' + A.when(d.createdAt) + ' ' + A.badge(d.status) + '<br>' +
            esc(d.productName) + (d.color ? ' · màu ' + esc(d.color) : '') + ' × ' + d.qty + ' · <b>' + A.fmt(d.total) + '</b><br>' + esc(c.name) + ' · ' + esc(c.phone) + (c.email ? ' · ' + esc(c.email) : '') + '<br>' + esc(c.address) + (d.note ? '<br>Ghi chú: ' + esc(d.note) : '') +
            '<div class="bar" style="margin:10px 0 0"><a class="btn sm" href="/api/designs/' + esc(d.id) + '/pdf" target="_blank" rel="noopener">Mở PDF thiết kế</a>' + A.statusSelect('data-sd', d.id, d.status) + '<button class="btn ghost sm del" data-xd="' + esc(d.id) + '">Xóa</button></div></div></div>';
        }).join('') || '<p class="empty">Chưa có đơn thiết kế nào.</p>';
        [].forEach.call($list.querySelectorAll('[data-sd]'), function (s) {
          s.onchange = function () { A.api('/api/designs/' + encodeURIComponent(s.dataset.sd), { method: 'PATCH', body: { status: s.value } }).then(function () { A.toast('Đã cập nhật trạng thái'); A.reload(); }, function (e) { A.toast(e.message); }); };
        });
        [].forEach.call($list.querySelectorAll('[data-xd]'), function (b) { A.confirmDelete(b, function () { return A.api('/api/designs/' + encodeURIComponent(b.dataset.xd), { method: 'DELETE' }); }, A.reload); });
      }
      el.innerHTML = '<div class="card"><div class="bar"><select class="sel" id="df" aria-label="Lọc trạng thái"><option value="">Tất cả trạng thái</option>' + Object.keys(A.ST).map(function (k) { return '<option value="' + k + '"' + (filter === k ? ' selected' : '') + '>' + A.ST[k] + '</option>'; }).join('') + '</select><span class="empty" style="padding:0">' + L.length + ' đơn thiết kế</span></div><div id="dl"></div></div>';
      var $list = A.$('dl');
      A.$('df').onchange = function () { filter = this.value; draw(); };
      draw();
    });
  };
})(window.Admin);
