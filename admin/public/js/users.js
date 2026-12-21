// Khách hàng và phân quyền
(function (A) {
  var esc = A.esc;
  A.views.users = function (el) {
    return A.api('/api/users').then(function (L) {
      el.innerHTML = '<div class="card"><div class="bar"><span class="empty" style="padding:0">' + L.length + ' tài khoản</span></div><div class="tw"><table class="tbl"><tr><th>Tên</th><th>Email</th><th>Điện thoại</th><th>Đơn</th><th>Thiết kế</th><th>Tham gia</th><th>Vai trò</th></tr>' +
        L.map(function (u) {
          return '<tr><td><b>' + esc(u.name) + '</b></td><td>' + esc(u.email) + '</td><td>' + esc(u.phone) + '</td><td>' + u.orders + '</td><td>' + u.designs + '</td><td>' + A.when(u.createdAt).slice(0, 10) + '</td><td><select class="sel" data-ur="' + esc(u.id) + '" aria-label="Vai trò"><option value="customer"' + (u.role === 'customer' ? ' selected' : '') + '>Khách</option><option value="admin"' + (u.role === 'admin' ? ' selected' : '') + '>Admin</option></select></td></tr>';
        }).join('') + '</table></div></div>';
      [].forEach.call(el.querySelectorAll('[data-ur]'), function (s) {
        s.onchange = function () { A.api('/api/users/' + encodeURIComponent(s.dataset.ur), { method: 'PATCH', body: { role: s.value } }).then(function () { A.toast('Đã đổi vai trò'); }, function (e) { A.toast(e.message); A.reload(); }); };
      });
    });
  };
})(window.Admin);
