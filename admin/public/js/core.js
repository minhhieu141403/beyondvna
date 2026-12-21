// Hàm dùng chung cho mọi trang quản trị. Mỗi chức năng đăng ký vào Admin.views (xem các file còn lại).
window.Admin = (function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return (+n || 0).toLocaleString('vi-VN') + ' ₫'; };
  var CATS = { wallets: 'Ví & thẻ', keychains: 'Móc khóa', travel: 'Du lịch', frames: 'Khung ảnh', mirrors: 'Gương' };
  var ST = { 'new': 'Mới', proc: 'Đang xử lý', ship: 'Đang giao', done: 'Hoàn thành', cancel: 'Đã hủy' };
  var tt;

  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 2400); }

  function api(url, opt) {
    opt = opt || {};
    var h = {};
    if (opt.body && !(opt.body instanceof FormData)) { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(opt.body); }
    return fetch(url, Object.assign({ credentials: 'same-origin' }, opt, { headers: h })).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401 && url.indexOf('/api/auth/') !== 0) { location.reload(); }
        if (!r.ok) throw new Error(d.error || 'Lỗi ' + r.status);
        return d;
      });
    });
  }
  function when(iso) { return esc(String(iso || '').replace('T', ' ').slice(0, 16)); }
  function slug(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sp'; }
  function badge(s) { return '<span class="bg ' + esc(s) + '">' + esc(ST[s] || s) + '</span>'; }
  function statusSelect(attr, id, cur) {
    return '<select class="sel" ' + attr + '="' + esc(id) + '" aria-label="Trạng thái">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + ST[k] + '</option>'; }).join('') + '</select>';
  }
  // Nút xóa: bấm lần 1 đổi chữ, bấm lần 2 mới xóa
  function confirmDelete(btn, fn, after) {
    btn.onclick = function () {
      if (btn.dataset.s !== '1') { btn.dataset.s = '1'; btn.textContent = 'Bấm lại để xóa'; setTimeout(function () { btn.dataset.s = ''; btn.textContent = 'Xóa'; }, 3500); return; }
      fn().then(function () { toast('Đã xóa'); if (after) after(); }, function (e) { toast(e.message); });
    };
  }
  return { $: $, esc: esc, fmt: fmt, CATS: CATS, ST: ST, api: api, toast: toast, when: when, slug: slug, badge: badge, statusSelect: statusSelect, confirmDelete: confirmDelete, views: {}, reload: function () {} };
})();
