(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // [tên font, có hỗ trợ dấu tiếng Việt]
  var FONTS = [['Pacifico', 1], ['Lobster', 1], ['Baloo 2', 1], ['Oswald', 1], ['Dancing Script', 1], ['Great Vibes', 0], ['Playfair Display', 1], ['Montserrat', 1], ['Be Vietnam Pro', 1], ['Cinzel', 0]];
  var FNAMES = FONTS.map(function (f) { return f[0]; });
  var SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48, 60, 72, 96];
  var BG = ['#f4efe8', '#ffffff', '#1c1c1c', '#561e1e', '#8a2a22', '#f2c3c3', '#e8c9d2', '#2f4a78', '#2c4a2a', '#e8943a', '#f5e6a8', '#9fbce8'];
  var STICKERS = [
    { k: 'star', d: 'M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z' },
    { k: 'heart', d: 'M50 90 C8 58 4 28 24 17 C38 9 48 17 50 28 C52 17 62 9 76 17 C96 28 92 58 50 90 Z' },
    { k: 'sparkle', d: 'M50 4 C54 32 68 46 96 50 C68 54 54 68 50 96 C46 68 32 54 4 50 C32 46 46 32 50 4 Z' },
    { k: 'cloud', d: 'M26 72 C6 72 4 46 24 44 C24 22 56 16 64 38 C84 30 98 54 82 68 C80 72 72 72 68 72 Z' },
    { k: 'moon', d: 'M60 6 C28 10 8 36 12 64 C16 90 46 104 74 92 C46 88 34 62 42 40 C46 26 52 14 60 6 Z' },
    { k: 'circle' }
  ];
  var EMOJI = '✨ 🎀 🌸 ⭐ 💖 🎈 🍓 ☁️ 🌈 🦋 🐻 🎧 🍒 💌 🌟 🧸'.split(' ');
  var KEEP = ['win', 'selectable', 'evented', 'hoverCursor', 'paintFirst', 'strokeLineJoin'];
  var S = 5, PT = 0.352778 * S;          // px trên mm, px trên pt
  var W = 0, H = 0, zoom = 1;
  var CFG = null, canvas, win = null, cur = 'front', sides = {}, hist = [], hi = -1, lock = false, ME = null, tt;
  var fmt = function (n) { return (+n || 0).toLocaleString('vi-VN') + ' ₫'; };

  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 2400); }
  function hex(c) { try { return '#' + new fabric.Color(c).toHex(); } catch (e) { return '#000000'; } }
  function loadFont(f) { return Promise.all([document.fonts.load('32px "' + f + '"')]).catch(function () {}); }
  function activeObj() { return canvas.getActiveObject(); }
  function isText(o) { return !!o && (o.type === 'textbox' || o.type === 'i-text' || o.type === 'text'); }
  function content() { return canvas.getObjects().filter(function (o) { return !o.win; }); }
  function findWin() { return canvas.getObjects().filter(function (o) { return o.win; })[0] || null; }

  // ---------- Ô ảnh trong suốt ở mặt trước (không chọn, không sửa được) ----------
  function makeWindow() {
    var c = CFG.window, w = c.w * S, h = c.h * S;
    var rect = new fabric.Rect({ left: 0, top: 0, width: w, height: h, fill: '#b3aa9e', stroke: '#7d7367', strokeWidth: 1.5, strokeDashArray: [8, 5] });
    var label = new fabric.Text((c.w / 10) + ' × ' + (c.h / 10) + ' cm\nVùng ảnh trong suốt', { fontFamily: 'Be Vietnam Pro', fontSize: 11 * PT, fill: '#6f665b', textAlign: 'center', originX: 'center', originY: 'center', left: w / 2, top: h / 2 });
    var g = new fabric.Group([rect, label], { selectable: false, evented: false, hoverCursor: 'default', objectCaching: false });
    g.set({ left: c.x * S, top: c.y * S }); g.win = true;
    return g;
  }
  function keepWinTop() {
    if (lock || !win) return;
    var o = canvas.getObjects();
    if (o[o.length - 1] !== win) canvas.bringToFront(win);
  }

  // ---------- Lịch sử hoàn tác (riêng cho từng mặt) ----------
  function snap() {
    if (lock) return;
    hist = hist.slice(0, hi + 1); hist.push(JSON.stringify(canvas.toJSON(KEEP))); if (hist.length > 60) hist.shift(); hi = hist.length - 1;
    sides[cur].hist = hist; sides[cur].hi = hi; check();
  }
  function afterLoad() {
    win = cur === 'front' ? findWin() : null;
    $('bgc').value = hex(canvas.backgroundColor || BG[0]);
    canvas.renderAll(); refresh(); check();
  }
  function restore(i) {
    if (i < 0 || i >= hist.length) return;
    lock = true;
    canvas.loadFromJSON(hist[i], function () { lock = false; hi = i; sides[cur].hi = i; afterLoad(); });
  }
  function tabs() { $('sf').setAttribute('aria-pressed', cur === 'front'); $('sb').setAttribute('aria-pressed', cur === 'back'); }
  function switchSide(s) {
    if (s === cur) return;
    canvas.discardActiveObject();
    sides[cur].json = JSON.stringify(canvas.toJSON(KEEP)); sides[cur].hist = hist; sides[cur].hi = hi;
    cur = s; var st = sides[s];
    if (!st.hist.length) { st.hist = [st.json]; st.hi = 0; }
    hist = st.hist; hi = st.hi; tabs();
    lock = true;
    canvas.loadFromJSON(st.json, function () { lock = false; afterLoad(); });
  }
  function countObjs(json) { return JSON.parse(json).objects.filter(function (o) { return !o.win; }).length; }
  function hasContent() {
    sides[cur].json = JSON.stringify(canvas.toJSON(KEEP));
    return countObjs(sides.front.json || sides.front.json) + countObjs(sides.back.json) > 0;
  }

  // ---------- Thêm đối tượng ----------
  // Mặt trước: đặt ở dải dưới (nằm ngoài ô ảnh). Mặt sau: đặt giữa khung.
  function pos() { return cur === 'front' ? { x: W / 2, y: ((CFG.window.y + CFG.window.h + CFG.h) / 2) * S } : { x: W / 2, y: H / 2 }; }
  function put(o) { var p = pos(); o.set({ originX: 'center', originY: 'center', left: p.x, top: p.y }); canvas.add(o); canvas.setActiveObject(o); canvas.requestRenderAll(); }
  function addText(txt, font, typeNow) {
    font = font || 'Pacifico';
    return loadFont(font).then(function () {
      var t = new fabric.Textbox(txt || 'Sweet moments', { fontFamily: font, fontSize: Math.round(22 * PT), fill: '#3a1408', stroke: '#efe0d2', strokeWidth: Math.round(1 * S), paintFirst: 'stroke', strokeLineJoin: 'round', textAlign: 'center', width: Math.round(W * 0.8) });
      put(t);
      if (typeNow) { t.enterEditing(); t.selectAll(); }
    });
  }
  function addSticker(st) {
    var mm = cur === 'front' ? 14 : 24, o;
    if (st.k === 'circle') o = new fabric.Circle({ radius: mm / 2 * S, fill: '#e9dccb' });
    else { o = new fabric.Path(st.d, { fill: '#e9dccb' }); o.scaleToWidth(mm * S); }
    put(o);
  }
  function addEmoji(ch) {
    put(new fabric.IText(ch, { fontFamily: '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif', fontSize: Math.round((cur === 'front' ? 24 : 36) * PT) }));
  }
  function addImage(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast('Ảnh tối đa 10 MB'); return; }
    var rd = new FileReader();
    rd.onload = function () {
      fabric.Image.fromURL(rd.result, function (img) {
        var maxW = W * 0.8, maxH = cur === 'front' ? 16 * S : H * 0.6;
        img.scale(Math.min(maxW / img.width, maxH / img.height)); put(img);
      });
    };
    rd.readAsDataURL(file);
  }

  // ---------- Định dạng ----------
  function clearCharStyle(o, prop) {
    var st = o.styles || {};
    Object.keys(st).forEach(function (ln) { Object.keys(st[ln]).forEach(function (ch) { delete st[ln][ch][prop]; }); });
  }
  function done(o) {
    o.dirty = true; canvas.requestRenderAll(); canvas.fire('object:modified', { target: o }); refresh();
    if (o.isEditing && o.hiddenTextarea) o.hiddenTextarea.focus();
  }
  function setFont(f) { var o = activeObj(); if (!isText(o)) return; clearCharStyle(o, 'fontFamily'); o.set('fontFamily', f); done(o); }
  function setSize(pt) { var o = activeObj(); if (!isText(o) || !(pt > 0)) return; clearCharStyle(o, 'fontSize'); o.set({ fontSize: pt * PT, scaleX: 1, scaleY: 1 }); done(o); }
  function setOutline() {
    var o = activeObj(); if (!isText(o)) return;
    var mm = +$('ow').value;
    o.set({ stroke: mm ? $('ocol').value : null, strokeWidth: mm * S, paintFirst: 'stroke', strokeLineJoin: 'round' }); done(o);
  }
  function refresh() {
    var o = activeObj(), txt = isText(o);
    [].forEach.call(document.querySelectorAll('[data-need]'), function (el) {
      var on = el.dataset.need === 'text' ? txt : !!o; el.disabled = !on; el.classList.toggle('off', !on);
    });
    if (!o) return;
    $('pcol').value = typeof o.fill === 'string' && o.fill !== 'transparent' ? hex(o.fill) : '#ffffff';
    if (txt) {
      $('fnt').value = FNAMES.indexOf(o.fontFamily) >= 0 ? o.fontFamily : FNAMES[0];
      $('fsz').value = Math.round(o.fontSize * (o.scaleY || 1) / PT);
      $('ocol').value = hex(o.stroke || '#efe0d2');
      var mm = (o.strokeWidth || 0) / S, best = '0', bd = 99;
      [0, 0.5, 1, 1.5, 2, 3].forEach(function (v) { if (Math.abs(v - mm) < bd) { bd = Math.abs(v - mm); best = String(v); } });
      $('ow').value = best;
    }
  }
  function del() { var a = canvas.getActiveObjects(); if (!a.length) return; a.forEach(function (o) { canvas.remove(o); }); canvas.discardActiveObject(); canvas.requestRenderAll(); refresh(); }

  // ---------- Kiểm tra ----------
  function check() {
    if (!canvas || !CFG) return;
    var w = [];
    if (cur === 'front' && win) {
      var c = CFG.window, L = c.x * S, T = c.y * S, R = (c.x + c.w) * S, B = (c.y + c.h) * S, hidden = 0, part = 0;
      content().forEach(function (o) {
        var b = o.getBoundingRect(true, true);
        var inside = b.left >= L - 1 && b.top >= T - 1 && b.left + b.width <= R + 1 && b.top + b.height <= B + 1;
        var overlap = b.left < R && b.left + b.width > L && b.top < B && b.top + b.height > T;
        if (inside) hidden++; else if (overlap) part++;
      });
      if (hidden) w.push(hidden + ' đối tượng nằm hoàn toàn trong vùng ảnh nên sẽ bị cắt bỏ.');
      if (part) w.push('Có đối tượng chồng lên vùng ảnh, phần chồng sẽ bị cắt bỏ.');
    }
    content().forEach(function (o) {
      if (isText(o) && o.fontSize * (o.scaleY || 1) / S < 2.5) w.push('Có chữ cao dưới 2,5 mm, có thể khó đọc khi in.');
    });
    w = w.filter(function (x, i) { return w.indexOf(x) === i; });
    $('chk').innerHTML = w.length ? w.map(function () { return '<li class="warn"></li>'; }).join('') : '<li class="ok">Chưa phát hiện vấn đề.</li>';
    [].forEach.call($('chk').querySelectorAll('.warn'), function (li, i) { li.textContent = w[i]; });
  }

  // ---------- Vừa khung nhìn ----------
  function fit() {
    if (!canvas || !W) return;
    var availH = window.innerHeight - $('hd').offsetHeight - $('rb').offsetHeight - 90;
    var availW = $('stage').parentElement.clientWidth - 40;
    zoom = Math.max(0.3, Math.min(1, availH / H, availW / W));
    canvas.setZoom(zoom);
    canvas.setDimensions({ width: Math.round(W * zoom), height: Math.round(H * zoom) });
    canvas.requestRenderAll();
  }
  function fitHeader() {
    document.documentElement.style.setProperty('--hh', $('hd').offsetHeight + 'px');
    document.documentElement.style.setProperty('--rbh', $('rb').offsetHeight + 'px');
    fit();
  }

  // ---------- Xuất PDF hai trang (mặt trước, mặt sau) ----------
  function loadSide(json) {
    return new Promise(function (res) {
      lock = true; canvas.setZoom(1); canvas.setDimensions({ width: W, height: H });
      canvas.loadFromJSON(json, function () { lock = false; res(); });
    });
  }
  function renderSides() {
    canvas.discardActiveObject();
    var m = Math.min(6, (300 / 25.4) / S), out = {}, keep = cur;
    sides[cur].json = JSON.stringify(canvas.toJSON(KEEP));
    var chain = Promise.resolve();
    ['front', 'back'].forEach(function (s) {
      chain = chain.then(function () { return loadSide(sides[s].json); }).then(function () {
        if (s === 'front') { var wn = findWin(); if (wn) wn.getObjects()[1].set('visible', false); } // bỏ chữ chú thích khi in
        out[s] = canvas.toDataURL({ format: 'jpeg', quality: 0.92, multiplier: m });
      });
    });
    return chain.then(function () { return loadSide(sides[keep].json); }).then(function () { afterLoad(); fit(); return out; });
  }
  function loadImg(src) { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.src = src; }); }
  function exportBlobs() {
    return renderSides().then(function (o) {
      var jsPDF = window.jspdf.jsPDF, pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [CFG.w, CFG.h] });
      pdf.addImage(o.front, 'JPEG', 0, 0, CFG.w, CFG.h);
      pdf.addPage([CFG.w, CFG.h], 'portrait');
      pdf.addImage(o.back, 'JPEG', 0, 0, CFG.w, CFG.h);
      return Promise.all([loadImg(o.front), loadImg(o.back)]).then(function (im) {
        var sc = Math.min(1, 900 / im[0].height), pw = Math.round(im[0].width * sc), ph = Math.round(im[0].height * sc), gap = 24;
        var cv = document.createElement('canvas'); cv.width = pw * 2 + gap * 3; cv.height = ph + gap * 2;
        var ctx = cv.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(im[0], gap, gap, pw, ph); ctx.drawImage(im[1], pw + gap * 2, gap, pw, ph);
        return new Promise(function (res) { cv.toBlob(function (b) { res([pdf.output('blob'), b]); }, 'image/jpeg', 0.85); });
      });
    });
  }

  // ---------- Đặt hàng ----------
  function openOrder() {
    if (!hasContent()) { toast('Hãy thêm nội dung vào thiết kế trước'); return; }
    $('mform').hidden = false; $('mdone').hidden = true; $('oerr').textContent = '';
    $('msum').textContent = CFG.name + ' · ' + (CFG.w / 10) + ' × ' + (CFG.h / 10) + ' cm · hai mặt · đơn giá ' + fmt(CFG.price);
    $('mlogin').innerHTML = ME ? '' : 'Bạn đang đặt với tư cách khách. <a href="/account/?next=%2Fphotobooth%2F" style="text-decoration:underline">Đăng nhập</a> để theo dõi đơn (thiết kế hiện tại sẽ không được lưu khi chuyển trang).';
    if (ME) { if (!$('oname').value) $('oname').value = ME.name || ''; if (!$('ophone').value) $('ophone').value = ME.phone || ''; if (!$('omail').value) $('omail').value = ME.email || ''; }
    totals(); $('mo').hidden = false;
  }
  function totals() { var q = Math.min(99, Math.max(1, parseInt($('oqty').value, 10) || 1)); $('mtot').innerHTML = 'Tạm tính: <b>' + fmt(CFG.price * q) + '</b> (chưa gồm phí vận chuyển nếu có)'; }
  function submitOrder() {
    var name = $('oname').value.trim(), phone = $('ophone').value.trim(), addr = $('oaddr').value.trim();
    if (!name || !phone || !addr) { $('oerr').textContent = 'Vui lòng nhập họ tên, số điện thoại và địa chỉ.'; return; }
    var btn = $('ogo'); btn.disabled = true; btn.textContent = 'Đang gửi thiết kế…'; $('oerr').textContent = '';
    exportBlobs().then(function (b) {
      var fd = new FormData();
      fd.append('product', CFG.id); fd.append('qty', $('oqty').value); fd.append('name', name); fd.append('phone', phone);
      fd.append('email', $('omail').value.trim()); fd.append('address', addr); fd.append('note', $('onote').value.trim());
      fd.append('pdf', b[0], 'photobooth.pdf'); fd.append('preview', b[1], 'preview.jpg');
      return fetch('/api/designs', { method: 'POST', body: fd, credentials: 'same-origin' });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Không gửi được'); return d; }); })
      .then(function (d) {
        $('mform').hidden = true; $('mdone').hidden = false;
        $('mdone').innerHTML = '<h2>Đã gửi thiết kế!</h2><p>Mã đơn: <b>' + esc(d.id) + '</b><br>Tạm tính: <b>' + fmt(d.total) + '</b></p><p class="lab">Shop đã nhận file PDF hai mặt của bạn và sẽ liên hệ xác nhận. ' +
          (ME ? 'Bạn có thể theo dõi đơn tại <a href="/account/" style="text-decoration:underline">Tài khoản</a>.' : 'Hãy lưu mã đơn để tra cứu cùng số điện thoại tại trang <a href="/account/" style="text-decoration:underline">Tài khoản</a>.') + '</p><button class="btn o sm" id="mclose">Đóng</button>';
        $('mclose').onclick = function () { $('mo').hidden = true; };
      })
      .catch(function (e) { $('oerr').textContent = e.message; })
      .then(function () { btn.disabled = false; btn.textContent = 'Gửi thiết kế cho shop'; });
  }

  // ---------- Khởi động ----------
  function bind() {
    $('rb').addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    $('sf').onclick = function () { switchSide('front'); }; $('sb').onclick = function () { switchSide('back'); };
    $('bgc').oninput = function () { canvas.backgroundColor = this.value; canvas.requestRenderAll(); };
    $('bgc').onchange = function () { snap(); };
    $('tText').onclick = function () { addText('Sweet moments', 'Pacifico', true); };
    $('tImg').onchange = function () { addImage(this.files[0]); this.value = ''; };
    $('tStk').onclick = function () { var h = $('stk').hidden; $('stk').hidden = !h; this.setAttribute('aria-expanded', h); };
    document.addEventListener('click', function (e) { if (!e.target.closest('.pop')) { $('stk').hidden = true; $('tStk').setAttribute('aria-expanded', 'false'); } });
    $('fnt').onchange = function () { var f = this.value; loadFont(f).then(function () { setFont(f); }); };
    $('fsz').onchange = function () { setSize(+this.value); };
    $('szm').onclick = function () { setSize((+$('fsz').value || 20) - 1); };
    $('szp').onclick = function () { setSize((+$('fsz').value || 20) + 1); };
    $('pcol').oninput = function () { var o = activeObj(); if (!o) return; if (isText(o)) clearCharStyle(o, 'fill'); o.set('fill', this.value); o.dirty = true; canvas.requestRenderAll(); };
    $('pcol').onchange = function () { var o = activeObj(); if (o) canvas.fire('object:modified', { target: o }); };
    $('ocol').onchange = setOutline; $('ow').onchange = setOutline;
    $('pdel').onclick = del;
    $('pdup').onclick = function () { var o = activeObj(); if (!o) return; o.clone(function (c) { c.set({ left: o.left + 14, top: o.top + 14 }); canvas.add(c); canvas.setActiveObject(c); canvas.requestRenderAll(); }); };
    $('pfr').onclick = function () { var o = activeObj(); if (o) { canvas.bringToFront(o); done(o); } };
    $('pbk').onclick = function () { var o = activeObj(); if (o) { canvas.sendToBack(o); done(o); } };
    $('undo').onclick = function () { restore(hi - 1); }; $('redo').onclick = function () { restore(hi + 1); };
    $('chg').onclick = function (e) { if (hasContent() && !confirm('Rời trang sẽ mất thiết kế hiện tại. Tiếp tục?')) e.preventDefault(); };
    $('order').onclick = openOrder; $('mx').onclick = function () { $('mo').hidden = true; };
    $('oqty').oninput = totals; $('ogo').onclick = submitOrder;
    $('dlpdf').onclick = function () {
      if (!hasContent()) { toast('Hãy thêm nội dung trước'); return; }
      exportBlobs().then(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b[0]); a.download = 'photobooth-beyond.pdf'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); });
    };
    document.addEventListener('keydown', function (e) {
      var o = activeObj(), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), t = e.target.tagName;
      if (t === 'INPUT' || t === 'SELECT' || (t === 'TEXTAREA' && o && o.isEditing)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { if (o && o.isEditing) return; e.preventDefault(); del(); }
      else if (mod && k === 'z') { e.preventDefault(); restore(e.shiftKey ? hi + 1 : hi - 1); }
      else if (mod && k === 'y') { e.preventDefault(); restore(hi + 1); }
    });
    FONTS.forEach(function (f) { var o = document.createElement('option'); o.value = f[0]; o.textContent = f[0] + (f[1] ? '' : ' (không dấu)'); $('fnt').appendChild(o); });
    SIZES.forEach(function (s) { var o = document.createElement('option'); o.value = s; $('szl').appendChild(o); });
    BG.forEach(function (c) { var b = document.createElement('button'); b.style.background = c; b.title = c; b.setAttribute('aria-label', 'Màu nền ' + c); b.onclick = function () { canvas.backgroundColor = c; $('bgc').value = c; canvas.requestRenderAll(); snap(); }; $('bgs').appendChild(b); });
    var g = $('stk');
    STICKERS.forEach(function (st) {
      var b = document.createElement('button'); b.title = 'Sticker';
      b.innerHTML = st.k === 'circle' ? '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg>' : '<svg viewBox="0 0 100 100"><path d="' + st.d + '"/></svg>';
      b.onclick = function () { $('stk').hidden = true; addSticker(st); }; g.appendChild(b);
    });
    g.appendChild(document.createElement('hr'));
    EMOJI.forEach(function (ch) { var b = document.createElement('button'); b.textContent = ch; b.title = 'Sticker ' + ch; b.onclick = function () { $('stk').hidden = true; addEmoji(ch); }; g.appendChild(b); });
  }

  function init() {
    fitHeader(); window.addEventListener('resize', fitHeader);
    if (!window.fabric || !window.jspdf) { $('info').textContent = 'Không tải được thư viện thiết kế (fabric.js, jsPDF). Hãy kiểm tra kết nối mạng.'; return; }
    Promise.all([fetch('/api/designs/photobooth').then(function (r) { return r.json(); }), fetch('/api/auth/me', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).catch(function () { return {}; })]).then(function (r) {
      CFG = r[0]; ME = r[1].user || null;
      W = Math.round(CFG.w * S); H = Math.round(CFG.h * S);
      canvas = new fabric.Canvas('c', { preserveObjectStacking: true, backgroundColor: BG[0] });
      canvas.setDimensions({ width: W, height: H });
      lock = true; win = makeWindow(); canvas.add(win); lock = false;
      sides = { front: { json: null, hist: [], hi: -1 }, back: { json: JSON.stringify({ version: fabric.version, objects: [], background: BG[0] }), hist: [], hi: -1 } };
      hist = sides.front.hist; hi = -1;
      ['selection:created', 'selection:updated', 'selection:cleared', 'text:editing:entered', 'text:editing:exited'].forEach(function (e) { canvas.on(e, refresh); });
      canvas.on('object:added', keepWinTop); canvas.on('object:modified', keepWinTop);
      ['object:added', 'object:modified', 'object:removed'].forEach(function (e) { canvas.on(e, snap); });
      canvas.on('text:changed', check);
      bind();
      $('info').textContent = CFG.name + ' · ' + (CFG.w / 10) + ' × ' + (CFG.h / 10) + ' cm · ô ảnh ' + (CFG.window.w / 10) + ' × ' + (CFG.window.h / 10) + ' cm';
      $('price').textContent = 'Đơn giá: ' + fmt(CFG.price);
      $('bgc').value = BG[0]; snap(); refresh(); fitHeader();
      Promise.all(FNAMES.map(loadFont)).then(function () { canvas.requestRenderAll(); });
    }).catch(function () { $('info').textContent = 'Không tải được cấu hình sản phẩm.'; });
  }
  init();
})();
