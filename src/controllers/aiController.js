const axios = require('axios');
const PreInterview = require('../models/PreInterview');

// Generate interview questions using OpenAI GPT (requires OPENAI_API_KEY in env)
exports.generateQuestions = async (req, res, next) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(401).json({ message: 'Not authorized' });

    // Accept optional override in body; otherwise use latest pre-interview setup
    const { desiredRole, industry, educationLevel, experienceLevel, count } = req.body || {};

    let role = desiredRole;
    let industryVal = industry;
    let educationVal = educationLevel;
    let exp = experienceLevel;

    if (!role || !exp) {
      // fetch latest setup for the user
      const latest = await PreInterview.findOne({ userId }).sort({ createdAt: -1 }).lean();
      if (latest) {
        role = role || latest.desiredRole;
        industryVal = industryVal || latest.industry;
        educationVal = educationVal || latest.educationLevel;
        exp = exp || latest.experienceLevel;
      }
    }

    if (!role || !exp) {
      return res.status(400).json({ message: 'Insufficient context: desiredRole and experienceLevel are required (either in body or from latest setup)' });
    }

    const qty = Number(count) || 6;

    const prompt = `Generate ${qty} interview questions for a ${exp} level ${role}${industryVal ? ' in ' + industryVal : ''}${educationVal ? ' with education level ' + educationVal : ''}. Return the result as a JSON array of objects with fields: question (string) and difficulty (easy|medium|hard).`;

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(500).json({ message: 'OpenAI API key not configured (OPENAI_API_KEY)' });

    const resp = await axios.post('https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are an expert interview question generator.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 800
      },
      { headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' } }
    );

    const content = resp.data?.choices?.[0]?.message?.content;
    if (!content) return res.status(500).json({ message: 'No response from OpenAI' });

    // Try to parse JSON from the model output
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (err) {
      // Attempt to extract JSON substring
      const jsonMatch = content.match(/\[\s*\{[\s\S]*\}\s*\]/m);
      if (jsonMatch) {
        try { parsed = JSON.parse(jsonMatch[0]); } catch (e) { parsed = null; }
      }
    }

    if (!parsed) {
      // fallback: return raw text
      return res.json({ raw: content });
    }

    return res.json({ questions: parsed });
  } catch (err) {
    next(err);
  }
};
