(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return (+n || 0).toLocaleString('vi-VN') + ' ₫'; };
  var ST = { 'new': 'Mới đặt', proc: 'Đang xử lý', ship: 'Đang giao', done: 'Hoàn thành', cancel: 'Đã hủy' };
  var STEPS = ['new', 'proc', 'ship', 'done'];
  var tt;
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 2400); }

  function api(url, opt) {
    opt = opt || {};
    var h = {};
    if (opt.body) { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(opt.body); }
    return fetch(url, Object.assign({ credentials: 'same-origin' }, opt, { headers: h })).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Có lỗi xảy ra'); return d; });
    });
  }
  function nextUrl() {
    var n = new URLSearchParams(location.search).get('next');
    return n && n.charAt(0) === '/' && n.charAt(1) !== '/' ? n : null;
  }
  function done(u) { var n = nextUrl(); if (n) location.href = n; else render(u); }
  function timeline(s) {
    if (s === 'cancel') return '<span class="pill x">Đã hủy</span>';
    var i = STEPS.indexOf(s);
    return STEPS.map(function (k, j) { return '<span class="pill' + (j <= i ? ' on' : '') + '">' + ST[k] + '</span>'; }).join('');
  }
  function when(iso) { return esc(String(iso || '').slice(0, 16).replace('T', ' ')); }

  // ---- Google ----
  function googleButton(holder) {
    api('/api/auth/config').then(function (c) {
      if (!c.googleClientId) { holder.style.display = 'none'; return; }
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
      s.onerror = function () { holder.textContent = 'Không tải được đăng nhập Google. Bạn vẫn có thể dùng email và mật khẩu.'; };
      s.onload = function () {
        google.accounts.id.initialize({
          client_id: c.googleClientId,
          callback: function (resp) {
            api('/api/auth/google', { method: 'POST', body: { credential: resp.credential } })
              .then(function (d) { done(d.user); }, function (e) { toast(e.message); });
          }
        });
        google.accounts.id.renderButton(holder, { theme: 'outline', size: 'large', width: 300, text: 'continue_with', locale: 'vi' });
      };
      document.head.appendChild(s);
    }).catch(function () { holder.style.display = 'none'; });
  }

  // ---- Giao diện khi chưa đăng nhập ----
  function renderGuest() {
    $('acc').innerHTML =
      '<h1 class="pt">Tài khoản</h1><p class="lab">Bạn vẫn có thể mua hàng mà không cần tài khoản. Đăng nhập để theo dõi đơn hàng và đặt nhanh hơn.</p>' +
      '<div class="acc-grid"><div class="box"><div class="tabs"><button class="opt" id="tl" aria-pressed="true">Đăng nhập</button><button class="opt" id="tr" aria-pressed="false">Đăng ký</button></div>' +
      '<div id="fl"><label>Email<input type="text" id="le" autocomplete="email"></label><label>Mật khẩu<input type="password" id="lp" autocomplete="current-password"></label>' +
      '<button class="btn sm" id="lgo">Đăng nhập</button></div>' +
      '<div id="fr" hidden><label>Họ và tên<input type="text" id="rn" autocomplete="name"></label><label>Số điện thoại<input type="text" id="rp" autocomplete="tel"></label>' +
      '<label>Email<input type="text" id="re" autocomplete="email"></label><label>Mật khẩu (tối thiểu 8 ký tự)<input type="password" id="rw" autocomplete="new-password"></label>' +
      '<button class="btn sm" id="rgo">Tạo tài khoản</button></div><p class="err" id="er"></p>' +
      '<div class="sep">hoặc</div><div id="gg"></div></div>' +
      '<div class="box"><h2>Tra cứu đơn hàng</h2><p class="lab">Không cần đăng nhập. Nhập mã đơn và số điện thoại đã dùng khi đặt.</p>' +
      '<label>Mã đơn (ví dụ DH… hoặc TK…)<input type="text" id="ti"></label><label>Số điện thoại<input type="text" id="tp"></label>' +
      '<button class="btn sm" id="tgo">Tra cứu</button><div id="tr2" style="margin-top:16px"></div></div></div>';
    function mode(login) {
      $('fl').hidden = !login; $('fr').hidden = login;
      $('tl').setAttribute('aria-pressed', login); $('tr').setAttribute('aria-pressed', !login); $('er').textContent = '';
    }
    $('tl').onclick = function () { mode(true); }; $('tr').onclick = function () { mode(false); };
    function fail(e) { $('er').textContent = e.message; }
    $('lgo').onclick = function () {
      api('/api/auth/login', { method: 'POST', body: { email: $('le').value, password: $('lp').value } }).then(function (d) { done(d.user); }, fail);
    };
    $('lp').onkeydown = function (e) { if (e.key === 'Enter') $('lgo').click(); };
    $('rgo').onclick = function () {
      api('/api/auth/register', { method: 'POST', body: { name: $('rn').value, phone: $('rp').value, email: $('re').value, password: $('rw').value } }).then(function (d) { done(d.user); }, fail);
    };
    $('tgo').onclick = function () {
      var id = encodeURIComponent($('ti').value.trim()), ph = encodeURIComponent($('tp').value.trim());
      var isDesign = $('ti').value.trim().toUpperCase().indexOf('TK') === 0;
      api('/api/' + (isDesign ? 'designs' : 'orders') + '/track?id=' + id + '&phone=' + ph).then(function (o) {
        $('tr2').innerHTML = '<div class="oc"><div><b>' + esc(o.id) + '</b> · ' + when(o.createdAt) + '<br>' +
          (isDesign ? esc(o.productName) + ' × ' + o.qty : o.items.map(function (i) { return esc(i.name) + ' × ' + i.qty; }).join('<br>')) +
          '<br><b>' + fmt(o.total) + '</b><br>' + timeline(o.status) + '</div></div>';
      }, function (e) { $('tr2').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
    };
    googleButton($('gg'));
  }

  // ---- Giao diện khi đã đăng nhập ----
  function renderUser(u) {
    $('acc').innerHTML =
      '<h1 class="pt">Xin chào, ' + esc(u.name) + '</h1><p class="lab">' + esc(u.email) + '</p>' +
      '<div class="acc-grid"><div class="box"><h2>Thông tin</h2><label>Họ và tên<input type="text" id="pn"></label><label>Số điện thoại<input type="text" id="pp"></label>' +
      '<div class="row"><button class="btn sm" id="psv">Lưu</button><button class="btn o sm" id="plo">Đăng xuất</button></div><p class="err" id="er"></p></div>' +
      '<div class="box"><h2>Đơn hàng của tôi</h2><div id="mo"><p class="lab">Đang tải…</p></div></div></div>';
    $('pn').value = u.name || ''; $('pp').value = u.phone || '';
    $('psv').onclick = function () {
      api('/api/auth/me', { method: 'PATCH', body: { name: $('pn').value, phone: $('pp').value } }).then(function () { toast('Đã lưu'); }, function (e) { $('er').textContent = e.message; });
    };
    $('plo').onclick = function () { api('/api/auth/logout', { method: 'POST' }).then(function () { location.href = '/account/'; }); };
    Promise.all([api('/api/orders/mine'), api('/api/designs/mine')]).then(function (r) {
      var rows = r[0].map(function (o) { return { t: o.createdAt, h: '<div class="oc"><div><b>' + esc(o.id) + '</b> · ' + when(o.createdAt) + '<br>' + o.items.map(function (i) { return esc(i.name) + ' (' + esc(i.color) + ') × ' + i.qty + (i.engrave ? ' · Khắc: ' + esc(i.engrave) : ''); }).join('<br>') + '<br><b>' + fmt(o.total) + '</b><br>' + timeline(o.status) + '</div></div>' }; })
        .concat(r[1].map(function (d) { return { t: d.createdAt, h: '<div class="oc"><img src="/api/designs/' + esc(d.id) + '/preview" alt="Thiết kế"><div><b>' + esc(d.id) + '</b> · ' + when(d.createdAt) + '<br>Tự thiết kế: ' + esc(d.productName) + (d.color ? ' · màu ' + esc(d.color) : '') + ' × ' + d.qty + '<br><b>' + fmt(d.total) + '</b> · <a href="/api/designs/' + esc(d.id) + '/pdf" target="_blank" rel="noopener">Xem PDF</a><br>' + timeline(d.status) + '</div></div>' }; }))
        .sort(function (a, b) { return String(b.t).localeCompare(String(a.t)); });
      $('mo').innerHTML = rows.length ? rows.map(function (x) { return x.h; }).join('') : '<p class="lab">Bạn chưa có đơn hàng nào. <a href="/#san-pham" style="text-decoration:underline">Xem sản phẩm</a> hoặc <a href="/design/" style="text-decoration:underline">tự thiết kế</a>.</p>';
    }).catch(function () { $('mo').innerHTML = '<p class="err">Không tải được đơn hàng.</p>'; });
  }

  function render(u) { u ? renderUser(u) : renderGuest(); }
  api('/api/auth/me').then(function (d) { if (d.user && nextUrl()) { location.href = nextUrl(); return; } render(d.user); }, function () { render(null); });
})();
