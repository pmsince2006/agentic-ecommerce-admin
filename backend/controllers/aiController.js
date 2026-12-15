const aiService = require('../services/aiService');

exports.getAiStatus = (req, res) => {
  res.json({
    configured: aiService.isGeminiConfigured(),
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  });
};

exports.chat = async (req, res, next) => {
  try {
    const { prompt, history = [], pendingAction = null, confirm = false } = req.body;
    if (!confirm && (!prompt || !String(prompt).trim())) {
      return res.status(400).json({ message: 'Prompt is required' });
    }

    const result = await aiService.processAiPrompt({
      prompt: String(prompt || '').trim(),
      history,
      user: req.user,
      pendingAction,
      confirm: Boolean(confirm),
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
};
