// Khởi động: đăng nhập, menu bên trái, chuyển trang theo #hash
(function (A) {
  var $ = A.$;
  var NAV = [['dashboard', 'Tổng quan'], ['products', 'Sản phẩm'], ['orders', 'Đơn hàng'], ['designs', 'Đơn thiết kế'], ['users', 'Khách hàng'], ['addresses', 'Địa chỉ']];

  A.refreshBadge = function () {
    var n = $('nav') && $('nav').querySelector('[data-n]');
    if (n) { n.textContent = A.badgeNew || ''; n.hidden = !A.badgeNew; }
  };

  function current() { var h = (location.hash || '#dashboard').slice(1); return A.views[h] ? h : 'dashboard'; }

  function render() {
    var k = current();
    $('title').textContent = NAV.filter(function (n) { return n[0] === k; })[0][1];
    [].forEach.call($('nav').querySelectorAll('a'), function (a) { a.classList.toggle('on', a.dataset.k === k); });
    var el = $('view'); el.innerHTML = '<p class="empty">Đang tải…</p>';
    A.views[k](el).catch(function (e) { el.innerHTML = '<p class="err">' + A.esc(e.message) + '</p>'; });
  }
  A.reload = render;

  function showApp(user, shopUrl) {
    $('login').hidden = true; $('app').hidden = false;
    $('who').textContent = user.email; $('shoplink').href = shopUrl || '/';
    $('nav').innerHTML = NAV.map(function (n) { return '<a href="#' + n[0] + '" data-k="' + n[0] + '">' + n[1] + (n[0] === 'orders' ? '<span class="n" data-n hidden></span>' : '') + '</a>'; }).join('');
    $('logout').onclick = function () { A.api('/api/auth/logout', { method: 'POST' }).then(function () { location.reload(); }); };
    window.addEventListener('hashchange', render);
    render();
    // lấy số đơn chờ xử lý cho huy hiệu ở menu, kể cả khi không ở trang Tổng quan
    A.api('/api/dashboard').then(function (d) { A.badgeNew = d.counts.pending; A.refreshBadge(); }).catch(function () {});
  }

  function showLogin() {
    $('app').hidden = true; $('login').hidden = false;
    function go() {
      A.api('/api/auth/login', { method: 'POST', body: { email: $('le').value, password: $('lp').value } })
        .then(function () { location.reload(); }, function (e) { $('er').textContent = e.message; });
    }
    $('lgo').onclick = go; $('lp').onkeydown = function (e) { if (e.key === 'Enter') go(); };
  }

  A.api('/api/auth/me').then(function (d) { d.user ? showApp(d.user, d.shopUrl) : showLogin(); }, showLogin);
})(window.Admin);
