// Quản lý sản phẩm: danh sách, thêm, sửa, xóa, màu sắc và ảnh
(function (A) {
  var $ = A.$, esc = A.esc, E = null;
  var SHAPES = ['wallet', 'card', 'zip', 'key', 'tag', 'pass', 'lan', 'round', 'frame', 'mirror'];

  function thumbs(a) { return a.map(function (id, i) { return '<img class="tn" src="/uploads/' + esc(id) + '" alt="" title="Bấm để xóa ảnh" data-i="' + i + '">'; }).join(''); }
  function upload(input, arr, done) {
    var fs = [].slice.call(input.files); if (!fs.length) return;
    $('fmsg').textContent = 'Đang tải ảnh…';
    fs.reduce(function (pr, f) {
      return pr.then(function () { var fd = new FormData(); fd.append('file', f); return A.api('/api/upload', { method: 'POST', body: fd }).then(function (r) { arr.push(r.id); }); });
    }, Promise.resolve()).then(function () { $('fmsg').textContent = ''; done(); if ($('dz')) drawZone(); }, function (e) { $('fmsg').textContent = e.message; });
  }
  function drawCols() {
    var c = $('fcol'); c.innerHTML = '';
    E.colors.forEach(function (col, k) {
      var d = document.createElement('div'); d.className = 'crow';
      d.innerHTML = '<input type="text" placeholder="Tên màu" value="' + esc(col.name) + '" aria-label="Tên màu"><input type="color" value="' + esc(col.hex || '#9a5a2c') + '" aria-label="Mã màu"><span>' + thumbs(col.images || []) + '</span><input type="file" accept="image/*" multiple aria-label="Tải ảnh cho màu"><button class="btn ghost sm">Xóa màu</button>';
      var ins = d.querySelectorAll('input');
      ins[0].oninput = function () { col.name = this.value; }; ins[1].oninput = function () { col.hex = this.value; };
      ins[2].onchange = function () { col.images = col.images || []; upload(this, col.images, drawCols); };
      d.querySelector('button').onclick = function () { E.colors.splice(k, 1); drawCols(); };
      [].forEach.call(d.querySelectorAll('.tn'), function (t) { t.onclick = function () { col.images.splice(+t.dataset.i, 1); drawCols(); }; });
      c.appendChild(d);
    });
  }
  function drawImgs() {
    var c = $('fimg'); c.innerHTML = thumbs(E.images) + '<br><input type="file" accept="image/*" multiple aria-label="Tải ảnh chung">';
    c.querySelector('input').onchange = function () { upload(this, E.images, drawImgs); };
    [].forEach.call(c.querySelectorAll('.tn'), function (t) { t.onclick = function () { E.images.splice(+t.dataset.i, 1); drawImgs(); }; });
  }

  // ----- Cấu hình tự thiết kế: kéo khung để chọn vùng đặt chữ trên ảnh -----
  function firstImage() {
    var c = E.colors.filter(function (x) { return x.images && x.images[0]; })[0];
    return c ? c.images[0] : (E.images[0] || null);
  }
  function drawZone() {
    var on = $('dz').checked; $('dbox').hidden = !on; if (!on) return;
    var z = $('zed'), url = firstImage(), D = E.design;
    function place() {
      var r = $('zr'); r.style.left = D.zone.x * 100 + '%'; r.style.top = D.zone.y * 100 + '%'; r.style.width = D.zone.w * 100 + '%'; r.style.height = D.zone.h * 100 + '%';
    }
    function ratioFromInputs() { return (+$('dw').value || 1) / (+$('dh').value || 1); }
    if (url) {
      z.style.backgroundImage = 'url(/uploads/' + url + ')';
      var im = new Image(); im.onload = function () { z.style.aspectRatio = im.naturalWidth + ' / ' + im.naturalHeight; $('dnote').textContent = 'Ảnh dùng làm nền thiết kế (tỉ lệ ' + (im.naturalWidth / im.naturalHeight).toFixed(2) + '). Chiều cao thật sẽ tự tính theo ảnh.'; }; im.src = '/uploads/' + url;
    } else {
      z.style.backgroundImage = 'none'; z.style.aspectRatio = String(ratioFromInputs());
      $('dnote').textContent = 'Chưa có ảnh sản phẩm nên khung thiết kế dùng hình dạng và kích thước bên trên. Tải ảnh (nên nền trong suốt, cắt sát sản phẩm) để dùng ảnh làm nền.';
    }
    place();
    function drag(e, mode) {
      e.preventDefault(); e.stopPropagation();
      var box = z.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, s = { x: D.zone.x, y: D.zone.y, w: D.zone.w, h: D.zone.h };
      function mv(ev) {
        var dx = (ev.clientX - sx) / box.width, dy = (ev.clientY - sy) / box.height;
        if (mode === 'move') { D.zone.x = Math.min(1 - s.w, Math.max(0, s.x + dx)); D.zone.y = Math.min(1 - s.h, Math.max(0, s.y + dy)); }
        else { D.zone.w = Math.min(1 - s.x, Math.max(0.05, s.w + dx)); D.zone.h = Math.min(1 - s.y, Math.max(0.05, s.h + dy)); }
        place();
      }
      function up() { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    $('zr').onpointerdown = function (e) { drag(e, 'move'); };
    $('zh').onpointerdown = function (e) { drag(e, 'size'); };
  }

  function save() {
    var n = $('fn').value.trim(), pv = $('fp').value;
    if (!n || pv === '' || +pv < 0) { $('fmsg').textContent = 'Hãy nhập tên và giá.'; return; }
    var cols = E.colors.filter(function (c) { return c.name || c.hex; }).map(function (c) { var o = { name: c.name || 'Màu', hex: c.hex || '#9a5a2c' }; if (c.images && c.images.length) o.images = c.images; return o; });
    if (!cols.length) cols = [{ name: 'Mặc định', hex: '#9a5a2c' }];
    var id = E.id || A.slug(n) + '-' + Math.random().toString(36).slice(2, 6);
    E.design.enabled = $('dz').checked; E.design.w = +$('dw').value || 70; E.design.h = +$('dh').value || 70; E.design.shape = $('dsh').value;
    var d = { name: n, price: +pv, category: $('fc').value, shape: $('fsh').value, description: $('fd').value, specs: $('fx').value, order: +$('fo').value || 0, featured: $('ff').checked, personalisation: $('fk').checked, colors: cols, images: E.images, design: E.design };
    $('fsave').disabled = true;
    A.api('/api/products/' + encodeURIComponent(id), { method: 'PUT', body: d }).then(function () { A.toast('Đã lưu sản phẩm'); A.reload(); }, function (e) { $('fmsg').textContent = e.message; $('fsave').disabled = false; });
  }

  function form(p, nextOrd) {
    var defD = { enabled: false, w: 70, h: 70, shape: 'round', radius: 4, zone: { x: 0.15, y: 0.6, w: 0.7, h: 0.25 } };
    E = p ? { id: p.id, colors: JSON.parse(JSON.stringify(p.colors)), images: p.images.slice(), design: Object.assign({}, defD, p.design && p.design.enabled ? JSON.parse(JSON.stringify(p.design)) : {}) } : { id: null, colors: [{ name: '', hex: '#9a5a2c', images: [] }], images: [], design: defD };
    var f = $('af');
    f.innerHTML = '<div class="card fm" style="margin-bottom:20px"><h2>' + (p ? 'Sửa sản phẩm' : 'Thêm sản phẩm') + '</h2>' +
      '<label>Tên sản phẩm<input type="text" id="fn"></label><div class="two"><label>Giá (₫)<input type="number" id="fp" min="0"></label><label>Thứ tự hiển thị<input type="number" id="fo"></label>' +
      '<label>Danh mục<select id="fc">' + Object.keys(A.CATS).map(function (k) { return '<option value="' + k + '">' + A.CATS[k] + '</option>'; }).join('') + '</select></label>' +
      '<label>Hình mẫu khi chưa có ảnh<select id="fsh">' + SHAPES.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></label></div>' +
      '<label>Mô tả<textarea id="fd" rows="4"></textarea></label><label>Thông số<textarea id="fx" rows="3"></textarea></label>' +
      '<label><input type="checkbox" id="ff">Hiện ở mục bán chạy trang chủ</label><label><input type="checkbox" id="fk">Cho khách khắc tên</label>' +
      '<label>Màu sắc (mỗi màu có thể có ảnh riêng)</label><div id="fcol"></div><button class="btn ghost sm" id="fadd">+ Thêm màu</button>' +
      '<div class="dsn" style="margin-top:20px"><label style="margin-bottom:8px"><input type="checkbox" id="dz">Cho khách tự thiết kế / khắc tên trên sản phẩm này (hiện ở trang Tự thiết kế)</label><div id="dbox" hidden>' +
      '<div class="two"><label>Chiều rộng thật (mm)<input type="number" id="dw" min="10" max="400"></label><label>Chiều cao thật (mm)<input type="number" id="dh" min="10" max="400"></label></div>' +
      '<label>Hình dạng (chỉ dùng khi chưa có ảnh)<select id="dsh"><option value="round">Chữ nhật bo góc</option><option value="arch">Đỉnh cong</option><option value="circle">Tròn</option><option value="mirror">Gương cầm tay</option></select></label>' +
      '<label>Vùng đặt chữ: kéo khung nét đứt trên ảnh, kéo chấm góc để đổi cỡ</label><div class="zed" id="zed"><div class="zr" id="zr"><div class="zh" id="zh"></div></div></div><p class="empty" id="dnote" style="padding:8px 0 0"></p></div></div>' +
      '<label style="margin-top:18px">Ảnh chung của sản phẩm</label><div id="fimg"></div>' +
      '<div class="bar" style="margin:22px 0 0"><button class="btn" id="fsave">Lưu</button><button class="btn ghost" id="fcancel">Hủy</button><span id="fmsg" class="err" style="margin:0"></span></div></div>';
    $('fn').value = p ? p.name : ''; $('fp').value = p ? p.price : ''; $('fo').value = p ? p.order : nextOrd;
    $('fc').value = p ? p.category : 'wallets'; $('fsh').value = p ? p.shape : 'card'; $('fd').value = p ? p.description : ''; $('fx').value = p ? p.specs : '';
    $('ff').checked = p ? p.featured : false; $('fk').checked = p ? p.personalisation : true;
    $('dz').checked = !!E.design.enabled; $('dw').value = E.design.w; $('dh').value = E.design.h; $('dsh').value = E.design.shape;
    $('dz').onchange = drawZone; $('dw').oninput = $('dh').oninput = drawZone; drawCols(); drawImgs(); drawZone();
    $('fadd').onclick = function () { E.colors.push({ name: '', hex: '#9a5a2c', images: [] }); drawCols(); };
    $('fcancel').onclick = function () { f.innerHTML = ''; };
    $('fsave').onclick = save; f.scrollIntoView({ behavior: 'smooth' });
  }

  A.views.products = function (el) {
    return A.api('/api/products').then(function (L) {
      el.innerHTML = '<div id="af"></div><div class="card"><div class="bar"><button class="btn" id="anew">+ Thêm sản phẩm</button><span class="empty" style="padding:0">' + L.length + ' sản phẩm</span></div><div class="tw"><table class="tbl"><tr><th></th><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Trang chủ</th><th></th></tr>' +
        L.map(function (p) {
          var im = (p.colors[0] && p.colors[0].images && p.colors[0].images[0]) || p.images[0];
          return '<tr><td>' + (im ? '<img class="tn" style="cursor:default" src="/uploads/' + esc(im) + '" alt="">' : '<span class="tn" style="display:inline-block;background:' + esc((p.colors[0] || {}).hex || '#ccc') + '"></span>') + '</td><td><b>' + esc(p.name) + '</b></td><td>' + esc(A.CATS[p.category] || p.category) + '</td><td>' + A.fmt(p.price) + '</td><td>' + (p.featured ? 'Có' : '') + (p.design && p.design.enabled ? ' <span class="tag" style="margin:0">Thiết kế</span>' : '') + '</td><td style="text-align:right;white-space:nowrap"><button class="btn ghost sm" data-e="' + esc(p.id) + '">Sửa</button> <button class="btn ghost sm del" data-d="' + esc(p.id) + '">Xóa</button></td></tr>';
        }).join('') + '</table></div>' + (L.length ? '' : '<p class="empty">Chưa có sản phẩm.</p>') + '</div>';
      $('anew').onclick = function () { form(null, L.length + 1); };
      [].forEach.call(el.querySelectorAll('[data-e]'), function (b) { b.onclick = function () { form(L.find(function (x) { return x.id === b.dataset.e; }), 0); }; });
      [].forEach.call(el.querySelectorAll('[data-d]'), function (b) { A.confirmDelete(b, function () { return A.api('/api/products/' + encodeURIComponent(b.dataset.d), { method: 'DELETE' }); }, A.reload); });
    });
  };
})(window.Admin);
