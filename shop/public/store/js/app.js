

var P=[];/*{id:1,n:"Ví MagSafe",p:289000,s:"wallet",d:"Ví mỏng gắn lưng điện thoại bằng nam châm. Gọn nhẹ, đủ chỗ cho vài thẻ cần thiết.",c:["#2c4a2a","#9a5a2c","#1c1c1c","#2f4a78","#a8514a","#c3c7cb","#f2c3c3"]},
{id:2,n:"Ví đựng thẻ da",p:299000,s:"card",d:"Ví đựng thẻ phẳng, nhiều ngăn, da vân nổi dùng càng lâu càng đẹp.",c:["#8a2a22","#a0522d","#e8c9d2","#e8dcb5","#e8943a","#7a8f72","#9fbce8","#1c1c1c"]},
{id:3,n:"Ví MagSafe gập",p:549000,s:"wallet",d:"Ví gập có nam châm, thêm ngăn lộ thẻ để quẹt nhanh.",c:["#2f4a78","#1c1c1c","#9a5a2c","#8a8a8a","#e8943a","#f2c3c3","#a39bdc"]},
{id:4,n:"Ví thẻ có khóa kéo",p:469000,s:"zip",d:"Ví nhỏ có khóa kéo đựng thẻ, tiền xu và chìa khóa nhỏ.",c:["#7e7660","#1c1c1c","#f2c3c3","#a39bdc","#e052a8","#4a3438","#6e4122","#8a2a22"]},
{id:5,n:"Móc khóa da thuần chay",p:165000,s:"key",d:"Móc khóa da PU mềm, khắc tên hoặc chữ cái ở mặt trước.",c:["#b8652e","#1c1c1c","#2f4a78","#8a2a22","#2c4a2a"]},
{id:6,n:"Thẻ hành lý",p:229000,s:"tag",d:"Thẻ hành lý vân Saffiano, dễ nhận ra vali của bạn trên băng chuyền.",c:["#22346b","#1c1c1c","#8a2a22","#b8652e"]},
{id:7,n:"Dây đeo thẻ hai tông",p:295000,s:"lan",d:"Dây đeo thẻ nhân viên phối hai màu, phù hợp quà tặng doanh nghiệp.",c:["#8a2a22","#22346b","#2c4a2a","#1c1c1c"]},
{id:8,n:"Bao hộ chiếu",p:355000,s:"pass",d:"Bao hộ chiếu có ngăn thẻ và vé, khắc tên chủ nhân bên ngoài.",c:["#9a5a2c","#1c1c1c","#2f4a78","#8a2a22","#2c4a2a"]}];*/
var fmt=function(n){return n.toLocaleString("vi-VN")+" ₫"};
var $=function(i){return document.getElementById(i)};
var cart=[],cur=null,sel={},qty=1;
function shade(h){return "linear-gradient(135deg,"+h+","+h+"cc)"}
function item(p,col,txt){return '<div class="item s-'+p.s+'" style="background:'+shade(col)+'">'+(txt||"")+'</div>'}
var g=$("grid");
P.forEach(function(p){
  var b=document.createElement("button");b.className="card";
  b.innerHTML='<div class="img">'+item(p,p.c[0])+'</div><h3>'+p.n+'</h3><div class="price">'+fmt(p.p)+'</div><div class="sw">'+p.c.slice(0,6).map(function(c){return '<span class="dot" style="background:'+c+'"></span>'}).join("")+'</div>';
  b.onclick=function(){openP(p)};g.appendChild(b);
});
function drawP(){
  var t=$("pen").value.slice(0,sel.m==="stamp"?6:14);
  $("pitem").className="item s-"+cur.s;$("pitem").style.background=shade(sel.c);
  $("pitem").style.color="rgba(0,0,0,.5)";$("pitem").textContent=t;
}
function openP(p){
  cur=p;qty=1;sel={c:p.c[0],m:"laser"};$("qn").textContent=1;$("pen").value="";
  $("pname").textContent=p.n;$("pprice").textContent=fmt(p.p);$("pdesc").textContent=p.d;
  $("psw").innerHTML="";
  p.c.forEach(function(c,i){var b=document.createElement("button");b.style.background=c;b.setAttribute("aria-pressed",i===0);b.setAttribute("aria-label","Màu "+(i+1));
    b.onclick=function(){sel.c=c;[].forEach.call($("psw").children,function(x){x.setAttribute("aria-pressed",x===b)});drawP()};$("psw").appendChild(b)});
  $("pcol").textContent="chọn bên dưới";
  [].forEach.call($("pfonts").children,function(x){x.setAttribute("aria-pressed",x.dataset.m==="laser")});
  $("pov").classList.add("on");drawP();
}
$("pen").oninput=drawP;
[].forEach.call($("pfonts").children,function(b){b.onclick=function(){sel.m=b.dataset.m;[].forEach.call($("pfonts").children,function(x){x.setAttribute("aria-pressed",x===b)});$("pen").maxLength=sel.m==="stamp"?6:14;$("pen").value=$("pen").value.slice(0,$("pen").maxLength);drawP()}});
$("qm").onclick=function(){qty=Math.max(1,qty-1);$("qn").textContent=qty};
$("qp").onclick=function(){qty++;$("qn").textContent=qty};
$("px").onclick=function(){$("pov").classList.remove("on")};
$("add").onclick=function(){
  cart.push({p:cur,c:sel.c,m:sel.m,t:$("pen").value.trim(),q:qty});
  $("pov").classList.remove("on");render();toast("Đã thêm vào giỏ hàng");
};
// Giỏ hàng được lưu lại: sản phẩm thường trong localStorage, thiết kế riêng trong IndexedDB (trang /design/ ghi vào)
function cartDB(mode,fn){return new Promise(function(ok,fail){var r=indexedDB.open('beyond',1);r.onupgradeneeded=function(){r.result.createObjectStore('cart',{keyPath:'id'})};r.onerror=function(){fail(r.error)};r.onsuccess=function(){var db=r.result,tx=db.transaction('cart',mode),q=fn(tx.objectStore('cart'));tx.oncomplete=function(){db.close();ok(q.result)};tx.onerror=tx.onabort=function(){db.close();fail(tx.error)}}})}
function saveCart(){try{localStorage.setItem('beyondCart',JSON.stringify(cart.filter(function(l){return !l.design})))}catch(e){}}
function dropDesign(l){return cartDB('readwrite',function(s){return s.delete(l.design.id)}).catch(function(){})}
function loadCart(){try{cart=JSON.parse(localStorage.getItem('beyondCart'))||[]}catch(e){cart=[]}
  cartDB('readonly',function(s){return s.getAll()}).then(function(a){a.forEach(function(d){cart.push({p:{n:d.name+' (tự thiết kế)'+(d.caseModel?' + ốp '+d.caseModel:''),p:(+d.price||0)+(+d.casePrice||0)},c:d.hex,cn:d.color,t:'',q:d.qty,design:d})})}).catch(function(){}).then(function(){render();if(location.hash==='#thanh-toan')route(true);if(location.hash==='#gio-hang')$("cov").classList.add("on")})}
function discountOf(){var s=0;cart.forEach(function(l){if(!l.design)s+=l.p.p*l.q});return cp?Math.round(s*0.05):0}
var doneCodes=[];
function sendDesigns(c,note){var codes=[];return cart.filter(function(l){return l.design}).reduce(function(chain,l){return chain.then(function(){var d=l.design,fd=new FormData();
  fd.append('product',d.product);fd.append('color',d.color);fd.append('qty',l.q);fd.append('name',c.name);fd.append('phone',c.phone);fd.append('email',c.email);fd.append('address',c.address);var cb=d.caseModel?' | Combo ốp: '+d.caseModel+' · '+d.caseColor+' (+'+fmt(d.casePrice)+' × '+l.q+')':'';fd.append('note',note+cb);if(d.caseModel){fd.append('caseModel',d.caseModel);fd.append('caseColor',d.caseColor);fd.append('casePrice',d.casePrice)}
  fd.append('pdf',d.pdf,'design.pdf');fd.append('preview',d.preview,'preview.jpg');
  return fetch('/api/designs',{method:'POST',body:fd,credentials:'same-origin'}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||'Chưa gửi được thiết kế');codes.push(j.id);doneCodes.push(j.id);cart.splice(cart.indexOf(l),1);render();return dropDesign(l)})})})},Promise.resolve()).then(function(){return codes})}
function codeText(a){return '<p>Mã đơn thiết kế riêng: <b>'+a.map(esc).join(', ')+'</b></p>'}
function showDesignDone(a){var el=$('ck');el.className='';el.innerHTML='<div style="max-width:640px"><h2 style="font-size:36px;color:var(--ink);margin-bottom:12px">Cảm ơn bạn!</h2>'+codeText(a)+'<p class="lab">Shop đã nhận thiết kế và sẽ liên hệ xác nhận sớm.</p></div>'}
function designInfo(d){var s='Thiết kế riêng';if(d.color)s+=' · Màu: '+esc(d.color);if(d.texts&&d.texts.length)s+='<br>Khắc: '+d.texts.map(esc).join(' / ');if(d.caseModel)s+='<br>Combo ốp: '+esc(d.caseModel)+' · '+esc(d.caseColor);return s}
function render(){
  var n=0,s=0;$("lines").innerHTML="";
  cart.forEach(function(l,i){n+=l.q;s+=l.p.p*l.q;
    var d=document.createElement("div");d.className="ln";
    d.innerHTML=(l.design?'<img class="th" alt="Ảnh thiết kế" style="width:96px;height:96px;object-fit:contain;background:#fff;border-radius:6px" src="'+(l.img||(l.img=URL.createObjectURL(l.design.preview)))+'">':'<span class="th" style="background:'+shade(l.c)+'"></span>')+'<div><b>'+l.p.n+'</b><br>'+(l.design?designInfo(l.design):l.t?'Khắc: '+l.t.replace(/</g,"&lt;")+' ('+(l.m==="stamp"?"dập nhũ":"laser")+')':'Không khắc')+'<br>'+l.q+' × '+fmt(l.p.p)+'</div><button aria-label="Xóa">Xóa</button>';
    d.lastChild.onclick=function(){if(l.design)dropDesign(l);cart.splice(i,1);render()};$("lines").appendChild(d)});
  if(!cart.length)$("lines").innerHTML='<p class="lab">Giỏ hàng đang trống. Chọn một sản phẩm để bắt đầu.</p>';
  $("cnt").textContent=n;$("sum").textContent=fmt(s);saveCart();
}
$("openCart").onclick=function(){$("cov").classList.add("on")};
$("cx").onclick=function(){$("cov").classList.remove("on")};
$("co").onclick=function(){if(!cart.length){toast("Hãy thêm sản phẩm trước");return}$("cov").classList.remove("on");location.hash="thanh-toan"};
["pov","cov"].forEach(function(id){$(id).addEventListener("click",function(e){if(e.target===this)this.classList.remove("on")})});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){$("pov").classList.remove("on");$("cov").classList.remove("on")}});
var SL=[
 ["#2b1a14 url(/images/hero1.jpg) center/cover no-repeat","Làm ra để <i>tôn vinh</i> bạn."],
 ["#2b1a14 url(/images/hero2.jpg) center/cover no-repeat","Mỗi màu, một dấu ấn."],
 ["#2b1a14 url(/images/hero3.jpg) center/cover no-repeat","Khắc tên miễn phí."],
 ["#2b1a14 url(/images/hero4.jpg) center/cover no-repeat","Quà tặng doanh nghiệp."]
];var H=$("top"),cs=0,pl=true,tm;H.innerHTML=SL.map(function(s,i){return '<div class="slide'+(i?'':' on')+'" style="background:'+s[0]+'">'+'<div class="tx">'+s[1]+'</div></div>'}).join("")+'<div class="ctl"><button id="pz" aria-label="Tạm dừng">❚❚</button>'+SL.map(function(_,i){return '<button class="dt'+(i?'':' on')+'" aria-label="Slide '+(i+1)+'"></button>'}).join("")+'</div>';function go(i){cs=(i+SL.length)%SL.length;[].forEach.call(H.querySelectorAll(".slide"),function(e,k){e.classList.toggle("on",k===cs)});[].forEach.call(H.querySelectorAll(".dt"),function(e,k){e.classList.toggle("on",k===cs)})}[].forEach.call(H.querySelectorAll(".dt"),function(e,k){e.onclick=function(){go(k)}});function run(){clearInterval(tm);if(pl)tm=setInterval(function(){go(cs+1)},5000)}$("pz").onclick=function(){pl=!pl;this.textContent=pl?"❚❚":"▶";run()};run();$("mq").innerHTML=new Array(10).fill(["Quà tặng doanh nghiệp","Sản xuất tại Việt Nam","Khắc tên miễn phí","Khắc laser tinh sảo"].map(function(t){return '<span style="margin:0 16px">'+t+'</span>'}).join("·")).join("·");var CIs=[P[0],null,P[4],P[5]];[].forEach.call(document.querySelectorAll(".ci"),function(e,i){var p=CIs[i];e.innerHTML=p?item(p,p.c[0]):'<div class="item" style="width:60%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#8a5a3a,#4a2a1a)"></div>'});var tt;function toast(m){var t=$("toast");t.textContent=m;t.classList.add("on");clearTimeout(tt);tt=setTimeout(function(){t.classList.remove("on")},2400)}
$("demoIn").oninput=function(){var v=this.value||"beyond";var o=$("demoOut");o.textContent=v;};
[].forEach.call($("demoFonts").children,function(b){b.onclick=function(){
  [].forEach.call($("demoFonts").children,function(x){x.setAttribute("aria-pressed",x===b)});
  var o=$("demoOut");o.style.fontFamily=b.dataset.f;o.style.fontStyle=b.dataset.s;o.style.textTransform=b.dataset.u?"uppercase":"none";}});
var CATS={wallets:'Ví & thẻ',keychains:'Móc khóa',travel:'Du lịch',frames:'Khung ảnh',mirrors:'Gương'};
var PR=[],ready=false,dbs='wait',filt={cat:'',min:0,max:1e9,sort:'new'};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function norm(id,d){var cl=d.colors&&d.colors.length?d.colors:[{name:'Mặc định',hex:'#9a5a2c'}];return{id:id,n:d.name||'Chưa đặt tên',p:+d.price||0,s:d.shape||'card',cat:d.category||'',d:d.description||'',sp:d.specs||'',pers:d.personalisation!==false,ph:d.images||[],cols:cl,feat:!!d.featured,ord:+d.order||0}}
function img(i){return'<img src="/uploads/'+esc(i)+'" alt="">'}
function pic(p,k,t){var c=p.cols[k||0],im=c.images&&c.images.length?c.images:p.ph;return im.length?img(im[0]):item({s:p.s},esc(c.hex),t)}
function emptyMsg(){return dbs==='ok'?'Chưa có sản phẩm nào.':dbs==='none'?'Không tải được dữ liệu sản phẩm. Hãy đăng nhập để xem cửa hàng.':'Đang tải sản phẩm…'}
function card(p){var a=document.createElement('a');a.className='card';a.href='#sp-'+p.id;a.innerHTML='<div class="img">'+pic(p)+'</div><h3>'+esc(p.n)+'</h3><div class="price">'+fmt(p.p)+'</div><div class="sw">'+p.cols.slice(0,8).map(function(c){return'<span class="dot" style="background:'+esc(c.hex)+'"></span>'}).join('')+(p.cols.length>8?'<span class="lab">+'+(p.cols.length-8)+'</span>':'')+'</div>';return a}
function fill(el,L){el.innerHTML='';if(!L.length){el.innerHTML='<p class="lab">'+emptyMsg()+'</p>';return}L.forEach(function(p){el.appendChild(card(p))})}
function renderHome(){var f=PR.filter(function(p){return p.feat});if(!f.length)f=PR.slice(0,8);fill($('grid'),f);[].forEach.call(document.querySelectorAll('.ci'),function(e,i){var k=['wallets','keychains','travel','frames'][i],p=PR.find(function(x){return x.cat===k});if(p)e.innerHTML=pic(p)})}
function renderList(){var L=PR.filter(function(p){return(!filt.cat||p.cat===filt.cat)&&p.p>=filt.min&&p.p<=filt.max});L.sort(filt.sort==='lo'?function(a,b){return a.p-b.p}:filt.sort==='hi'?function(a,b){return b.p-a.p}:function(a,b){return a.ord-b.ord});$('lt').textContent=CATS[filt.cat]||'Sản phẩm';$('lc').textContent=L.length+' sản phẩm';$('lcat').innerHTML='<a href="#san-pham" class="'+(filt.cat?'':'on')+'">Tất cả</a>'+Object.keys(CATS).map(function(k){return'<a href="#danh-muc-'+k+'" class="'+(filt.cat===k?'on':'')+'">'+CATS[k]+'</a>'}).join('');fill($('lg'),L)}
$('pmin').oninput=function(){filt.min=+this.value||0;renderList()};$('pmax').oninput=function(){filt.max=+this.value||1e9;renderList()};$('ps').onchange=function(){filt.sort=this.value;renderList()};
function renderProd(id){var p=PR.find(function(x){return x.id===id}),el=$('pd');$('ym').innerHTML='';$('ymt').hidden=true;if(!p){el.innerHTML='<p class="lab">'+(ready?'Không tìm thấy sản phẩm.':emptyMsg())+'</p>';return}
document.title=p.n+' – BEYOND';var S={k:0,g:0,q:1,m:'laser',on:false,t:''};
el.innerHTML='<div class="mi"><button class="ar" id="ap" style="left:8px" aria-label="Ảnh trước">‹</button><div class="mc" id="mc"></div><button class="ar" id="an" style="right:8px" aria-label="Ảnh sau">›</button></div><div class="th2" id="th"></div><div class="pi"><h1>'+esc(p.n)+'</h1><div class="price" style="font-size:17px;margin:6px 0 18px">'+fmt(p.p)+'</div><div class="lab">Màu: <span id="cn"></span></div><div class="sws" id="sw" style="margin:10px 0 24px"></div>'+(p.pers?'<div class="lab">Thêm khắc tên (miễn phí)</div><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="pk"> Có</label><div id="pb" hidden><input type="text" id="ptx" maxlength="14" placeholder="Nội dung khắc" aria-label="Nội dung khắc"><div class="fonts"><button class="opt" id="ml" aria-pressed="true">Khắc laser (14 ký tự)</button><button class="opt" id="ms" aria-pressed="false">Dập nhũ (6 ký tự)</button></div></div>':'')+'<div class="row" style="margin:24px 0"><div class="qty"><button id="pqm" aria-label="Giảm">−</button><span id="pqn">1</span><button id="pqp" aria-label="Tăng">+</button></div><button class="btn" id="pad" style="flex:1;text-align:center;padding:18px 20px">Thêm vào giỏ</button></div><details class="acc" open><summary>Mô tả</summary><div>'+esc(p.d)+'</div></details><details class="acc"><summary>Thông số</summary><div>'+esc(p.sp||'Đang cập nhật.')+'</div></details></div>';
function G(){var A=[];p.cols.forEach(function(c,k){if(c.images&&c.images.length)c.images.forEach(function(i){A.push({k:k,h:img(i)})});else A.push({k:k,h:item({s:p.s},esc(c.hex),S.on?esc(S.t):'')})});p.ph.forEach(function(i){A.push({k:-1,h:img(i)})});return A}
function draw(){var A=G();if(S.g>=A.length)S.g=0;$('mc').innerHTML=A[S.g].h;$('th').innerHTML='';A.forEach(function(a,i){var b=document.createElement('button');b.className=i===S.g?'on':'';b.setAttribute('aria-label','Ảnh '+(i+1));b.innerHTML=a.h;b.onclick=function(){S.g=i;if(a.k>=0)S.k=a.k;draw()};$('th').appendChild(b)});[].forEach.call($('sw').children,function(b,i){b.setAttribute('aria-pressed',i===S.k)});$('cn').textContent=p.cols[S.k].name||''}
function step(d){var A=G();S.g=(S.g+d+A.length)%A.length;if(A[S.g].k>=0)S.k=A[S.g].k;draw()}
p.cols.forEach(function(c,k){var b=document.createElement('button');b.style.background=c.hex;b.setAttribute('aria-label',c.name||'Màu '+(k+1));b.onclick=function(){S.k=k;var A=G();for(var i=0;i<A.length;i++)if(A[i].k===k){S.g=i;break}draw()};$('sw').appendChild(b)});
$('ap').onclick=function(){step(-1)};$('an').onclick=function(){step(1)};
if(p.pers){$('pk').onchange=function(){S.on=this.checked;$('pb').hidden=!this.checked;draw()};$('ptx').oninput=function(){S.t=this.value;draw()};$('ml').onclick=$('ms').onclick=function(){S.m=this.id==='ms'?'stamp':'laser';$('ml').setAttribute('aria-pressed',S.m==='laser');$('ms').setAttribute('aria-pressed',S.m==='stamp');var x=$('ptx');x.maxLength=S.m==='stamp'?6:14;x.value=x.value.slice(0,x.maxLength);S.t=x.value;draw()}}
$('pqm').onclick=function(){S.q=Math.max(1,S.q-1);$('pqn').textContent=S.q};$('pqp').onclick=function(){S.q++;$('pqn').textContent=S.q};
$('pad').onclick=function(){cart.push({p:p,c:p.cols[S.k].hex,cn:p.cols[S.k].name||'',m:S.m,t:S.on?S.t.trim():'',q:S.q});render();toast('Đã thêm vào giỏ hàng')};
draw();
var O=PR.filter(function(x){return x.id!==p.id}).sort(function(a,b){return(b.cat===p.cat)-(a.cat===p.cat)||a.ord-b.ord}).slice(0,4);if(O.length){$('ymt').hidden=false;fill($('ym'),O)}}
function show(v){['home','list','prod','about','checkout'].forEach(function(k){$('v-'+k).hidden=k!==v})}
function route(keep){var h=(location.hash||'#trang-chu').slice(1),top=true;if(h.indexOf('sp-')===0){show('prod');renderProd(h.slice(3))}else if(h==='san-pham'||h.indexOf('danh-muc-')===0){filt.cat=h==='san-pham'?'':h.slice(9);show('list');renderList()}else if(h==='gioi-thieu'){show('about')}else if(h==='thanh-toan'){show('checkout');renderCheckout(keep)}else{show('home');var el=$(h);if(el&&h!=='trang-chu'){top=false;if(!keep)el.scrollIntoView()}}if(top&&!keep)window.scrollTo(0,0);if(h.indexOf('sp-')!==0)document.title='BEYOND – Quà tặng da khắc tên'}
window.addEventListener('hashchange',function(){route()});
var lastOrder=null,cp=false;
function csub(){var s=0;cart.forEach(function(l){s+=l.p.p*l.q});return s}
function orderText(o){return 'ĐƠN HÀNG '+o.id+'\nKhách: '+o.customer.name+' - '+o.customer.phone+'\nĐịa chỉ: '+o.customer.address+'\n'+o.items.map(function(i){return '- '+i.name+' ('+i.color+') x'+i.qty+(i.engrave?' | Khắc: '+i.engrave:'')}).join('\n')+'\nTổng: '+fmt(o.total)+' | Thanh toán: '+(o.payment==='bank'?'Chuyển khoản':'Khi nhận hàng')+(o.note?'\nGhi chú: '+o.note:'')}
function saveOrder(o){if(!window.store||!store.use)return Promise.reject();return store.use('db').then(function(db){if(!db)throw 0;return db.collection('orders').doc(o.id).set(o)})}
function updSum(){var sub=csub(),ds=discountOf();$('cl').innerHTML=cart.map(function(l){return '<div class="r"><span>'+esc(l.p.n)+' × '+l.q+(l.cn?' <small>('+esc(l.cn)+')</small>':'')+(l.t?'<br><small>Khắc: '+esc(l.t)+'</small>':'')+'</span><span>'+fmt(l.p.p*l.q)+'</span></div>'}).join('');$('ct').innerHTML='<div class="r"><span>Tạm tính</span><span>'+fmt(sub)+'</span></div>'+(ds?'<div class="r"><span>Giảm giá (BEYOND5)</span><span>−'+fmt(ds)+'</span></div>':'')+'<div class="r"><span>Vận chuyển</span><span>Miễn phí</span></div><div class="r tt"><b>Tổng</b><b>'+fmt(sub-ds)+'</b></div>'}
function showDone(o,saved){var el=$('ck');el.className='';el.innerHTML='<div style="max-width:640px"><h2 style="font-size:36px;color:var(--ink);margin-bottom:12px">Cảm ơn bạn!</h2><p>Mã đơn hàng của bạn: <b>'+esc(o.id)+'</b>. Tổng thanh toán: <b>'+fmt(o.total)+'</b>.</p>'+(saved?'<p class="lab">Shop đã nhận đơn và sẽ liên hệ xác nhận sớm.</p>':'<p class="lab">Chưa gửi được đơn tự động. Hãy sao chép nội dung dưới đây và gửi cho shop qua Zalo hoặc Facebook để được xử lý.</p><textarea id="otx" rows="9" readonly style="width:100%;padding:14px;background:var(--bg);color:var(--ink);border:1px solid var(--mut);border-radius:8px;font:inherit">'+esc(orderText(o))+'</textarea><button class="btn sm" id="ocp" style="margin-top:12px">Sao chép nội dung</button>')+'<p style="margin-top:24px"><a class="btn o" href="#san-pham">Tiếp tục mua sắm</a></p></div>';var b=$('ocp');if(b)b.onclick=function(){var t=$('otx');t.select();try{document.execCommand('copy');toast('Đã sao chép')}catch(e){toast('Hãy bấm giữ để sao chép')}}}
function renderCheckout(keep){var el=$('ck');if(!cart.length){if(!lastOrder&&doneCodes.length){showDesignDone(doneCodes);return}if(lastOrder){showDone(lastOrder,lastOrder.saved);return}el.className='';el.innerHTML='<p class="lab">Giỏ hàng đang trống. <a href="#san-pham" style="text-decoration:underline">Xem sản phẩm</a></p>';return}
if(keep&&$('cn1')){updSum();return}
el.className='ckg';el.innerHTML='<div class="cf"><p class="lab" id="cnote"></p><label>Họ và tên *<input type="text" id="cn1" autocomplete="name"></label><div class="two"><label>Số điện thoại *<input type="text" id="cn2" autocomplete="tel"></label><label>Email<input type="text" id="cn3" autocomplete="email"></label></div><div id="adr"></div><label>Số nhà, tên đường *<input type="text" id="cn4" autocomplete="street-address"></label><label>Ghi chú<textarea id="cn5" rows="3"></textarea></label><div class="lab" style="margin-bottom:8px">Hình thức thanh toán</div><label style="color:var(--ink)"><input type="radio" name="pay" value="cod" checked>Thanh toán khi nhận hàng</label><label style="color:var(--ink)"><input type="radio" name="pay" value="bank">Chuyển khoản ngân hàng (shop sẽ gửi thông tin tài khoản)</label></div><aside class="cs"><h2 style="font-size:28px;margin-bottom:14px">Đơn hàng</h2><div id="cl"></div><div class="row" style="margin:14px 0"><input type="text" id="cpi" placeholder="Mã giảm giá" aria-label="Mã giảm giá" style="flex:1;padding:12px;border:1px solid var(--mut);background:var(--bg);color:var(--ink);border-radius:8px;font:inherit"><button class="btn o sm" id="cpb">Áp dụng</button></div><div id="ct"></div><button class="btn" id="cok" style="width:100%;text-align:center;margin-top:18px">Đặt hàng</button><p class="lab" id="cer"></p></aside>';
updSum();drawAddr();prefill();
$('cpb').onclick=function(){var v=$('cpi').value.trim().toUpperCase();if(v==='BEYOND5'){cp=true;toast('Đã áp dụng mã giảm 5%')}else{cp=false;toast('Mã không hợp lệ')}updSum()};
$('cok').onclick=function(){var n=$('cn1').value.trim(),ph=$('cn2').value.trim(),st=$('cn4').value.trim(),ar=addrVals();if(!n||!ph||!st||!ar.p||!ar.d||!ar.w){$('cer').textContent='Vui lòng nhập họ tên, số điện thoại và địa chỉ đầy đủ (tỉnh, quận, phường và số nhà).';return}var ad=[st,ar.w,ar.d,ar.p].join(', ');var btn=this,label=btn.textContent;btn.disabled=true;btn.textContent='Đang gửi…';lastOrder=null;doneCodes=[];var pay=document.querySelector('input[name=pay]:checked').value;sendDesigns({name:n,phone:ph,email:$('cn3').value.trim(),address:ad},($('cn5').value.trim()+' | Thanh toán: '+(pay==='bank'?'chuyển khoản':'khi nhận hàng'))).then(function(codes){if(!cart.length){cp=false;showDesignDone(codes);return}var sub=csub(),ds=discountOf();var o={id:'DH'+Date.now().toString(36).toUpperCase(),createdAt:new Date().toISOString(),status:'new',customer:{name:n,phone:ph,email:$('cn3').value.trim(),address:ad,street:st,ward:ar.w,district:ar.d,province:ar.p},note:$('cn5').value.trim(),payment:document.querySelector('input[name=pay]:checked').value,items:cart.map(function(l){return{name:l.p.n,price:l.p.p,qty:l.q,color:l.cn||l.c,engrave:l.t,mode:l.m}}),subtotal:sub,discount:ds,total:sub-ds};return saveOrder(o).then(function(){o.saved=true},function(){o.saved=false}).then(function(){lastOrder=o;cart=[];cp=false;render();showDone(o,o.saved);if(codes.length)$('ck').insertAdjacentHTML('beforeend',codeText(codes))})}).catch(function(e){btn.disabled=false;btn.textContent=label;$('cer').textContent=e.message;updSum()})}}
function prefill(){fetch('/api/auth/me',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(d){var u=d.user,n=$('cnote');if(!n)return;if(!u){n.innerHTML='Bạn đang đặt hàng với tư cách khách. <a href="/account/?next=%2F%23thanh-toan" style="text-decoration:underline">Đăng nhập</a> để theo dõi đơn hàng.';return}n.textContent='Đã đăng nhập: '+u.email+'. Đơn hàng sẽ hiện trong Tài khoản của bạn.';if(!$('cn1').value)$('cn1').value=u.name||'';if(!$('cn2').value)$('cn2').value=u.phone||'';if(!$('cn3').value)$('cn3').value=u.email||''}).catch(function(){})}
var ADDR=[];
function opts(a,ph){return '<option value="">'+ph+'</option>'+a.map(function(x){return '<option>'+esc(x)+'</option>'}).join('')}
function addrVals(){function v(i){return(($(i)||{}).value||'').trim()}return{p:v('ap1'),d:v('ap2'),w:v('ap3')}}
function drawAddr(){var el=$('adr');if(!el)return;if(!ADDR.length){el.innerHTML='<div class="three"><label>Tỉnh / Thành phố *<input type="text" id="ap1"></label><label>Quận / Huyện *<input type="text" id="ap2"></label><label>Phường / Xã *<input type="text" id="ap3"></label></div>';return}el.innerHTML='<div class="three"><label>Tỉnh / Thành phố *<select id="ap1">'+opts(ADDR.map(function(p){return p.name}),'Chọn tỉnh / thành')+'</select></label><label>Quận / Huyện *<select id="ap2">'+opts([],'Chọn quận / huyện')+'</select></label><label>Phường / Xã *<select id="ap3">'+opts([],'Chọn phường / xã')+'</select></label></div>';function cur(){return ADDR.find(function(p){return p.name===$('ap1').value})}$('ap1').onchange=function(){var p=cur();$('ap2').innerHTML=opts(p?p.districts.map(function(d){return d.name}):[],'Chọn quận / huyện');$('ap3').innerHTML=opts([],'Chọn phường / xã')};$('ap2').onchange=function(){var p=cur(),d=p&&p.districts.find(function(x){return x.name===$('ap2').value});$('ap3').innerHTML=opts(d?d.wards:[],'Chọn phường / xã')}}
(function(){if(!window.store||!store.use)return;store.use('db').then(function(db){if(!db)return;db.collection('addresses').onSnapshot(function(s){ADDR=s.docs.map(function(d){var x=d.data()||{};return{name:x.name||d.id,districts:x.districts||[]}}).sort(function(a,b){return a.name.localeCompare(b.name,'vi')});drawAddr()},function(){})},function(){})})();
function onData(s){PR=s.docs.map(function(d){return norm(d.id,d.data()||{})}).sort(function(a,b){return a.ord-b.ord});ready=true;dbs='ok';renderHome();route(true)}
function fail(){if(!ready){dbs='none';renderHome();route(true)}}
(function(){var t=setTimeout(fail,10000);try{if(!window.store||!store.use){clearTimeout(t);fail();return}store.use('db').then(function(db){if(!db){clearTimeout(t);fail();return}db.collection('products').onSnapshot(function(s){clearTimeout(t);onData(s)},function(){clearTimeout(t);fail()})},function(){clearTimeout(t);fail()})}catch(e){clearTimeout(t);fail()}})();
render();renderHome();route(true);loadCart();


(function(){
  function init(){
    var g=document.getElementById('grid');
    if(!g||g.parentNode.classList.contains('cwrap'))return;
    var w=document.createElement('div');w.className='cwrap';
    g.parentNode.insertBefore(w,g);w.appendChild(g);
    ['prev','next'].forEach(function(d){
      var b=document.createElement('button');
      b.type='button';b.className='cnav '+d;
      b.setAttribute('aria-label',d==='prev'?'Trước':'Sau');
      b.textContent=d==='prev'?'‹':'›';
      b.onclick=function(){g.scrollBy({left:(d==='prev'?-1:1)*g.clientWidth*0.8,behavior:'smooth'})};
      w.appendChild(b);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

