const router = require('express').Router();
const limit = require('../../shared/limit');
const chat = require('../services/ai/chatService');

router.post('/', limit(25, 10 * 60e3), async (req, res) => {
  if (!process.env.GEMINI_API_KEY?.trim()) {
    return res.status(503).json({ error: 'Trợ lý AI chưa được cấu hình trên máy chủ.' });
  }
  try {
    const reply = await chat(req.body || {});
    if (!reply) return res.status(400).json({ error: 'Tin nhắn không hợp lệ' });
    res.json({ reply });
  } catch (err) {
    console.error('Chat API:', err.message);
    res.status(502).json({ error: 'Không kết nối được trợ lý AI, thử lại sau nhé.' });
  }
});

module.exports = router;
