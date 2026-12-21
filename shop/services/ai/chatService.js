const system = require('./systemPrompt');
const generateReply = require('./gemini');

module.exports = async function chat(body) {
  let msgs = Array.isArray(body.messages) ? body.messages : [];
  msgs = msgs.slice(-12)
    .map(m => ({ role: m && m.role === 'assistant' ? 'assistant' : 'user', content: String((m && m.content) || '').slice(0, 2000) }))
    .filter(m => m.content.trim());
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return null;
  const ctx = String(body.context || '').slice(0, 1500);
  if (ctx) {
    const last = msgs[msgs.length - 1];
    last.content = 'Dữ liệu thiết kế hiện tại: ' + JSON.stringify(ctx) + '\nCâu hỏi: ' + last.content;
  }
  const reply = await generateReply(system, msgs);
  return reply || 'Mình chưa có gợi ý, bạn thử hỏi cụ thể hơn nhé.';
};
