// Secure image-editing proxy using OpenAI's image edit API (gpt-image-1).
// Needs OPENAI_API_KEY in Vercel env vars. Images are processed in memory and never stored.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!process.env.OPENAI_API_KEY)
    return res.status(503).json({ error: 'Photo editing is not set up yet. Add OPENAI_API_KEY in Vercel.' });

  try {
    const { image, prompt, keep } = req.body || {};
    const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(image || '');
    if (!m) return res.status(400).json({ error: 'Upload a JPG, PNG or WEBP image.' });
    const bytes = Buffer.from(m[3], 'base64');
    if (bytes.length > 4 * 1024 * 1024) return res.status(413).json({ error: 'Image is too large (max 4 MB).' });
    if (typeof prompt !== 'string' || prompt.trim().length < 3 || prompt.length > 2000)
      return res.status(400).json({ error: 'Describe the edit (3 to 2000 characters).' });

    const rules = 'Preserve the person\'s identity, facial features, body shape and skin tone exactly. ' +
      'Make only the changes requested. Keep high image quality and natural realism.' +
      (keep ? ` These parts must stay unchanged: ${String(keep).slice(0, 300)}.` : '');

    const form = new FormData();
    form.append('model', process.env.IMAGE_MODEL || 'gpt-image-1');
    form.append('prompt', `${prompt.trim()}\n\n${rules}`);
    form.append('image', new Blob([bytes], { type: m[1] }), `photo.${m[2] === 'jpeg' ? 'jpg' : m[2]}`);
    form.append('size', 'auto');

    const r = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form
    });if (!r.ok) console.error('OpenAI error', r.status, await r.text());
    if (!r.ok) return res.status(502).json({ error: 'The edit could not be completed. Try a different instruction or photo.' });
    const data = await r.json();
    const b64 = data?.data?.[0]?.b64_json;
    if (!b64) return res.status(502).json({ error: 'No edited image returned. Please try again.' });
    return res.status(200).json({ image: `data:image/png;base64,${b64}` });
  } catch (e) {
    return res.status(500).json({ error: 'Photo editing failed. Please try again.' });
  }
};
