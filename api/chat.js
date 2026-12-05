// Secure Groq proxy. The API key lives only in Vercel env vars.
const hits = new Map(); // simple per-instance rate limit (use Upstash/Vercel KV for production)

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'Server is not configured yet.' });

  const ip = (req.headers['x-forwarded-for'] || 'x').split(',')[0];
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 12) return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
  hits.set(ip, [...recent, now]);

  try {
    const { tool, prompt, options, history } = req.body || {};
    if (typeof tool !== 'string' || tool.length > 80) return res.status(400).json({ error: 'Invalid tool.' });
    if (typeof prompt !== 'string' || prompt.trim().length < 3 || prompt.length > 4000)
      return res.status(400).json({ error: 'Please enter between 3 and 4000 characters.' });

    const opts = Object.entries(options && typeof options === 'object' ? options : {})
      .slice(0, 6).map(([k, v]) => `${String(k).slice(0, 30)}: ${String(v).slice(0, 100)}`).join('\n');

    const system = `You are Joanna Creative Studio's expert creative assistant, acting as the "${tool}" tool. ` +
      `Produce original, polished, practical output ready to use. Follow the requested options. ` +
      `For image or design tools, write detailed prompts or concepts only; never claim to have generated an image. ` +
      `Use clean plain text with short headings and lists. No preamble.`;

    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        temperature: 0.8,
        max_tokens: 1800,
        messages: [{ role: 'system', content: system },
          { role: 'user', content: `${opts ? opts + '\n\n' : ''}Request:\n${prompt}${history ? '\n\nAvoid repeating: ' + String(history).slice(0, 300) : ''}` }]
      })
    });
    if (!r.ok) return res.status(502).json({ error: 'The AI service is busy. Please try again.' });
    const data = await r.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) return res.status(502).json({ error: 'No result returned. Try rephrasing.' });
    return res.status(200).json({ result: text });
  } catch (e) {
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};
