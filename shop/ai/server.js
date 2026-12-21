// Làm nét ảnh thành tranh nét bằng Gemini, có giới hạn lượt để không phát sinh chi phí ngoài ý muốn.
// Gắn vào server Express (đặt TRƯỚC app.use(express.json()) vì ảnh khá lớn):
//   app.use('/api/ai', require('./ai/server')());
// Cần biến môi trường GEMINI_API_KEY. Không có khoá thì tính năng tự tắt, trang vẫn chạy bình thường.
const fs = require('fs');
const defaults = require('./config');

module.exports = function createAI(opts) {
  const cfg = Object.assign({}, defaults, (opts && opts.config) || {});
  const fetchFn = (opts && opts.fetch) || (typeof fetch === 'function' ? fetch : null);
  const PROMPT = 'Convert this photo into a clean black ink line drawing on a pure white background. ' +
    'Use simple, bold, continuous outlines and keep only the essential shapes of the main subject. ' +
    'Minimal detail: no shading, no gradients, no hatching, no textures, no text, no background elements. ' +
    'Center the subject. The result will be laser engraved, so avoid tiny details and very thin lines.';

  let db = {};
  try { db = JSON.parse(fs.readFileSync(cfg.usageFile, 'utf8')); } catch (e) { db = {}; }
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // theo giờ Việt Nam
  function roll() {
    const d = today(), m = d.slice(0, 7);
    if (db.day !== d) { db.day = d; db.dayTotal = 0; db.ip = {}; }
    if (db.month !== m) { db.month = m; db.monthTotal = 0; }
  }
  let writing = Promise.resolve();
  function save() {
    writing = writing.then(() => new Promise((res) => { const t = cfg.usageFile + '.tmp'; fs.writeFile(t, JSON.stringify(db), (e) => { if (e) return res(); fs.rename(t, cfg.usageFile, () => res()); }); }));
    return writing;
  }
  const ipOf = (req) => String((req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || 'x')).split(',')[0].trim();
  function quota(ip) {
    roll();
    const used = (db.ip && db.ip[ip]) || 0;
    const left = Math.max(0, Math.min(cfg.perIpPerDay - used, cfg.globalPerDay - db.dayTotal, cfg.globalPerMonth - db.monthTotal));
    return { enabled: !!process.env.GEMINI_API_KEY && !!fetchFn, left, perDay: cfg.perIpPerDay };
  }

  async function lineart(ip, body) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || !fetchFn) return { status: 503, json: { error: 'Tính năng AI chưa được bật' } };
    const q = quota(ip);
    if (q.left <= 0) return { status: 429, json: { error: 'Hôm nay đã hết lượt làm nét bằng AI. Bạn vẫn có thể dùng bản thường, hoặc thử lại vào ngày mai.' } };
    const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String((body && body.image) || ''));
    if (!m) return { status: 400, json: { error: 'Ảnh không hợp lệ' } };
    if (m[2].length * 0.75 > cfg.maxImageBytes) return { status: 413, json: { error: 'Ảnh quá lớn' } };
    // trừ lượt trước khi gọi để không bị gọi dồn cùng lúc; hoàn lại nếu lỗi
    db.ip[ip] = (db.ip[ip] || 0) + 1; db.dayTotal++; db.monthTotal++; await save();
    const refund = async () => { db.ip[ip] = Math.max(0, (db.ip[ip] || 1) - 1); db.dayTotal = Math.max(0, db.dayTotal - 1); db.monthTotal = Math.max(0, db.monthTotal - 1); await save(); };
    try {
      const r = await fetchFn('https://generativelanguage.googleapis.com/v1beta/models/' + cfg.model + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: m[1], data: m[2] } }] }], generationConfig: { responseModalities: ['IMAGE'] } })
      });
      const j = await r.json().catch(() => ({}));
      const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
      const img = parts.map((p) => p.inlineData || p.inline_data).filter(Boolean)[0];
      if (!r.ok || !img || !img.data) { await refund(); console.error('[ai] Gemini lỗi', r.status, JSON.stringify(j).slice(0, 300)); return { status: 502, json: { error: 'AI chưa tạo được hình, bạn thử lại hoặc dùng bản thường.' } }; }
      return { status: 200, json: { image: 'data:' + (img.mimeType || img.mime_type || 'image/png') + ';base64,' + img.data, left: quota(ip).left } };
    } catch (e) { await refund(); console.error('[ai] lỗi', e.message); return { status: 502, json: { error: 'Không kết nối được AI, bạn thử lại sau.' } }; }
  }

  const router = function (req, res, next) {
    const url = (req.url || '').split('?')[0], send = (r) => res.status(r.status).json(r.json);
    if (req.method === 'GET' && url === '/quota') return send({ status: 200, json: quota(ipOf(req)) });
    if (req.method === 'POST' && url === '/lineart') {
      let n = 0, chunks = [], dead = false;
      req.on('data', (d) => { n += d.length; if (n > cfg.maxImageBytes * 1.5) { dead = true; req.destroy(); } else chunks.push(d); });
      req.on('end', () => { if (dead) return; let b = {}; try { b = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch (e) {} lineart(ipOf(req), b).then(send); });
      return;
    }
    next();
  };
  router._core = { quota, lineart, db: () => db };
  return router;
};
