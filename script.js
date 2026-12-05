/* Joanna Creative Studio – vanilla JS. No API keys here; all AI calls go through /api/*. */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Tool catalogue (add tools by adding names here) ---------- */
const CATS = [
  { id: 'writing', name: 'Writing Studio', icon: 'fa-pen-nib', desc: 'Articles, emails, rewriting and more', tools: ['AI Article Writer', 'Blog Post Generator', 'Email Writer', 'Letter Writer', 'Grammar Checker', 'Text Rewriter', 'Text Summarizer', 'Paraphrasing Assistant', 'Story Generator', 'Professional Bio Generator'] },
  { id: 'social', name: 'Social Media Studio', icon: 'fa-hashtag', desc: 'Captions, hashtags and content plans', tools: ['Instagram Caption Generator', 'TikTok Caption Generator', 'Facebook Post Generator', 'YouTube Description Generator', 'Hashtag Generator', 'Content Ideas Generator', 'Social Media Content Planner', 'Motivational Quote Generator', 'Social Media Bio Generator'] },
  { id: 'branding', name: 'Branding Studio', icon: 'fa-gem', desc: 'Names, slogans and brand identity', tools: ['Business Name Generator', 'Brand Identity Ideas', 'Slogan Generator', 'Logo Concept Generator', 'Brand Description Writer', 'Business Card Text Generator', 'Brand Colour Suggestions'] },
  { id: 'marketing', name: 'Marketing Studio', icon: 'fa-bullhorn', desc: 'Ads, pitches and strategy', tools: ['Advertisement Copy Generator', 'Product Description Writer', 'Sales Pitch Generator', 'Promotional Message Generator', 'Marketing Strategy Assistant', 'Business Proposal Writer', 'Product Launch Ideas'] },
  { id: 'design', name: 'Creative Design', icon: 'fa-palette', desc: 'Image prompts, flyers and posters', tools: ['AI Image Prompt Generator', 'Flyer Content Generator', 'Poster Concept Generator', 'Invitation Card Wording Generator', 'Birthday Message and Design Ideas', 'Event Promotion Ideas', 'Thumbnail Concept Generator'] },
  { id: 'business', name: 'Business Assistant', icon: 'fa-briefcase', desc: 'Plans, replies and business content', tools: ['Business Idea Generator', 'Business Plan Assistant', 'Customer Service Reply Generator', 'Business Description Writer', 'Product Naming Assistant', 'Business Content Planner'] }
];
const TOOLS = CATS.flatMap(c => c.tools.map((name, i) => ({ id: `${c.id}-${i}`, name, cat: c }))); // every tool gets its own page
const FEATURED = ['writing-0', 'social-0', 'branding-0', 'marketing-0', 'design-0', 'business-0'];
const OPTS = [
  { k: 'Tone', v: ['Professional', 'Friendly', 'Persuasive', 'Playful', 'Elegant', 'Bold', 'Inspirational'] },
  { k: 'Length', v: ['Short', 'Medium', 'Long'] }
];
const PLANS = {
  free: { name: 'Free', price: 0, gen: 20, photo: 10, saved: 20, feats: ['20 AI generations per day', 'Selected tools', '10 photo edits per day', 'Save 20 results'] },
  pro: { name: 'Pro', price: 12, gen: 100, photo: 20, saved: 200, feats: ['100 generations per day', 'More creative tools', '20 photo edits per day', 'Save 200 results'] },
  premium: { name: 'Premium', price: 29, gen: 500, photo: 60, saved: 1000, feats: ['500 generations per day', 'All tools', '60 photo edits per day', 'Advanced creative features'] }
};
const PHOTO_PRESETS = [
  ['Professional photoshoot', 'Transform this into a professional photoshoot look with polished lighting and composition.'],
  ['Remove background', 'Remove the background completely and leave a clean transparent or plain white background around the subject.'],
  ['Replace background', 'Replace the background with: '],
  ['Studio portrait', 'Edit into a clean studio portrait with soft, flattering studio lighting and a neutral backdrop.'],
  ['Change outfit', 'Change the outfit to: '],
  ['Enhance and fix lighting', 'Enhance the image: correct lighting, balance colours, improve sharpness and clarity.'],
  ['Business portrait', 'Create a professional business portrait suitable for LinkedIn, with a neutral office-style background.'],
  ['Birthday photoshoot', 'Edit into a festive birthday photoshoot with tasteful decorations and warm lighting.'],
  ['Wedding / event', 'Edit as a refined wedding or event photo with soft, romantic lighting and elegant colour grading.'],
  ['Product photography', 'Enhance as professional product photography: clean background, crisp detail, even lighting.'],
  ['Remove objects', 'Remove these unwanted objects and fill the area naturally: '],
  ['Creative scenery', 'Change the background to this creative scene: ']
];

/* ---------- Storage helpers (preferences and history only, never keys) ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('jcs_' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('jcs_' + k, JSON.stringify(v)); } catch { toast('Storage is full or blocked.', 1); } }
};
const plan = () => PLANS[store.get('plan', 'free')] || PLANS.free;
function usage(kind) { // daily counters (client-side only; enforce on the server when you add accounts)
  const u = store.get('usage', {}); const d = new Date().toDateString();
  return u.d === d ? (u[kind] || 0) : 0;
}
function bump(kind) { const d = new Date().toDateString(); const u = store.get('usage', {}); if (u.d !== d) { for (const k in u) delete u[k]; u.d = d; } u[kind] = (u[kind] || 0) + 1; store.set('usage', u); }

function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3200); }
async function post(url, body) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Request failed.');
    return j;
  } catch (e) { throw new Error(e.message === 'Failed to fetch' ? 'Network error. Check your connection.' : e.message); }
}
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); } catch { toast('Copy failed. Select the text manually.', 1); } }

/* ---------- Navigation ---------- */
const NAV = [['#/', 'fa-house', 'Dashboard'], ['#/explore', 'fa-compass', 'Explore Tools'], ...CATS.map(c => [`#/cat/${c.id}`, c.icon, c.name]), ['#/photo', 'fa-image', 'Photo Editing Studio'], ['#/pricing', 'fa-crown', 'Pricing'], ['#/history', 'fa-clock-rotate-left', 'History'], ['#/settings', 'fa-gear', 'Settings']];
$('#nav').innerHTML = NAV.map(([h, i, n]) => `<a href="${h}"><i class="fa-solid ${i}"></i>${n}</a>`).join('');

const toolCard = t => `<a class="card" href="#/tool/${t.id}"><i class="fa-solid ${t.cat.icon}"></i><b>${esc(t.name)}</b><span>${esc(t.cat.name)}</span></a>`;
const catCard = c => `<a class="card" href="#/cat/${c.id}"><i class="fa-solid ${c.icon}"></i><b>${c.name}</b><span>${c.desc} (${c.tools.length} tools)</span></a>`;
const empty = (icon, msg) => `<div class="empty"><i class="fa-solid ${icon}"></i>${msg}</div>`;

const VIEWS = {
  home() {
    const rec = store.get('recent', []).map(id => TOOLS.find(t => t.id === id)).filter(Boolean);
    return `<div class="hero"><h1>Welcome to Joanna Creative Studio</h1><p class="lead">Write, brand, market and design with AI, and edit your own photos, all in one place.</p><a class="btn" href="#/photo"><i class="fa-solid fa-image"></i>Edit a photo</a></div>
    <h2>Categories</h2><div class="grid">${CATS.map(catCard).join('')}<a class="card" href="#/photo"><i class="fa-solid fa-image"></i><b>Photo Editing Studio</b><span>Upload and edit your own pictures</span></a></div>
    <h2>Featured tools</h2><div class="grid">${FEATURED.map(id => toolCard(TOOLS.find(t => t.id === id))).join('')}</div>
    <h2>Recently used</h2>${rec.length ? `<div class="grid">${rec.map(toolCard).join('')}</div>` : empty('fa-clock', 'Tools you use will appear here.')}`;
  },
  explore() { return `<h1>Explore Tools</h1><p class="lead">${TOOLS.length} tools across ${CATS.length} studios.</p>${CATS.map(c => `<h2>${c.name}</h2><div class="grid">${TOOLS.filter(t => t.cat === c).map(toolCard).join('')}</div>`).join('')}`; },
  cat(id) { const c = CATS.find(x => x.id === id); if (!c) return VIEWS.explore(); return `<h1>${c.name}</h1><p class="lead">${c.desc}.</p><div class="grid" style="margin-top:16px">${TOOLS.filter(t => t.cat === c).map(toolCard).join('')}</div>`; },
  tool(id) {
    const t = TOOLS.find(x => x.id === id); if (!t) return VIEWS.explore();
    return `<a class="crumb" href="#/cat/${t.cat.id}">&larr; ${t.cat.name}</a><h1 style="margin-top:8px">${esc(t.name)}</h1>
    <p class="lead">Describe what you need and Joanna's AI will create it for you.</p>
    <div class="panel"><label for="prompt">What do you want to create?</label><textarea id="prompt" maxlength="4000" placeholder="Describe your topic, audience and goal. The more detail, the better."></textarea>
    <div class="row">${OPTS.map(o => `<div><label>${o.k}</label><select data-opt="${o.k}">${o.v.map(v => `<option>${v}</option>`).join('')}</select></div>`).join('')}<div><label>Audience / platform</label><input type="text" data-opt="Audience" maxlength="80" placeholder="e.g. students, Instagram"></div></div>
    <div class="acts"><button class="btn" id="gen"><i class="fa-solid fa-wand-magic-sparkles"></i>Generate</button><button class="btn alt" id="clr">Clear</button></div></div>
    <div class="panel" id="res" hidden></div>`;
  },
  photo: () => photoView(),
  pricing() {
    const cur = store.get('plan', 'free');
    return `<h1>Pricing</h1><p class="lead">Start free and upgrade when you need more. Payments are not connected yet; choosing a plan only changes your limits on this device.</p><div class="plans">${Object.entries(PLANS).map(([k, p]) => `<div class="plan ${k === 'pro' ? 'hot' : ''}"><h3>${p.name}</h3><div class="price">$${p.price}<small>/month</small></div><ul>${p.feats.map(f => `<li>${f}</li>`).join('')}</ul><button class="btn ${k === cur ? 'alt' : ''}" data-plan="${k}">${k === cur ? 'Current plan' : 'Choose ' + p.name}</button></div>`).join('')}</div>`;
  },
  history() {
    const h = store.get('history', []);
    return `<h1>History</h1><p class="lead">Saved on this device only.</p>${h.length ? `<div class="acts"><button class="btn alt" id="clrh">Clear history</button></div>` + h.map((x, i) => `<div class="panel"><b>${esc(x.tool)}</b><span class="tag">${new Date(x.t).toLocaleDateString()}</span><p class="lead">${esc(x.prompt.slice(0, 140))}</p><div class="out">${esc(x.result)}</div><div class="acts"><button class="btn alt" data-copy="${i}">Copy</button><button class="btn alt" data-del="${i}">Delete</button></div></div>`).join('') : `<div class="panel">${empty('fa-box-open', 'Nothing saved yet. Generate something and it will appear here.')}</div>`}`;
  },
  settings() {
    return `<h1>Settings</h1><div class="panel"><p><b>Current plan:</b> ${plan().name}</p><p class="lead">Today: ${usage('gen')}/${plan().gen} generations, ${usage('photo')}/${plan().photo} photo edits.</p><div class="acts"><a class="btn alt" href="#/pricing">Change plan</a><button class="btn alt" id="clrall">Reset local data</button></div></div>`;
  }
};

/* ---------- Tool page behaviour ---------- */
function bindTool(id) {
  const t = TOOLS.find(x => x.id === id); if (!t) return;
  const gen = $('#gen'), res = $('#res'); let last = '';
  async function run() {
    const prompt = $('#prompt').value.trim();
    if (prompt.length < 3) return toast('Please describe what you want first.', 1);
    if (usage('gen') >= plan().gen) return toast(`Daily limit reached on the ${plan().name} plan.`, 1);
    const options = {}; document.querySelectorAll('[data-opt]').forEach(e => { if (e.value.trim()) options[e.dataset.opt] = e.value.trim(); });
    gen.disabled = true; gen.innerHTML = '<span class="spin"></span>Generating...';
    try {
      const { result } = await post('/api/chat', { tool: t.name, prompt, options, history: last.slice(0, 200) });
      last = result; bump('gen');
      res.hidden = false;
      res.innerHTML = `<b>Result</b><div class="out"></div><div class="acts"><button class="btn alt" id="cp">Copy</button><button class="btn alt" id="rg">Regenerate</button><button class="btn alt" id="sv">Save</button><button class="btn alt" id="cl2">Clear</button></div>`;
      $('.out', res).textContent = result;
      $('#cp').onclick = () => copy(last); $('#rg').onclick = run; $('#cl2').onclick = () => { res.hidden = true; last = ''; };
      $('#sv').onclick = () => { const h = store.get('history', []); h.unshift({ tool: t.name, prompt, result: last, t: Date.now() }); store.set('history', h.slice(0, plan().saved)); toast('Saved to History'); };
      const rec = [id, ...store.get('recent', []).filter(x => x !== id)].slice(0, 6); store.set('recent', rec);
      res.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) { toast(e.message, 1); }
    gen.disabled = false; gen.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i>Generate';
  }
  gen.onclick = run;
  $('#clr').onclick = () => { $('#prompt').value = ''; res.hidden = true; last = ''; };
}

/* ---------- Photo editing studio ---------- */
function photoView() {
  return `<h1>Photo Editing Studio</h1><p class="lead">Upload your own picture, say what to change, and get an edited version. Your identity and features are preserved unless you ask otherwise.</p>
  <div class="panel"><label class="drop" for="file"><i class="fa-solid fa-cloud-arrow-up"></i><br>Tap to upload a JPG, PNG or WEBP</label><input id="file" type="file" accept="image/jpeg,image/png,image/webp" hidden>
  <div id="pv" hidden><div class="side"><div><small>Original</small><img id="orig" alt="Original"></div></div>
  <label>Ready-made edits</label><div class="presets">${PHOTO_PRESETS.map((p, i) => `<button type="button" data-p="${i}">${p[0]}</button>`).join('')}</div>
  <label for="pp">Describe the edit</label><textarea id="pp" maxlength="2000" placeholder="e.g. Put me in a navy blazer and a soft grey studio background"></textarea>
  <label for="keep">Must stay unchanged (optional)</label><input type="text" id="keep" maxlength="300" placeholder="e.g. my face, hairstyle and jewellery">
  <div class="acts"><button class="btn" id="go"><i class="fa-solid fa-wand-magic-sparkles"></i>Edit photo</button><button class="btn alt" id="rm">Remove image</button></div></div></div>
  <div class="panel" id="ed" hidden><b>Before and after</b><div class="ba"><img id="after" alt="Edited"><div class="top"><img id="before" alt="Original"></div><input id="rng" type="range" min="0" max="100" value="50" aria-label="Compare"></div>
  <div class="acts"><a class="btn" id="dl" download="joanna-edit.png"><i class="fa-solid fa-download"></i>Download</a><button class="btn alt" id="again">Edit this result again</button></div></div>`;
}
function bindPhoto() {
  let src = null; const file = $('#file'), pv = $('#pv'), ed = $('#ed');
  const setSrc = d => { src = d; $('#orig').src = d; pv.hidden = false; ed.hidden = true; };
  file.onchange = () => {
    const f = file.files[0]; if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return toast('Please choose a JPG, PNG or WEBP image.', 1);
    if (f.size > 25e6) return toast('That file is too large (max 25 MB).', 1);
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => { // downscale so uploads stay small and work well on mobile
      const s = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      setSrc(c.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = () => toast('That image could not be read.', 1); img.src = url;
  };
  document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    document.querySelectorAll('[data-p]').forEach(x => x.classList.remove('on')); b.classList.add('on');
    $('#pp').value = PHOTO_PRESETS[b.dataset.p][1]; $('#pp').focus();
  });
  $('#rm').onclick = () => { src = null; file.value = ''; pv.hidden = true; ed.hidden = true; $('#pp').value = ''; };
  $('#rng').oninput = e => $('#before').parentElement.style.clipPath = `inset(0 ${100 - e.target.value}% 0 0)`;
  $('#again').onclick = () => { setSrc($('#after').src); $('#pp').value = ''; scrollTo({ top: 0, behavior: 'smooth' }); toast('Result loaded. Add a new instruction.'); };
  $('#go').onclick = async () => {
    const prompt = $('#pp').value.trim(), b = $('#go');
    if (!src) return toast('Upload a picture first.', 1);
    if (prompt.length < 3) return toast('Describe the edit you want.', 1);
    if (usage('photo') >= plan().photo) return toast(`Daily photo limit reached on the ${plan().name} plan.`, 1);
    b.disabled = true; b.innerHTML = '<span class="spin"></span>Editing, this can take up to a minute...';
    try {
      const { image } = await post('/api/edit-image', { image: src, prompt, keep: $('#keep').value.trim() });
      bump('photo'); ed.hidden = false;
      $('#after').src = image; $('#before').src = src; $('#dl').href = image; $('#rng').value = 50; $('#before').parentElement.style.clipPath = 'inset(0 50% 0 0)';
      ed.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) { toast(e.message, 1); }
    b.disabled = false; b.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i>Edit photo';
  };
}

/* ---------- Router ---------- */
function route() {
  const [, name = '', arg] = (location.hash || '#/').slice(1).split('/');
  const key = name || 'home', fn = VIEWS[key] || VIEWS.home;
  $('#view').innerHTML = fn(arg);
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === (location.hash || '#/') || (a.getAttribute('href') === '#/cat/' + (TOOLS.find(t => t.id === arg)?.cat.id) && key === 'tool')));
  if (key === 'tool') bindTool(arg); if (key === 'photo') bindPhoto();
  document.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => { store.set('plan', b.dataset.plan); toast(`${PLANS[b.dataset.plan].name} plan selected (payments coming soon).`); route(); });
  const h = store.get('history', []);
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(h[b.dataset.copy].result));
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { h.splice(b.dataset.del, 1); store.set('history', h); route(); });
  $('#clrh')?.addEventListener('click', () => { store.set('history', []); route(); toast('History cleared'); });
  $('#clrall')?.addEventListener('click', () => { Object.keys(localStorage).filter(k => k.startsWith('jcs_')).forEach(k => localStorage.removeItem(k)); route(); toast('Local data reset'); });
  document.body.classList.remove('open'); scrollTo(0, 0);
}
addEventListener('hashchange', route); route();

/* ---------- Search and mobile menu ---------- */
$('#search').oninput = e => {
  const q = e.target.value.trim().toLowerCase(), box = $('#hits');
  const m = q ? TOOLS.filter(t => t.name.toLowerCase().includes(q)).slice(0, 8) : [];
  box.style.display = q ? 'block' : 'none';
  box.innerHTML = m.length ? m.map(t => `<a href="#/tool/${t.id}">${esc(t.name)}<small>${t.cat.name}</small></a>`).join('') : '<a>No tools match that search.</a>';
};
$('#hits').onclick = () => { $('#hits').style.display = 'none'; $('#search').value = ''; };
$('#menuBtn').onclick = () => document.body.classList.toggle('open');
$('#scrim').onclick = () => document.body.classList.remove('open');
/* ---------- Photo editing: coming soon ---------- */
const _homeView = VIEWS.home;
VIEWS.home = () => _homeView()
  .replace('Edit a photo', 'Edit a photo (Coming soon)')
  .replace('Upload and edit your own pictures', 'Coming soon');
VIEWS.photo = () => `<h1>Photo Editing Studio</h1>
  <p class="lead">AI photo editing is coming soon. You'll be able to upload your pictures, remove backgrounds, change outfits and more.</p>
  <div class="panel"><button class="btn" disabled><i class="fa-solid fa-hourglass-half"></i>Coming soon</button></div>`;
bindPhoto = () => {};
document.querySelector('#nav a[href="#/photo"]').append(' (Soon)');
route();
/* ---------- Format AI results (bold, lists, tables) ---------- */
function md(src) {
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>');
  let out = '', list = '', tbl = [];
  const close = () => { if (list) { out += `</${list}>`; list = ''; } };
  const flush = () => {
    if (!tbl.length) return;
    const rows = tbl.filter(r => !/^\s*\|?[\s:|-]+\|?\s*$/.test(r)).map(r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
    out += '<div class="tw"><table>' + rows.map((r, i) => `<tr>${r.map(c => `<${i ? 'td' : 'th'}>${inline(c)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('') + '</table></div>';
    tbl = [];
  };
  for (const raw of String(src).split('\n')) {
    const l = raw.trim(); let m;
    if (l.startsWith('|')) { close(); tbl.push(l); continue; }
    flush();
    if (!l) close();
    else if (/^[-*_]{3,}$/.test(l)) { close(); out += '<hr>'; }
    else if ((m = /^#{1,6}\s+(.*)$/.exec(l))) { close(); out += `<h3>${inline(m[1])}</h3>`; }
    else if ((m = /^[-*\u2022]\s+(.*)$/.exec(l))) { if (list !== 'ul') { close(); out += '<ul>'; list = 'ul'; } out += `<li>${inline(m[1])}</li>`; }
    else if ((m = /^\d+[.)]\s+(.*)$/.exec(l))) { if (list !== 'ol') { close(); out += '<ol>'; list = 'ol'; } out += `<li>${inline(m[1])}</li>`; }
    else { close(); out += `<p>${inline(l)}</p>`; }
  }
  close(); flush();
  return out;
}
// Converts every result box (new results and History) once it appears
new MutationObserver(() => {
  document.querySelectorAll('.out:not([data-md])').forEach(el => {
    if (!el.textContent.trim()) return;
    el.dataset.md = 1; el.innerHTML = md(el.textContent);
  });
}).observe(document.getElementById('view'), { childList: true, subtree: true });
