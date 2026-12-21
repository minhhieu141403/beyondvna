// Dữ liệu địa chỉ 3 cấp (tỉnh, quận/huyện, phường/xã) cho form thanh toán
(function (A) {
  A.views.addresses = function (el) {
    return A.api('/api/addresses').then(function (L) {
      var nd = L.reduce(function (a, p) { return a + p.districts.length; }, 0);
      el.innerHTML = '<div class="card"><h2>Địa chỉ giao hàng</h2><p>Đã nhập <b>' + L.length + '</b> tỉnh/thành, <b>' + nd + '</b> quận/huyện.</p>' +
        '<p class="empty" style="padding:0 0 12px">Chọn file JSON danh sách tỉnh/thành, quận/huyện, phường/xã (mỗi tỉnh có <code>name</code> và <code>districts</code>, mỗi quận có <code>name</code> và <code>wards</code>). Dữ liệu cùng tên tỉnh sẽ được ghi đè.</p>' +
        '<input type="file" accept=".json,application/json" id="afile"><p class="empty" id="amsg" style="padding:8px 0 0"></p></div>';
      A.$('afile').onchange = function () {
        var f = this.files[0]; if (!f) return;
        var rd = new FileReader();
        rd.onload = function () {
          var arr; try { arr = JSON.parse(rd.result); } catch (e) { A.$('amsg').textContent = 'File không đọc được.'; return; }
          if (!Array.isArray(arr) || !arr.length) { A.$('amsg').textContent = 'File phải là danh sách tỉnh/thành.'; return; }
          var list = arr.map(function (p) { return { name: String(p.name || p.Name || ''), districts: (p.districts || p.Districts || []).map(function (d) { return { name: String(d.name || d.Name || ''), wards: (d.wards || d.Wards || []).map(function (w) { return typeof w === 'string' ? w : String(w.name || w.Name || ''); }) }; }) }; }).filter(function (p) { return p.name; });
          var i = 0;
          list.reduce(function (pr, p) { return pr.then(function () { return A.api('/api/addresses/' + encodeURIComponent(A.slug(p.name)), { method: 'PUT', body: p }).then(function () { i++; A.$('amsg').textContent = 'Đang nhập ' + i + '/' + list.length + '…'; }); }); }, Promise.resolve())
            .then(function () { A.$('amsg').textContent = 'Hoàn tất.'; setTimeout(A.reload, 800); }, function (e) { A.$('amsg').textContent = e.message; });
        };
        rd.readAsText(f);
      };
    });
  };
})(window.Admin);
