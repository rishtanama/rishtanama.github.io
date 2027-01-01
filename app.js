// Matrimony site: one script for the demo and the real (Supabase) site.
{
const CFG = window.SITE_CONFIG || {};
const LIVE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
const INIT_HASH = location.hash || '';
const RECOVERY_LINK = /type=recovery/.test(INIT_HASH);
const LINK_ERROR = /error_code=|error=access_denied/.test(INIT_HASH);
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const YEAR = new Date().getFullYear();
const ageOf = p => (p && p.birth_year ? YEAR - p.birth_year : null);
const inches = n => `${Math.floor(n / 12)}'${n % 12}"`;
const HEIGHTS = Array.from({ length: 25 }, (_, i) => 54 + i).map(n => ({ v: Math.round(n * 2.54), l: `${inches(n)} (${Math.round(n * 2.54)} cm)` }));
const heightLabel = cm => { if (!cm) return ''; const n = Math.round(cm / 2.54); return `${inches(n)}`; };

// ---------------------------------------------------------------- fields
const PUB = ['created_for', 'gender', 'birth_year', 'height_cm', 'marital_status', 'religion', 'community', 'education', 'college', 'profession', 'income', 'city', 'state', 'native_place', 'family', 'about', 'preferences', 'partner', 'maslak', 'namaz', 'hijab_beard', 'quran', 'mother_tongue', 'brothers', 'sisters'];
const DEEN = ['maslak', 'namaz', 'hijab_beard', 'quran', 'mother_tongue', 'brothers', 'sisters'];
const PRIV = ['full_name', 'dob', 'phone', 'whatsapp', 'email', 'guardian_name', 'guardian_phone'];
const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry', 'Outside India'];
const FIELDS = [
  { sec: 'About the person' },
  { k: 'created_for', l: 'Profile is for', req: 1, t: 'select', o: ['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Relative or friend'] },
  { k: 'full_name', l: 'Full name', req: 1, hint: 'Members see only the first name until both families say yes.' },
  { k: 'gender', l: 'Looking for', t: 'select', req: 1, o: [['female', 'A groom'], ['male', 'A bride']] },
  { k: 'dob', l: 'Date of birth', req: 1, t: 'date', hint: 'Kept private. Members see the age.' },
  { k: 'birth_year', l: 'Birth year', t: 'number', req: 1 },
  { k: 'height_cm', l: 'Height', req: 1, t: 'height' },
  { k: 'marital_status', l: 'Marital status', req: 1, t: 'select', o: ['Never married', 'Divorced', 'Widowed', 'Awaiting divorce'] },
  { k: 'religion', l: 'Religion', req: 1 },
  { k: 'community', l: 'Community or caste', hint: 'For example: Ansari, Qureshi, Syed, Pathan', req: 1 },
  { sec: 'Education and work' },
  { k: 'education', l: 'Highest degree', req: 1, hint: 'For example B.Tech, MBBS, M.Sc, Alimiyat' },
  { k: 'college', l: 'College or university', req: 1, t: 'college', hint: 'Pick from the list or type your own.' },
  { k: 'profession', l: 'Job or business', req: 1 },
  { k: 'income', l: 'Annual income', req: 1, hint: 'For example: 6 to 8 lakh a year' },
  { sec: 'Place and family' },
  { k: 'city', l: 'City now', req: 1 },
  { k: 'state', l: 'State', req: 1, t: 'select', o: STATES },
  { k: 'native_place', l: 'Native place', req: 1 },
  { k: 'family', l: 'Family', req: 1, t: 'area', wide: 1 },
  { k: 'about', l: 'About', req: 1, t: 'area', wide: 1 },
  { sec: 'Deen and family', note: 'If you would rather not answer a question, pick Prefer not to say.' },
  { k: 'maslak', l: 'Sect or maslak', req: 1, t: 'select', o: ['Sunni', 'Sunni, Deobandi', 'Sunni, Barelvi', 'Ahl-e-Hadith', 'Shia', 'Other', 'Prefer not to say'] },
  { k: 'namaz', l: 'Namaz', req: 1, t: 'select', o: ['Five times a day', 'Mostly', 'Sometimes', 'Prefer not to say'] },
  { k: 'hijab_beard', l: 'Hijab (for brides) or beard (for grooms)', req: 1, t: 'select', o: ['Wears hijab', 'Wears niqab', 'Has a beard', 'No', 'Prefer not to say'] },
  { k: 'quran', l: 'Quran', req: 1, t: 'select', o: ['Hafiz or Hafiza', 'Reads with tajweed', 'Reads', 'Learning', 'Prefer not to say'] },
  { k: 'mother_tongue', l: 'Mother tongue', req: 1, t: 'select', o: ['Urdu', 'Hindi', 'Telugu', 'Marathi', 'Bengali', 'Gujarati', 'Kannada', 'Tamil', 'Malayalam', 'Other'] },
  { k: 'brothers', l: 'Brothers', req: 1, hint: 'For example: 1 (married)' },
  { k: 'sisters', l: 'Sisters', req: 1, hint: 'For example: 2 (1 married)' },
  { sec: 'Partner expectations' },
  { k: 'preferences', l: 'What are you looking for in a partner?', req: 1, t: 'area', wide: 1, hint: 'Write in your own words, for example: age 24 to 30, graduate, from Delhi or Hyderabad, never married. Browse then shows a match % on each profile.' },
  { sec: 'Contact (shown only after both families say yes)' },
  { k: 'phone', l: 'Phone', t: 'tel', req: 1 },
  { k: 'whatsapp', l: 'WhatsApp', req: 1, t: 'tel' },
  { k: 'email', l: 'Email', req: 1, t: 'email' },
  { k: 'guardian_name', l: 'Parent or guardian name', req: 1 },
  { k: 'guardian_phone', l: 'Parent or guardian phone', req: 1, t: 'tel' },
];
const COLLEGES = ['Jamia Millia Islamia', 'Aligarh Muslim University (AMU)', 'University of Delhi (DU)', 'Jamia Hamdard', 'Maulana Azad National Urdu University', 'Osmania University', 'Integral University', 'Other'];
const LABEL = Object.fromEntries(FIELDS.filter(f => f.k).map(f => [f.k, f.l]));
const LONG_KEYS = new Set(['family', 'about', 'preferences', 'native_place', 'college', 'profession']);
const showLabel = k => String(LABEL[k] || k).replace(/\s*\((optional|if any)\)/i, '');

// ---------------------------------------------------------------- images
const loadImg = file => new Promise((res, rej) => {
  const url = URL.createObjectURL(file); const im = new Image();
  im.onload = () => res(im); im.onerror = () => rej(Error('This picture could not be opened.')); im.src = url;
});
const toBlob = (canvas, q) => new Promise(r => canvas.toBlob(r, 'image/jpeg', q));
async function scaled(src, max, q) {
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
  const k = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height);
  return toBlob(c, q);
}
// Blurred copy: shrink to a few pixels and enlarge. The face can't be recovered from it.
async function blurred(src) {
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
  const t = document.createElement('canvas'); t.width = 14; t.height = Math.max(1, Math.round(14 * h0 / w0));
  t.getContext('2d').drawImage(src, 0, 0, t.width, t.height);
  const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * h0 / w0);
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(t, 0, 0, c.width, c.height);
  return toBlob(c, 0.7);
}
async function photoPair(file) {
  const im = await loadImg(file);
  return { clear: await scaled(im, 1000, 0.85), blur: await blurred(im) };
}
const blobToUrl = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });

// ---------------------------------------------------------------- demo store
// Faceless sample pictures: a bride in hijab or a groom in a kufi, with no facial features.
function avatar(gender, hue, blur) {
  const skin = ['#e9c6a0', '#dcb48c', '#e4bd96'][hue % 3];
  const bg = `hsl(${140 + (hue % 40)} 35% 86%)`;
  const person = gender === 'female'
    ? `<path d="M110 500c6-120 50-185 90-190s84 70 90 190z" fill="#1f7a55"/>
       <path d="M128 210c-6 70 22 118 72 124s78-54 72-124c-4-58-34-92-72-92s-68 34-72 92z" fill="#2f9a6c"/>
       <ellipse cx="200" cy="205" rx="44" ry="54" fill="${skin}"/>`
    : `<path d="M100 500c6-125 50-190 100-194s94 69 100 194z" fill="#0f4a37"/>
       <path d="M200 315v120" stroke="#c2913a" stroke-width="6"/>
       <rect x="182" y="250" width="36" height="50" fill="${skin}"/>
       <ellipse cx="200" cy="205" rx="50" ry="60" fill="${skin}"/>
       <path d="M150 182c4-42 26-64 50-64s46 22 50 64z" fill="#fffbf1" stroke="#c2913a" stroke-width="4"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">${blur ? '<filter id="b"><feGaussianBlur stdDeviation="22"/></filter>' : ''}
<g ${blur ? 'filter="url(#b)"' : ''}><rect width="400" height="500" fill="${bg}"/>${person}</g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function sampleCard() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 250"><rect width="400" height="250" rx="16" fill="#efe6cf"/>
<text x="200" y="120" font-size="22" text-anchor="middle" fill="#5f6b5f" font-family="sans-serif">Sample card picture</text>
<text x="200" y="152" font-size="16" text-anchor="middle" fill="#5f6b5f" font-family="sans-serif">(demo only)</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const PREFS = [
  'Age 25 to 32, graduate, never married, from Hyderabad or Telangana.',
  'Age 25 to 31, graduate, from Maharashtra.',
  'Educated, family-minded partner.',
  'Age 24 to 30, never married.',
  'Age 22 to 28, graduate, never married, from Telangana or Maharashtra.',
  'Age 23 to 29, postgraduate.',
  '',
  'Age 22 to 28, from Hyderabad.',
];
function seed() {
  const S = [
    ['Ayesha Khan', 'female', 1999, 160, 'Hyderabad', 'Telangana', 'M.Sc Chemistry', 'Teacher', 'Muslim', 330],
    ['Sana Qureshi', 'female', 2000, 157, 'Nagpur', 'Maharashtra', 'B.Com', 'Accountant', 'Muslim', 20],
    ['Mehvish Ansari', 'female', 1998, 163, 'Bhopal', 'Madhya Pradesh', 'B.Tech', 'Software engineer', 'Muslim', 280],
    ['Zoya Siddiqui', 'female', 2001, 155, 'Chhindwara', 'Madhya Pradesh', 'B.Pharm', 'Pharmacist', 'Muslim', 200],
    ['Imran Shaikh', 'male', 1995, 175, 'Pune', 'Maharashtra', 'MBA', 'Bank officer', 'Muslim', 210],
    ['Faizan Ahmed', 'male', 1996, 178, 'Warangal', 'Telangana', 'MBBS', 'Doctor', 'Muslim', 160],
    ['Arif Mirza', 'male', 1994, 170, 'Gwalior', 'Madhya Pradesh', 'B.E Civil', 'Engineer', 'Muslim', 30],
    ['Salman Pathan', 'male', 1997, 173, 'Hyderabad', 'Telangana', 'B.Sc', 'Own business', 'Muslim', 250],
  ];
  const db = { users: [{ id: 'admin', email: 'admin@demo', pw: 'demo1234' }],
    admins: ['admin'], memberships: {}, profiles: {}, contacts: {}, photos: {}, verif: {}, cards: {}, payments: [], short: [], next_no: 9, interests: [], blocks: [], reports: [], feedback: [], views: [], session: null,
    settings: { site_name: CFG.SITE_NAME || 'Rishtanama', price_inr: 200, plan_days: 0, paid_unlock: false, upi_id: 'yourname@upi', upi_name: 'Your name', daily_limits_on: true, daily_interest_limit: 10, daily_contact_limit: 10 } };
  const COL = ['Osmania University', 'University of Delhi (DU)', 'Jamia Millia Islamia', 'Jamia Hamdard', 'Aligarh Muslim University (AMU)', 'Aligarh Muslim University (AMU)', 'Jamia Millia Islamia', 'Maulana Azad National Urdu University'];
  S.forEach(([n, g, y, h, city, st, edu, job, rel, hue], i) => {
    const id = i === 4 ? 'member' : 's' + i;
    db.users.push({ id, email: i === 4 ? 'member@demo' : `sample${i}@demo`, pw: 'demo1234' });
    db.profiles[id] = { id, profile_no: i + 1, maslak: ['Sunni, Deobandi', 'Sunni', 'Sunni, Barelvi', 'Ahl-e-Hadith', 'Sunni', 'Sunni, Deobandi', 'Shia', 'Sunni'][i], namaz: i % 3 ? 'Mostly' : 'Five times a day', mother_tongue: ['Urdu', 'Urdu', 'Urdu', 'Hindi', 'Marathi', 'Telugu', 'Urdu', 'Urdu'][i], status: i === 3 ? 'pending' : 'approved', created_for: g === 'female' ? 'Daughter' : 'Son', display_name: n.split(' ')[0], gender: g,
      birth_year: y, height_cm: h, marital_status: 'Never married', religion: rel, community: '', education: edu, college: COL[i], profession: job, income: '',
      city, state: st, native_place: city, family: 'Father in business, mother homemaker, one younger sibling.', about: 'Sample profile for the demo.',
      preferences: PREFS[i], partner: null, has_photo: true, verified: [0, 4, 5, 6].includes(i), consent_at: new Date().toISOString(), admin_note: null, created_at: new Date(Date.now() - i * 864e5).toISOString() };
    db.contacts[id] = { profile_id: id, full_name: n, dob: `${y}-0${(i % 9) + 1}-1${i}`, phone: `+91 90000 0000${i}`, whatsapp: `+91 90000 0000${i}`, email: '', guardian_name: 'Sample parent', guardian_phone: `+91 80000 0000${i}` };
    db.photos[id] = { clear: avatar(g, hue, false), blur: avatar(g, hue, true) };
  });
  const t = () => new Date().toISOString();
  db.interests.push({ id: 'i1', from_id: 's0', to_id: 'member', status: 'accepted', created_at: t() },
    { id: 'i2', from_id: 's1', to_id: 'member', status: 'pending', created_at: t() });
  db.reports.push({ id: 'r1', reporter: 's5', target: 's7', reason: 'Asked for money on WhatsApp (sample report)', status: 'open', created_at: t() });
  db.verif.s3 = { profile_id: 's3', aadhaar_last4: '4821', has_file: true, submitted_at: new Date().toISOString() };
  db.cards.s3 = { card: sampleCard() };
  return db;
}
function makeDemo() {
  const KEY = 'mm-demo-v12';
  let db = null;
  try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { }
  if (!db) db = seed();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { } };
  const me = () => db.users.find(u => u.id === db.session) || null;
  const admin = () => db.admins.includes(db.session);
  const paid = () => { const m = db.memberships[db.session]; return m === 'infinity' || (!!m && new Date(m) > new Date()); };
  const mine = () => db.profiles[db.session];
  const hasProfile = () => !!mine() && mine().status !== 'rejected';
  const dayAgo = () => new Date(Date.now() - 864e5).toISOString();
  const pairBlocked = (a, b) => db.blocks.some(x => (x.blocker === a && x.blocked === b) || (x.blocker === b && x.blocked === a));
  const isMatch = id => db.interests.some(x => x.status === 'accepted' && ((x.from_id === db.session && x.to_id === id) || (x.from_id === id && x.to_id === db.session)));
  const canSeeOf = id => admin() || id === db.session || (mine()?.status === 'approved' && !!mine()?.verified && db.profiles[id]?.status === 'approved'
    && (!db.settings.paid_unlock || paid()) && isMatch(id) && !pairBlocked(db.session, id));
  const withName = p => ({ ...p, name: db.contacts[p.user_id]?.full_name || db.users.find(u => u.id === p.user_id)?.email || '' });
  const need = () => { if (!me()) throw Error('Please sign in first.'); };
  return {
    demo: true,
    async user() { const u = me(); return u ? { id: u.id, email: u.email } : null; },
    async signUp(email, pw) {
      email = email.trim().toLowerCase();
      if (db.users.some(u => u.email === email)) throw Error('That email already has an account. Sign in instead.');
      const u = { id: 'u' + Math.random().toString(36).slice(2, 10), email, pw }; db.users.push(u); db.session = u.id; save();
    },
    async signIn(email, pw) {
      const u = db.users.find(x => x.email === email.trim().toLowerCase() && x.pw === pw);
      if (!u) throw Error('Email or password is wrong.'); db.session = u.id; save();
    },
    async signOut() { db.session = null; save(); },
    async resetPassword(email) { if (!email.includes('@')) throw Error('Please enter your email.'); },
    async changePassword(pw) { const u = me(); if (!u) throw Error('Please sign in again.'); const x = db.users.find(y => y.id === u.id); if (x) x.pw = pw; save(); },
    async settings() { return { ...db.settings }; },
    async saveSettings(s) { if (!admin()) throw Error('Admins only.'); Object.assign(db.settings, s); save(); },
    async isAdmin() { return admin(); },
    async membership() { return db.memberships[db.session] || null; },
    async myProfile() {
      const p = mine(); if (!p) return null;
      return { ...p, contact: { ...db.contacts[db.session] }, verification: db.verif[db.session] || null, photo: db.photos[db.session]?.clear || null, blurred: db.photos[db.session]?.blur || null };
    },
    async saveProfile(pub, priv, photo, aadhaar) {
      need(); const id = db.session; const old = mine();
      if (photo) db.photos[id] = { clear: await blobToUrl(photo.clear), blur: await blobToUrl(photo.blur) };
      db.profiles[id] = { ...pub, id, profile_no: old?.profile_no || db.next_no++, display_name: priv.full_name.trim().split(/\s+/)[0], status: admin() && old ? old.status : 'pending',
        has_photo: !!db.photos[id], verified: old?.verified || false, consent_at: new Date().toISOString(), admin_note: old?.admin_note || null, created_at: old?.created_at || new Date().toISOString() };
      db.contacts[id] = { ...priv, profile_id: id };
      if (aadhaar) {
        db.cards[id] = { card: await blobToUrl(aadhaar.card) };
        db.verif[id] = { profile_id: id, aadhaar_last4: aadhaar.last4, has_file: true, submitted_at: new Date().toISOString() };
      }
      save();
    },
    async setHidden(h) { const p = mine(); if (p) { p.status = h ? 'hidden' : 'pending'; save(); } },
    async deleteProfile() { const id = db.session; ['profiles', 'contacts', 'photos', 'verif', 'cards'].forEach(k => delete db[k][id]); db.interests = db.interests.filter(x => x.from_id !== id && x.to_id !== id); save(); },
    async browse() {
      need(); if (!hasProfile() && !admin()) throw Error('noprofile');
      return Object.values(db.profiles).filter(p => p.status === 'approved' && p.id !== db.session && !pairBlocked(db.session, p.id))
        .map(p => ({ ...p, blurred: db.photos[p.id]?.blur || null }));
    },
    async contact(id) {
      if (!canSeeOf(id)) throw Error('locked');
      if (db.settings.daily_limits_on && !admin() && id !== db.session && !db.views.some(v => v.viewer === db.session && v.target === id)) {
        const n = new Set(db.views.filter(v => v.viewer === db.session && v.viewed_at > dayAgo()).map(v => v.target)).size;
        if (n >= db.settings.daily_contact_limit) throw Error('limit');
      }
      if (!admin() && id !== db.session) db.views.push({ viewer: db.session, target: id, viewed_at: new Date().toISOString() });
      save(); return { ...db.contacts[id] };
    },
    async clearPhoto(id) { return canSeeOf(id) ? db.photos[id]?.clear || null : null; },
    async interests() { return db.interests.filter(x => x.from_id === db.session || x.to_id === db.session).map(x => ({ ...x })); },
    async sendInterest(id) {
      need();
      if (mine()?.status !== 'approved') throw Error('Your own profile needs to be approved before you send interests.');
      if (pairBlocked(db.session, id)) throw Error('You can\'t send an interest to this profile.');
      const back = db.interests.find(x => x.from_id === id && x.to_id === db.session);
      if (back) { if (back.status === 'pending') back.status = 'accepted'; save(); return; }
      if (db.interests.some(x => x.from_id === db.session && x.to_id === id)) throw Error('You already sent an interest.');
      const n = db.interests.filter(x => x.from_id === db.session && x.created_at > dayAgo()).length;
      if (db.settings.daily_limits_on && n >= db.settings.daily_interest_limit) throw Error(`This is one of ${db.settings.site_name}'s safety rules: a member can send ${db.settings.daily_interest_limit} interests a day. You can't send more today. Please come back tomorrow.`);
      db.interests.push({ id: 'i' + Date.now(), from_id: db.session, to_id: id, status: 'pending', created_at: new Date().toISOString() }); save();
    },
    async respondInterest(iid, yes) {
      const x = db.interests.find(i => i.id === iid && i.to_id === db.session && i.status === 'pending');
      if (!x) throw Error('This interest is no longer waiting.'); x.status = yes ? 'accepted' : 'declined'; save();
    },
    async block(id) { if (!db.blocks.some(x => x.blocker === db.session && x.blocked === id)) db.blocks.push({ blocker: db.session, blocked: id }); save(); },
    async unblock(id) { db.blocks = db.blocks.filter(x => !(x.blocker === db.session && x.blocked === id)); save(); },
    async myBlocks() { return db.blocks.filter(x => x.blocker === db.session).map(x => x.blocked); },
    async shortlist() { return db.short.filter(x => x.owner === db.session).map(x => x.target); },
    async toggleShort(id) { need(); const i = db.short.findIndex(x => x.owner === db.session && x.target === id); if (i >= 0) db.short.splice(i, 1); else db.short.push({ owner: db.session, target: id }); save(); return i < 0; },
    async sendFeedback(kind, message) { need(); db.feedback = db.feedback || []; const today = new Date().toDateString(); if (db.feedback.filter(f => f.user_id === db.session && new Date(f.created_at).toDateString() === today).length >= 5) throw Error('You can send up to 5 suggestions a day. Please try again tomorrow.'); db.feedback.push({ id: 'f' + Date.now(), user_id: db.session, kind, message, status: 'open', created_at: new Date().toISOString() }); save(); },
    async report(id, reason) { need(); db.reports.push({ id: 'r' + Date.now(), reporter: db.session, target: id, reason, status: 'open', created_at: new Date().toISOString() }); save(); },
    async names(ids) { const o = {}; ids.forEach(i => { const p = db.profiles[i]; if (p) o[i] = { ...p, blurred: db.photos[i]?.blur || null }; }); return o; },
    async pay(utr) {
      need(); if (db.payments.some(p => p.utr === utr)) throw Error('This transaction ID was already sent.');
      db.payments.unshift({ id: 'p' + Date.now(), user_id: db.session, amount_inr: db.settings.price_inr, plan_days: db.settings.plan_days, utr, status: 'pending', created_at: new Date().toISOString() }); save();
    },
    async myPayments() { return db.payments.filter(p => p.user_id === db.session); },
    admin: {
      async profiles() {
        return Object.values(db.profiles).map(p => ({ ...p, contact: db.contacts[p.id] || {}, photo: db.photos[p.id]?.clear || null,
          verification: db.verif[p.id] || null, card: db.cards[p.id]?.card || null }))
          .sort((a, b) => b.created_at.localeCompare(a.created_at));
      },
      async setStatus(id, status, note) { if (!admin()) throw Error('Admins only.'); Object.assign(db.profiles[id], { status, admin_note: note || null }); save(); },
      async setFlag(id, field, yes) { if (!admin()) throw Error('Admins only.'); if (!['phone_verified', 'email_verified'].includes(field)) return; db.profiles[id][field] = !!yes; save(); },
      async setVerified(id, yes) {
        if (!admin()) throw Error('Admins only.');
        db.profiles[id].verified = !!yes; delete db.cards[id];
        if (db.verif[id]) db.verif[id].has_file = false; save();
      },
      async payments() { return db.payments.map(withName); },
      async decide(pid, ok) {
        if (!admin()) throw Error('Admins only.');
        const p = db.payments.find(x => x.id === pid); if (!p || p.status !== 'pending') throw Error('Already decided.');
        p.status = ok ? 'confirmed' : 'rejected'; p.decided_at = new Date().toISOString();
        if (ok) {
          if (!p.plan_days) db.memberships[p.user_id] = 'infinity';
          else if (db.memberships[p.user_id] !== 'infinity') { const from = Math.max(Date.now(), new Date(db.memberships[p.user_id] || 0).getTime()); db.memberships[p.user_id] = new Date(from + p.plan_days * 864e5).toISOString(); }
        }
        save();
      },
      async paidCount() { return Object.values(db.memberships).filter(d => d === 'infinity' || new Date(d) > new Date()).length; },
      async reports() { return db.reports.map(r => ({ ...r, reporter_name: db.contacts[r.reporter]?.full_name || '', target_name: db.contacts[r.target]?.full_name || '', target_status: db.profiles[r.target]?.status || 'deleted' })); },
      async closeReport(rid) { const r = db.reports.find(x => x.id === rid); if (r) r.status = 'closed'; save(); },
      async feedback() { return (db.feedback || []).slice().reverse().map(f => ({ ...f, sender_name: db.profiles[f.user_id]?.display_name || '', sender_no: db.profiles[f.user_id]?.profile_no })); },
      async feedbackDone(fid) { const f = (db.feedback || []).find(x => x.id === fid); if (f) f.status = 'done'; save(); },
      async views() { return db.views.slice(-200).reverse().map(v => ({ ...v, viewer_name: db.contacts[v.viewer]?.full_name || '', target_name: db.contacts[v.target]?.full_name || '' })); },
    },
    async quick(role) { db.session = role; save(); },
    async reset() { db = seed(); save(); },
  };
}

// ---------------------------------------------------------------- live store (Supabase)
async function makeLive() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm');
  const sb = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setTimeout(() => { if (typeof go === 'function' && here() !== 'newpass') go('newpass'); }, 0); });
  const ok = ({ data, error }) => { if (error) throw Error(error.message); return data; };
  const uid = async () => (await sb.auth.getSession()).data.session?.user.id || null;
  const signedMap = async (bucket, ids, file = 'photo.jpg') => {
    const out = {}; if (!ids.length) return out;
    const { data } = await sb.storage.from(bucket).createSignedUrls(ids.map(i => `${i}/${file}`), 3600);
    (data || []).forEach(d => { if (d.signedUrl && d.path) out[d.path.split('/')[0]] = d.signedUrl; });
    return out;
  };
  const one = async (bucket, id) => (await signedMap(bucket, [id]))[id] || null;
  const isAdmin = async () => { const id = await uid(); if (!id) return false; return !!ok(await sb.from('admins').select('user_id').eq('user_id', id).maybeSingle()); };
  const put = async (bucket, path, blob) => ok(await sb.storage.from(bucket).upload(path, blob, { upsert: true, contentType: 'image/jpeg' }));
  return {
    demo: false,
    async user() { const s = (await sb.auth.getSession()).data.session; return s ? { id: s.user.id, email: s.user.email } : null; },
    async signUp(email, pw, captchaToken) {
      const d = ok(await sb.auth.signUp({ email: email.trim(), password: pw, options: captchaToken ? { captchaToken } : {} }));
      if (!d.session) throw Error('Check your email and tap the link to confirm, then sign in.');
    },
    async signIn(email, pw, captchaToken) { ok(await sb.auth.signInWithPassword({ email: email.trim(), password: pw, options: captchaToken ? { captchaToken } : {} })); },
    async signOut() { await sb.auth.signOut(); },
    async changePassword(pw) { ok(await sb.auth.updateUser({ password: pw })); },
    async resetPassword(email, captchaToken) {
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + location.pathname, ...(captchaToken ? { captchaToken } : {}) });
      if (error) { const e = Error(error.message); e.code = error.code || ''; throw e; }
    },
    async settings() { return ok(await sb.from('settings').select('*').eq('id', 1).single()); },
    async saveSettings(s) { ok(await sb.from('settings').update(s).eq('id', 1)); },
    isAdmin,
    async membership() { const id = await uid(); if (!id) return null; return ok(await sb.from('memberships').select('paid_until').eq('user_id', id).maybeSingle())?.paid_until || null; },
    async myProfile() {
      const id = await uid(); if (!id) return null;
      const p = ok(await sb.from('profiles').select('*').eq('id', id).maybeSingle()); if (!p) return null;
      const c = ok(await sb.from('contacts').select('*').eq('profile_id', id).maybeSingle()) || {};
      const v = ok(await sb.from('verifications').select('*').eq('profile_id', id).maybeSingle());
      return { ...p, contact: c, verification: v, photo: p.has_photo ? await one('photos-clear', id) : null, blurred: p.has_photo ? await one('photos-blurred', id) : null };
    },
    async saveProfile(pub, priv, photo, aadhaar) {
      const id = await uid(); if (!id) throw Error('Please sign in first.');
      const old = ok(await sb.from('profiles').select('has_photo').eq('id', id).maybeSingle());
      if (photo) { await put('photos-clear', `${id}/photo.jpg`, photo.clear); await put('photos-blurred', `${id}/photo.jpg`, photo.blur); }
      ok(await sb.from('profiles').upsert({ ...pub, id, display_name: priv.full_name.trim().split(/\s+/)[0], has_photo: !!photo || !!old?.has_photo, consent_at: new Date().toISOString() }));
      ok(await sb.from('contacts').upsert({ ...priv, profile_id: id }));
      if (aadhaar) {
        await put('aadhaar', `${id}/card.jpg`, aadhaar.card);
        ok(await sb.from('verifications').upsert({ profile_id: id, aadhaar_last4: aadhaar.last4, has_file: true, submitted_at: new Date().toISOString() }));
      }
    },
    async setHidden(h) { const id = await uid(); ok(await sb.from('profiles').update({ status: h ? 'hidden' : 'pending' }).eq('id', id)); },
    async deleteProfile() {
      const id = await uid();
      await sb.storage.from('photos-clear').remove([`${id}/photo.jpg`]);
      await sb.storage.from('photos-blurred').remove([`${id}/photo.jpg`]);
      await sb.storage.from('aadhaar').remove([`${id}/card.jpg`, `${id}/selfie.jpg`]);
      ok(await sb.from('profiles').delete().eq('id', id));
    },
    async browse() {
      const id = await uid();
      const mineP = ok(await sb.from('profiles').select('status').eq('id', id).maybeSingle());
      if ((!mineP || mineP.status === 'rejected') && !(await isAdmin())) throw Error('noprofile');
      const rows = ok(await sb.from('profiles').select('*').eq('status', 'approved').neq('id', id).order('created_at', { ascending: false }).limit(300));
      const urls = await signedMap('photos-blurred', rows.filter(r => r.has_photo).map(r => r.id));
      return rows.map(r => ({ ...r, blurred: urls[r.id] || null }));
    },
    async contact(pid) {
      const { data, error } = await sb.rpc('get_contact', { other: pid });
      if (error) throw Error(/limit/.test(error.message) ? 'limit' : 'locked');
      return data;
    },
    async clearPhoto(pid) { return one('photos-clear', pid); },
    async interests() { return ok(await sb.from('interests').select('*')); },
    async sendInterest(id) { ok(await sb.rpc('send_interest', { other: id })); },
    async respondInterest(iid, yes) { ok(await sb.rpc('respond_interest', { iid, accept: yes })); },
    async block(id) { const me = await uid(); ok(await sb.from('blocks').upsert({ blocker: me, blocked: id })); },
    async unblock(id) { const me = await uid(); ok(await sb.from('blocks').delete().eq('blocker', me).eq('blocked', id)); },
    async myBlocks() { const me = await uid(); return ok(await sb.from('blocks').select('blocked').eq('blocker', me)).map(b => b.blocked); },
    async shortlist() { const me = await uid(); return ok(await sb.from('shortlist').select('target').eq('owner', me)).map(r => r.target); },
    async toggleShort(id) {
      const me = await uid(); const has = ok(await sb.from('shortlist').select('target').eq('owner', me).eq('target', id)).length;
      if (has) ok(await sb.from('shortlist').delete().eq('owner', me).eq('target', id)); else ok(await sb.from('shortlist').insert({ owner: me, target: id }));
      return !has;
    },
    async report(id, reason) { ok(await sb.from('reports').insert({ target: id, reason })); },
    async sendFeedback(kind, message) { ok(await sb.from('feedback').insert({ kind, message })); },
    async names(ids) {
      if (!ids.length) return {};
      const rows = ok(await sb.from('profiles').select('*').in('id', ids));
      const urls = await signedMap('photos-blurred', rows.filter(r => r.has_photo).map(r => r.id));
      return Object.fromEntries(rows.map(r => [r.id, { ...r, blurred: urls[r.id] || null }]));
    },
    async pay(utr) {
      const { error } = await sb.from('payments').insert({ utr });
      if (error) throw Error(/duplicate|unique/i.test(error.message) ? 'This transaction ID was already sent.' : error.message);
    },
    async myPayments() { const id = await uid(); return ok(await sb.from('payments').select('*').eq('user_id', id).order('created_at', { ascending: false })); },
    admin: {
      async profiles() {
        const rows = ok(await sb.from('profiles').select('*').order('created_at', { ascending: false }));
        const cs = ok(await sb.from('contacts').select('*')); const cm = Object.fromEntries(cs.map(c => [c.profile_id, c]));
        const vs = ok(await sb.from('verifications').select('*')); const vm = Object.fromEntries(vs.map(v => [v.profile_id, v]));
        const urls = await signedMap('photos-clear', rows.filter(r => r.has_photo).map(r => r.id));
        const withCard = vs.filter(v => v.has_file).map(v => v.profile_id);
        const cards = await signedMap('aadhaar', withCard, 'card.jpg');
        return rows.map(r => ({ ...r, contact: cm[r.id] || {}, photo: urls[r.id] || null, verification: vm[r.id] || null, card: cards[r.id] || null }));
      },
      async setStatus(id, status, note) { ok(await sb.from('profiles').update({ status, admin_note: note || null }).eq('id', id)); },
      async setFlag(id, field, yes) { if (!['phone_verified', 'email_verified'].includes(field)) return; ok(await sb.from('profiles').update({ [field]: !!yes }).eq('id', id)); },
      async setVerified(id, yes) {
        ok(await sb.from('profiles').update({ verified: !!yes }).eq('id', id));
        await sb.storage.from('aadhaar').remove([`${id}/card.jpg`, `${id}/selfie.jpg`]);
        ok(await sb.from('verifications').update({ has_file: false }).eq('profile_id', id));
      },
      async payments() {
        const ps = ok(await sb.from('payments').select('*').order('created_at', { ascending: false }).limit(300));
        const cs = ok(await sb.from('contacts').select('profile_id,full_name,phone')); const cm = Object.fromEntries(cs.map(c => [c.profile_id, c]));
        return ps.map(p => ({ ...p, name: cm[p.user_id]?.full_name || 'No profile yet', phone: cm[p.user_id]?.phone || '' }));
      },
      async decide(pid, approve) { ok(await sb.rpc('decide_payment', { pid, approve })); },
      async paidCount() { const { count } = await sb.from('memberships').select('user_id', { count: 'exact', head: true }).gt('paid_until', new Date().toISOString()); return count || 0; },
      async reports() {
        const rs = ok(await sb.from('reports').select('*').order('created_at', { ascending: false }).limit(200));
        const cs = ok(await sb.from('contacts').select('profile_id,full_name')); const cm = Object.fromEntries(cs.map(c => [c.profile_id, c.full_name]));
        const ps = ok(await sb.from('profiles').select('id,status')); const pm = Object.fromEntries(ps.map(p => [p.id, p.status]));
        return rs.map(r => ({ ...r, reporter_name: cm[r.reporter] || '', target_name: cm[r.target] || '', target_status: pm[r.target] || 'deleted' }));
      },
      async closeReport(rid) { ok(await sb.from('reports').update({ status: 'closed' }).eq('id', rid)); },
      async feedback() {
        const fs = ok(await sb.from('feedback').select('*').order('created_at', { ascending: false }).limit(300));
        const ps = ok(await sb.from('profiles').select('id,display_name,profile_no')); const pm = Object.fromEntries(ps.map(p => [p.id, p]));
        return fs.map(f => ({ ...f, sender_name: pm[f.user_id]?.display_name || '', sender_no: pm[f.user_id]?.profile_no }));
      },
      async feedbackDone(fid) { ok(await sb.from('feedback').update({ status: 'done' }).eq('id', fid)); },
      async views() {
        const vs = ok(await sb.from('contact_views').select('*').order('viewed_at', { ascending: false }).limit(200));
        const cs = ok(await sb.from('contacts').select('profile_id,full_name')); const cm = Object.fromEntries(cs.map(c => [c.profile_id, c.full_name]));
        return vs.map(v => ({ ...v, viewer_name: cm[v.viewer] || '', target_name: cm[v.target] || '' }));
      },
    },
  };
}

// ---------------------------------------------------------------- app state
let api, S = { user: null, admin: false, paidUntil: null, settings: {}, me: null, draft: null, filters: {}, tab: 'review' };
const paidNow = () => S.paidUntil === 'infinity' || (!!S.paidUntil && new Date(S.paidUntil) > new Date());
const paidOn = () => !!S.settings.paid_unlock;
const canSee = () => S.admin || (S.me?.status === 'approved' && (!paidOn() || paidNow()));
const planText = () => +S.settings.plan_days ? `for ${S.settings.plan_days} days` : 'one time';
const view = $('#view');
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3200); };
const fmtDate = d => d === 'infinity' ? 'always' : d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const statusText = { pending: 'Waiting for approval', approved: 'Approved and visible', rejected: 'Not approved', hidden: 'Hidden by you', confirmed: 'Confirmed' };
const pid = p => p?.profile_no ? 'RN' + (1000 + Number(p.profile_no)) : '';
const idTag = p => pid(p) ? ` <span class="pid">${pid(p)}</span>` : '';
const CONTACT_VERIFY_ON = !!CFG.CONTACT_VERIFY;
const tick = p => (p.verified ? ' <span class="badge approved" title="Aadhaar checked by the admin">Aadhaar verified</span>' : '') + (CONTACT_VERIFY_ON && p.phone_verified ? ' <span class="badge approved">Phone verified</span>' : '') + (CONTACT_VERIFY_ON && p.email_verified ? ' <span class="badge approved">Email verified</span>' : '');

async function refresh() {
  S.user = await api.user();
  if (S.user) markKnown();
  S.settings = await api.settings();
  S.admin = S.user ? await api.isAdmin() : false;
  S.paidUntil = S.user ? await api.membership() : null;
  S.me = S.user ? await api.myProfile() : null;
  S.short = new Set(S.user && !S.admin ? await api.shortlist().catch(() => []) : []);
  const name = S.settings.site_name || CFG.SITE_NAME || 'Matrimony';
  $('#brand-name').textContent = name; document.title = `${name}: Muslim Matrimony for religious, educated matches`; $('#foot-name').textContent = name;
  nav();
}
function nav() {
  const h = here();
  const links = S.user
    ? [['browse', 'Browse'], ...(S.me && !S.admin ? [['shortlist', `Shortlist${S.short?.size ? ` (${S.short.size})` : ''}`]] : []), ...(S.me ? [['interests', 'Interests']] : []), ['my', 'My profile'], ...(paidOn() ? [['membership', 'Unlock']] : []), ...(S.admin ? [['admin', 'Admin']] : []), ['logout', 'Sign out']]
    : [['browse', 'Browse'], ['join', 'Sign in / Register']];
  $('#nav').innerHTML = links.map(([k, l]) => `<a href="#${k}" class="${h === k ? 'on' : ''}">${l}</a>`).join('');
  const d = $('#demo');
  if (api.demo) {
    d.hidden = false;
    d.innerHTML = `<span>Demo: data stays in this browser. Try it as</span><button data-q="admin">Admin (you)</button><button data-q="member">A member</button><button data-q="new">New visitor</button><button data-q="reset">Reset demo</button>`;
  }
}
$('#demo').addEventListener('click', async e => {
  const q = e.target.dataset?.q; if (!q) return;
  if (q === 'reset') { await api.reset(); toast('Demo data reset'); }
  else if (q === 'new') await api.signOut();
  else await api.quick(q);
  await refresh(); go(q === 'admin' ? 'admin' : q === 'member' ? 'browse' : 'home');
});

// ---------------------------------------------------------------- views
const heartP = (x, y, s) => `M${x} ${y + s * .3}C${x} ${y - s * .2} ${x - s} ${y - s * .2} ${x - s} ${y + s * .3}C${x - s} ${y + s * .8} ${x} ${y + s * 1.1} ${x} ${y + s * 1.3}C${x} ${y + s * 1.1} ${x + s} ${y + s * .8} ${x + s} ${y + s * .3}C${x + s} ${y - s * .2} ${x} ${y - s * .2} ${x} ${y + s * .3}Z`;
const sparkP = (x, y, s) => `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`;
const bubble = (x, y) => `<rect x="${x}" y="${y}" width="34" height="22" rx="8"/><path d="M${x + 8} ${y + 22}l-2 9 9-9"/>`;
const envelope = (x, y) => `<rect x="${x}" y="${y}" width="30" height="20" rx="3"/><path d="M${x} ${y}l15 11 15-11"/>`;
// A faceless bride and groom reaching out of two phones, with gold doodles and a crescent.
const HERO_ART = `<svg viewBox="0 0 400 320" role="img" aria-label="A bride in hijab and a groom in a kufi reach out of two phones toward a heart, drawn without faces">
<g fill="none" stroke="#c2913a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".85">
  ${bubble(40, 40)}${bubble(318, 54)}${bubble(150, 92)}${envelope(14, 92)}${envelope(286, 106)}
  <path d="${heartP(250, 70, 9)}"/><path d="${heartP(48, 150, 7)}"/><path d="${heartP(352, 150, 7)}"/>
  <circle cx="132" cy="50" r="9"/><circle cx="132" cy="50" r="3"/><path d="M262 30h18M271 21v18"/>
</g>
<g fill="#c2913a"><path d="${sparkP(110, 30, 9)}"/><path d="${sparkP(300, 30, 7)}"/><path d="${sparkP(26, 180, 7)}"/><path d="${sparkP(378, 210, 8)}"/><path d="${sparkP(236, 120, 6)}"/>
  <path d="M206 34a24 24 0 1 0 0 44a18 18 0 1 1 0-44z"/></g>
<ellipse cx="200" cy="300" rx="175" ry="14" fill="#e6d3a8"/>
<path d="M62 240c-2-48 14-76 40-80c26 4 42 32 40 80z" fill="#3aa676"/>
<path d="M68 132c-4 34 10 52 34 56c24-4 38-22 34-56c-3-30-18-44-34-44s-31 14-34 44z" fill="#1f7a55"/>
<ellipse cx="102" cy="132" rx="17" ry="21" fill="#e9c6a0"/>
<path d="M132 192c22 4 36 9 50 13" stroke="#3aa676" stroke-width="15" stroke-linecap="round" fill="none"/>
<path d="M258 240c-2-48 14-76 42-80c28 4 44 32 42 80z" fill="#0f4a37"/>
<path d="M300 168v40" stroke="#c2913a" stroke-width="3"/>
<rect x="292" y="140" width="16" height="24" fill="#dcb48c"/><ellipse cx="300" cy="128" rx="18" ry="22" fill="#dcb48c"/>
<path d="M281 122c2-18 10-26 19-26s17 8 19 26z" fill="#fffbf1" stroke="#c2913a" stroke-width="2"/>
<path d="M268 192c-22 4-36 9-50 13" stroke="#0f4a37" stroke-width="15" stroke-linecap="round" fill="none"/>
<circle cx="185" cy="206" r="8" fill="#e9c6a0"/><circle cx="215" cy="206" r="8" fill="#dcb48c"/>
<path d="${heartP(200, 176, 12)}" fill="#c2913a"/>
<g><rect x="40" y="214" width="124" height="82" rx="14" fill="#24302a"/><rect x="48" y="222" width="108" height="62" rx="8" fill="#bfe0cc"/>
<rect x="236" y="214" width="124" height="82" rx="14" fill="#24302a"/><rect x="244" y="222" width="108" height="62" rx="8" fill="#bfe0cc"/>
<path d="M68 244h40M68 256h66M68 268h30M264 244h40M264 256h66M264 268h30" stroke="#7fbf9b" stroke-width="5" stroke-linecap="round"/></g>
</svg>`;

function vHome() {
  const n = esc(S.settings.site_name);
  const lastStep = paidOn()
    ? `Send an interest. When both families say yes, verified members can see the number and clear photo for ₹${esc(S.settings.price_inr)}, ${planText()}.`
    : 'Send an interest to a profile you like. When both families say yes, verified members can see each other\'s number.';
  const ribbon = paidOn()
    ? `Free to join · Contact details open for ₹${esc(S.settings.price_inr)}, ${planText()}`
    : 'A free community platform · No fees, no hidden costs';
  const cta = S.user ? `<a class="btn gold" href="#${S.me ? 'browse' : 'create'}">${S.me ? 'Browse profiles' : 'Add your biodata'}</a>` : `<a class="btn gold" href="#join">Add your biodata, free</a>`;
  view.innerHTML = `
  <div class="ribbon">${ribbon}</div>
  <section class="hero"><div>
    <h1>Practising and educated: find a rishta that is both</h1>
    <p>${n} is not just another matrimony app. It is a community network for families looking for a match with strong deen and a good education. We are starting with students and graduates of Jamia Millia Islamia and Aligarh Muslim University (AMU), and will grow to other campuses.</p>
    <div class="row">${cta}<a class="btn ghost" href="#browse">See profiles</a></div>${S.me ? '' : '<p class="hint" style="margin-top:8px">Adding your biodata takes about 5 minutes.</p>'}
  </div><div class="art">${HERO_ART}<p class="hand">Deen bhi, taleem bhi</p></div></section>
  <h2>Why we are building ${n}</h2>
  <div class="steps why">
    <div class="step"><h3>The problem</h3><p>On big matrimony apps, it is hard to find someone who is both religious and well educated. Profiles are endless, and it is hard to know which ones are real.</p></div>
    <div class="step"><h3>Our answer</h3><p>A network that grows through campuses and their alumni, so families meet people from circles they know. Members can get a free Aadhaar verified badge, so families can see who is genuine.</p></div>
    <div class="step"><h3>Free for the community</h3><p>${paidOn() ? `Joining and browsing are free. The only charge is the one-time ₹${esc(S.settings.price_inr)} contact unlock, shown before you pay.` : 'No fees and no hidden costs. Add your biodata, browse and connect for free.'}</p></div>
  </div>
  <details class="rules-box" open>
    <summary><span class="h">Safety rules</span><span class="hint">Tap to hide or show</span></summary>
    <p class="hint">These rules keep every family's number and photos safe.</p>
    ${rulesList()}
  </details>
  <h2>How it works</h2>
  <div class="steps">
    <div class="step"><b>1</b><h3>Fill in the biodata</h3><p>A short form with the usual biodata details and a photo. Add Aadhaar if you want a verified badge.</p></div>
    <div class="step"><b>2</b><h3>Get Aadhaar verified</h3><p>Upload your Aadhaar card for the free Aadhaar verified badge. Only verified members can see phone numbers.</p></div>
    <div class="step"><b>3</b><h3>Send interest, then talk</h3><p>${lastStep}</p></div>
  </div>
  <p class="hint">${n} is an independent community platform and is not affiliated with any university.</p>`;
}

const HUMAN_KEY = LIVE ? (CFG.TURNSTILE_SITE_KEY || '') : '';
let tsLoad = null;
function humanCheck(sel) {
  tsLoad = tsLoad || new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true; sc.onload = () => res(window.turnstile); sc.onerror = () => { tsLoad = null; rej(Error('load')); }; document.head.appendChild(sc); });
  return tsLoad.then(ts => { const el = $(sel); if (!el) return null; let t = ''; const id = ts.render(el, { sitekey: HUMAN_KEY, theme: 'light', callback: v => { t = v; }, 'expired-callback': () => { t = ''; }, 'error-callback': () => { t = ''; } }); return { token: () => t || ts.getResponse(id) || '', reset: () => { t = ''; ts.reset(id); } }; })
    .catch(() => { const el = $(sel); if (el) el.innerHTML = '<p class="hint">The "I am human" check could not load. Check your internet and reopen this page.</p>'; return null; });
}
const KNOWN = 'rn-has-account';
function knownHere() { try { return localStorage.getItem(KNOWN) === '1'; } catch { return false; } }
function markKnown() { try { localStorage.setItem(KNOWN, '1'); } catch {} }
function vJoin(mode = 'up', note = '', email = '') {
  if (S.user) { go(S.me ? 'browse' : 'create'); return; }
  if (!email && S.prefill) { email = S.prefill; S.prefill = ''; }
  if (mode === 'smart') mode = 'in';
  view.innerHTML = `<div class="narrow panel">
    <div class="authtabs" role="tablist"><a href="#login" role="tab" aria-selected="${mode !== 'up'}" class="${mode !== 'up' ? 'on' : ''}">Sign in</a><a href="#signup" role="tab" aria-selected="${mode === 'up'}" class="${mode === 'up' ? 'on' : ''}">Register</a></div>
    <h2>${mode === 'up' ? 'Register (create a free account)' : 'Sign in'}</h2>
    ${mode === 'up' ? '<p class="hint">New to Rishtanama? Create your account here. It is free.</p>' : '<div class="firsttime"><b>First time here?</b> Please register and add your biodata first. It is free and takes about 5 minutes. <a class="btn small gold" href="#signup">Register</a></div>'}
    <form id="auth">
      ${note ? `<p class="hint" id="a-note" style="color:var(--green,#0b6b4f)">${esc(note)}</p>` : ''}
      <label for="a-email">Email</label><input id="a-email" type="email" autocomplete="email" value="${esc(email)}" required>
      <div style="height:12px"></div>
      <label for="a-pass">Password</label><input id="a-pass" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" minlength="6" required>
      <label class="check" style="margin-top:8px"><input type="checkbox" id="a-show"> Show password</label>
      <p class="hint">${mode === 'up' ? 'At least 6 characters.' : ''}</p>
      ${mode === 'up' ? '<div aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><label for="a-site">Leave this empty</label><input id="a-site" tabindex="-1" autocomplete="off"></div>' : ''}
      ${HUMAN_KEY ? '<div id="a-human" style="margin:12px 0;min-height:65px"></div>' : ''}
      <p class="err" id="a-err"></p>
      <button type="submit" style="width:100%">${mode === 'up' ? 'Register' : 'Sign in'}</button>
    </form>
    <p class="hint" style="margin-top:14px">${mode === 'up' ? 'Already registered? <a href="#login">Sign in</a>' : '<a href="#forgot">Forgot password?</a><br>New here? <a href="#signup">Register</a>'}</p>
    ${api.demo ? '<p class="hint">Demo logins: admin@demo or member@demo, password demo1234.</p>' : ''}
  </div>`;
  const shownAt = Date.now();
  $('#a-show').addEventListener('change', e => { $('#a-pass').type = e.target.checked ? 'text' : 'password'; });
  let human = null; if (HUMAN_KEY) humanCheck('#a-human').then(h => { human = h; });
  $('#auth').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('#auth button'); b.disabled = true; $('#a-err').textContent = '';
    const em = $('#a-email').value, pw = $('#a-pass').value; $('#a-pass').type = 'password'; $('#a-show').checked = false;
    if (mode === 'up') {
      const trap = $('#a-site'); if (trap && trap.value) { await new Promise(r => setTimeout(r, 1500)); $('#a-err').textContent = 'Something went wrong. Please try again later.'; b.disabled = false; return; }
      if (Date.now() - shownAt < 2500) { $('#a-err').textContent = 'That was very fast. Please check your email and password, then tap Create account again.'; b.disabled = false; return; }
    }
    let tok = null;
    if (HUMAN_KEY) { tok = human && human.token(); if (!tok) { $('#a-err').textContent = human ? 'Please finish the "I am human" check above, then try again.' : 'The "I am human" check is still loading. Wait a moment and try again.'; b.disabled = false; return; } }
    try { mode === 'up' ? await api.signUp(em, pw, tok) : await api.signIn(em, pw, tok); markKnown(); await refresh(); go(S.me ? 'browse' : 'create'); }
    catch (err) {
      if (mode === 'up' && /already/i.test(err.message || '')) { markKnown(); history.replaceState(null, '', '#login'); CUR = 'login'; vJoin('in', 'This email already has an account. Please sign in.', em); setTimeout(() => { const pp = $('#a-pass'); if (pp) pp.focus(); }); return; }
      if (mode === 'in' && /invalid login|wrong|credentials/i.test(err.message || '')) { $('#a-err').innerHTML = 'This email and password did not match any account. <b>First time here?</b> <a href="#signup" id="a-reg">Register first</a>. Already registered? Check your password or use Forgot password.'; S.prefill = em; b.disabled = false; if (human) human.reset(); return; }
      $('#a-err').textContent = /captcha/i.test(err.message || '') ? 'The "I am human" check did not go through. Please do it again.' : err.message; b.disabled = false; if (human) human.reset();
    }
  });
}

function vForgot() {
  if (S.user && !RECOVERY_LINK) { go('my'); return; }
  view.innerHTML = `<div class="narrow panel">
    <h2>Forgot password</h2>
    ${LINK_ERROR ? '<p class="err">That reset link has expired or was already used. Please ask for a new one below.</p>' : ''}
    <p class="hint">Enter the email you signed up with. We will email you a link to set a new password.</p>
    <form id="fg">
      <label for="fg-email">Email</label><input id="fg-email" type="email" autocomplete="email" required>
      ${HUMAN_KEY ? '<div id="fg-human" style="margin:12px 0;min-height:65px"></div>' : ''}
      <p class="err" id="fg-err"></p>
      <button type="submit" style="width:100%;margin-top:10px">Send reset link</button>
    </form>
    <p class="hint" style="margin-top:14px"><a href="#login">Back to Sign in</a></p>
  </div>`;
  let human = null; if (HUMAN_KEY) humanCheck('#fg-human').then(h => { human = h; });
  $('#fg').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('#fg button'), er = $('#fg-err'), em = $('#fg-email').value.trim();
    if (!em.includes('@')) { er.textContent = 'Please enter your email.'; return; }
    let tok = null;
    if (HUMAN_KEY) { tok = human && human.token(); if (!tok) { er.textContent = human ? 'Please finish the "I am human" check above, then try again.' : 'The "I am human" check is still loading. Wait a moment and try again.'; return; } }
    b.disabled = true; er.textContent = '';
    try {
      await api.resetPassword(em, tok);
      view.innerHTML = `<div class="narrow panel"><h2>Check your email</h2><p>If an account exists for <b>${esc(em)}</b>, a reset link is on its way. Open it on this phone and set a new password.</p><p class="hint">Nothing after a few minutes? Check your spam folder, or tap Help at the bottom of the page and we will reset it for you.</p><a class="btn ghost" href="#login">Back to Sign in</a></div>`;
    } catch (x) {
      const m = String(x.code || '') + ' ' + String(x.message || '');
      er.innerHTML = /not_authorized|not authorized|rate limit|429/i.test(m) ? 'We could not send the email just now. Tap <button class="linkbtn" data-help="1" type="button">Help</button> and we will reset it for you.' : /captcha/i.test(m) ? 'The "I am human" check did not go through. Please do it again.' : esc(x.message || 'Could not send. Please try again.');
      b.disabled = false; if (human) human.reset();
    }
  });
}
function vNewPass() {
  if (!S.user) { view.innerHTML = `<div class="narrow panel"><h2>Link expired</h2><p>This reset link has expired or was already used.</p><a class="btn gold" href="#forgot">Get a new link</a></div>`; return; }
  view.innerHTML = `<div class="narrow panel"><h2>Set a new password</h2>
    <form id="pwf" class="form" style="grid-template-columns:1fr" novalidate>
      <div><label for="pw1">New password</label><input id="pw1" type="password" autocomplete="new-password" minlength="6"></div>
      <div><label for="pw2">Type it again</label><input id="pw2" type="password" autocomplete="new-password" minlength="6"></div>
      <label class="check"><input type="checkbox" id="pw-show"> Show password</label>
      <p class="err" id="pw-err"></p>
      <button type="submit">Save new password</button>
    </form></div>`;
  $('#pw-show').onchange = e => { $('#pw1').type = $('#pw2').type = e.target.checked ? 'text' : 'password'; };
  $('#pwf').onsubmit = async e => {
    e.preventDefault(); const a = $('#pw1').value, b2 = $('#pw2').value, er = $('#pw-err');
    if (a.length < 6) { er.textContent = 'Use at least 6 characters.'; return; }
    if (a !== b2) { er.textContent = 'The two passwords are different. Please type them again.'; return; }
    try { await api.changePassword(a); markKnown(); toast('Password changed'); go(S.me ? 'browse' : 'create'); }
    catch (x) { er.textContent = x.message || 'Could not change the password. Please try again.'; }
  };
}
function fieldHtml(f, v) {
  if (f.sec) return `<div class="sec">${f.sec}</div>${f.note ? `<p class="hint wide" style="margin-top:-6px">${f.note}</p>` : ''}`;
  const id = 'f-' + f.k, req = f.req ? ' required' : '', val = esc(v ?? '');
  let input;
  if (f.t === 'select') input = `<select id="${id}"${req}><option value="">Choose</option>${f.o.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}"${String(v ?? '') === ov ? ' selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
  else if (f.t === 'height') { const near = v ? HEIGHTS.reduce((a, b) => Math.abs(b.v - v) < Math.abs(a.v - v) ? b : a).v : ''; input = `<select id="${id}"><option value="">Choose</option>${HEIGHTS.map(h => `<option value="${h.v}"${h.v === near ? ' selected' : ''}>${h.l}</option>`).join('')}</select>`; }
  else if (f.t === 'age') input = `<input id="${id}" type="number" inputmode="numeric" min="18" max="70" value="${val}">`;
  else if (f.t === 'area') input = `<textarea id="${id}"${req}>${val}</textarea>`;
  else if (f.t === 'college') input = `<input id="${id}" list="college-list" value="${val}" autocomplete="off"><datalist id="college-list">${COLLEGES.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`;
  else input = `<input id="${id}" type="${f.t || 'text'}"${f.t === 'number' ? ' inputmode="numeric" min="1950" max="' + (YEAR - 18) + '"' : ''} value="${val}"${req}>`;
  const extra = f.k === 'income' ? `<label class="check" style="margin-top:6px"><input type="checkbox" id="f-income_private"${FORM_FLAGS.income_private ? ' checked' : ''}> Keep my income private (families see "Kept private")</label>`
    : f.k === 'community' ? `<label class="check" style="margin-top:6px"><input type="checkbox" id="f-caste_no_bar"${FORM_FLAGS.caste_no_bar ? ' checked' : ''}> Caste no bar (open to all communities)</label>` : '';
  return `<div class="${f.wide ? 'wide' : ''}"><label for="${id}">${f.l}${f.req ? ' *' : ''}</label>${input}${extra}${f.hint ? `<p class="hint">${f.hint}</p>` : ''}</div>`;
}
let FORM_FLAGS = {};
function readForm() {
  const v = {};
  FIELDS.filter(f => f.k).forEach(f => { const e = $('#f-' + f.k); if (e) v[f.k] = e.value.trim(); });
  v.income_private = !!$('#f-income_private')?.checked; v.caste_no_bar = !!$('#f-caste_no_bar')?.checked;
  return v;
}
function vCreate() {
  if (!S.user) { go('join'); return; }
  const cur = S.draft || (S.me ? { ...S.me, ...S.me.contact, income: S.me.contact?.income || S.me.income } : null);
  FORM_FLAGS = { income_private: !!cur?.income_private, caste_no_bar: !!cur?.caste_no_bar };
  const vf = S.me?.verification;
  S.photo = null; S.card = null;
  view.innerHTML = `<div class="narrow" style="max-width:820px">
    <h2>${S.me ? 'Edit your profile' : 'Add your biodata'}</h2>
    <p class="hint">${S.me ? 'Every field with * is needed.' : 'You need to fill this to see other profiles. Every field is needed, and it takes about 5 minutes. You can hide or show your profile from Browse any time later, from My profile.'}</p>
    <form id="pf" class="form" style="margin-top:12px" novalidate>
      ${FIELDS.map(f => fieldHtml(f, cur?.[f.k])).join('')}
      <div class="sec">Photo</div>
      <div class="wide"><label for="f-photo">Profile photo ${S.me?.has_photo ? '(leave empty to keep the current one)' : ''}</label>
        <input id="f-photo" type="file" accept="image/*"><p class="hint">${paidOn() ? 'Families see it blurred until they unlock.' : 'Families see it blurred until their own profile is approved.'}</p>
        <div class="thumbs" id="photo-prev" style="justify-content:flex-start">${S.me?.photo ? `<img src="${esc(S.me.photo)}" alt="Current photo">` : ''}</div></div>
      <div class="sec">Aadhaar verified badge (optional)</div>
      <div class="wide aadhaar-box">
        ${S.me?.verified ? '<p><span class="badge approved">Aadhaar verified</span> Your Aadhaar was checked. Nothing more is needed.</p>' : vf?.has_file ? '<p class="hint">Your Aadhaar is with the admin for checking. You can send it again below if needed.</p>' : ''}
        <h3 style="margin:0 0 6px">Upload your Aadhaar card</h3>
        <p>Add a photo of your Aadhaar card to get the Aadhaar verified badge. Only verified members can see phone numbers.</p>
        <p class="hint"><b>Tip:</b> a masked Aadhaar is better, because it hides all but the last 4 digits. You can download it free from the myAadhaar website. A normal Aadhaar card is also fine.</p>
        <p class="hint">Only the admin sees it, and it is deleted as soon as it is checked.</p>
        <div class="form" style="margin-top:8px">
          <div><label for="v-card">Aadhaar card (photo or screenshot)</label><input id="v-card" type="file" accept="image/*"></div>
        </div>
        <label class="check"><input type="checkbox" id="v-ok"> I agree the admin may see this card only to verify the profile.</label>
      </div>
      <div class="sec">Consent</div>
      <div class="wide">
        <label class="check"><input type="checkbox" id="c1"> The person in this profile agrees to be listed on this site.</label>
        <label class="check"><input type="checkbox" id="c3"> The bride is at least 18 and the groom at least 21.</label>
      </div>
      <p class="err wide" id="pf-err"></p>
      <div class="wide row"><button type="submit" id="pf-save">Send for approval</button><a class="btn ghost" href="#my">Cancel</a></div>
    </form></div>`;
  $('#f-dob').addEventListener('change', e => { if (e.target.value) $('#f-birth_year').value = e.target.value.slice(0, 4); });
  $('#pf').addEventListener('input', e => { if (e.target.id?.startsWith('v-')) return; S.draft = readForm(); window.claude?.hot?.snapshot?.(() => ({ draft: S.draft })); });
  if (S.focus) { const el = document.getElementById(S.focus); S.focus = null; if (el) setTimeout(() => { if (el.scrollIntoView) el.scrollIntoView({ block: 'center' }); try { el.focus({ preventScroll: true }); } catch {} }, 60); }
  $('#f-photo').onchange = async e => { const f = e.target.files[0]; if (!f) return; const pair = await photoPair(f).catch(() => null); if (!pair) return toast('That photo could not be opened.');
    S.photo = pair; $('#photo-prev').innerHTML = `<img src="${await blobToUrl(pair.clear)}" alt="Clear photo"><img src="${await blobToUrl(pair.blur)}" alt="Blurred photo members see">`; };
  const shrink = async (f, key) => { if (!f) { S[key] = null; return; } try { S[key] = await scaled(await loadImg(f), 1400, 0.85); } catch { S[key] = null; toast('That picture could not be opened.'); } };
  $('#v-card').onchange = e => shrink(e.target.files[0], 'card');
  $('#pf').addEventListener('submit', saveProfile);
}
async function saveProfile(e) {
  e.preventDefault(); const err = $('#pf-err'); err.textContent = '';
  const v = readForm();
  const miss = FIELDS.filter(f => f.req && !v[f.k]).map(f => f.l);
  if (miss.length) { err.textContent = 'Please fill: ' + miss.join(', '); return; }
  const by = Number(v.birth_year);
  if (!(by > 1940 && by <= YEAR - 18)) { err.textContent = 'Please check the birth year.'; return; }
  const leaks = contactInText(v);
  if (leaks.length) { err.textContent = `Please remove phone numbers, emails and links from: ${leaks.join(', ')}. Families see contact details only after both sides accept an interest.`; return; }
  if (!$('#c1').checked || !$('#c3').checked) { err.textContent = 'Please tick both consent boxes.'; return; }
  let aadhaar = null;
  if (S.card) {
    if (!$('#v-ok').checked) { err.textContent = 'Please tick the box to let the admin see the Aadhaar.'; return; }
    aadhaar = { last4: null, card: S.card };
  }
  if (!S.photo && !S.me?.has_photo && !err.dataset.warned) {
    err.dataset.warned = '1'; err.textContent = 'No photo added. Profiles with a photo get more replies. Press Send again to continue without one.'; return;
  }
  const pub = {}, priv = {};
  PUB.forEach(k => pub[k] = v[k] || null); PRIV.forEach(k => priv[k] = v[k] || null);
  pub.birth_year = by; pub.height_cm = v.height_cm ? Number(v.height_cm) : null;
  pub.partner = null;
  pub.income_private = !!v.income_private; pub.caste_no_bar = !!v.caste_no_bar;
  priv.income = v.income || null; if (pub.income_private) pub.income = null;
  const b = $('#pf-save'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Saving…';
  try { await api.saveProfile(pub, priv, S.photo || null, aadhaar); S.photo = S.card = null; S.draft = null; await refresh(); S.justSent = true; toast('Sent for approval'); go('my'); }
  catch (x) { err.textContent = x.message; b.disabled = false; b.textContent = 'Send for approval'; }
}

// Stops phone numbers, emails and links being typed into the public boxes
const CONTACT_RE = /(\d[\s\-().+]*){7,}|[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\/|www\.|wa\.me|t\.me|instagram\.com|\binsta(gram)?\s*(id|:)|\bfb\.com/i;
const PUB_TEXT = ['display_name', 'community', 'education', 'college', 'profession', 'income', 'city', 'state', 'native_place', 'family', 'about', 'preferences', 'brothers', 'sisters'];
function contactInText(v) { return PUB_TEXT.filter(k => v[k] && CONTACT_RE.test(String(v[k]))).map(k => LABEL[k] || k); }
// How well profile p fits my partner expectations, as a percent (null if I set none)
const PG_RE = /\b(m\.?\s?(sc|a|com|tech|ba|ca|ed|pharm|phil|s|d)|mba|mca|md|ms|phd|ph\.?d|llm|mds|post\s?grad)/i;
const GRAD_RE = /\b(b\.?\s?(sc|a|com|tech|e|ed|pharm|ba|ca|ds|ams|ums|hms)|mbbs|bds|llb|grad|degree|alim|engineer)/i;
function eduLevel(t) { t = String(t || ''); return PG_RE.test(t) ? 2 : GRAD_RE.test(t) ? 1 : 0; }
const SKIP = new Set(('and the with from for who should must any also good nice family partner like looking prefer preferred want wanted age aged years year yrs ideally someone person girl boy bride groom '
  + 'educated religious practising practicing deendar pious kind caring understanding respectful honest homely loving simple well settled working job city state '
  + 'or aur ho wali wala wale ki ka ke se hona chahiye mein ya bhi koi ek acha achha achi achhi').split(' '));
// How well profile p fits what I wrote in "What are you looking for in a partner?", as a percent (null if I wrote nothing).
// It is a rough guide: it checks an age range like "24 to 30", education words, "never married", and the other words I wrote.
function matchPct(p, me = S.me) {
  const t = String(me?.preferences || '').toLowerCase(); if (!t.trim()) return null;
  let have = 0, got = 0; const add = (ok, wt = 1) => { have += wt; if (ok) got += wt; };
  const ages = t.match(/(\d{2})\s*(?:-|–|to|se|and)\s*(\d{2})/);
  if (ages) { const a = ageOf(p), lo = Math.min(+ages[1], +ages[2]), hi = Math.max(+ages[1], +ages[2]); add(!!a && a >= lo && a <= hi, 2); }
  if (/post\s?grad|\bpg\b|master/.test(t)) add(eduLevel(p.education) >= 2, 1.5);
  else if (/grad|degree|educated/.test(t)) add(eduLevel(p.education) >= 1, 1.5);
  if (/never\s*married|unmarried|first\s*marriage/.test(t)) add(p.marital_status === 'Never married');
  const hay = searchHay(p);
  // Each comma-separated part counts once, and words joined by "or" are alternatives ("Delhi or Hyderabad").
  t.replace(/(\d{2})\s*(?:-|–|to|se|and)\s*(\d{2})/g, ' ').replace(/post\s?graduate|graduate|never\s*married|unmarried|first\s*marriage/g, ' ')
    .split(/[,.;\n]|\band\b|\baur\b/).forEach(part => {
      const words = part.split(/[^a-z\u0900-\u097f]+/).filter(w => w.length >= 3 && !SKIP.has(w) && w !== 'or');
      if (words.length) add(words.some(w => hay.includes(norm(w))));
    });
  return have ? Math.round(got / have * 100) : null;
}
// Keyword search: every word must appear somewhere, ignoring case, dots and spaces (so "btech" finds "B.Tech")
const norm = t => String(t ?? '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, '');
function searchHay(p) {
  return norm([p.display_name, p.gender === 'female' ? 'bride' : p.gender === 'male' ? 'groom' : '', ageOf(p), heightLabel(p.height_cm), p.marital_status, p.religion, p.community,
    p.education, p.college, p.profession, p.income, p.city, p.state, p.native_place, p.family, p.about, p.preferences, pid(p), p.maslak, p.mother_tongue].join(' | '));
}
function matchesQuery(p, q) {
  const words = String(q || '').toLowerCase().split(/[\s,]+/).map(norm).filter(Boolean);
  if (!words.length) return true;
  const hay = searchHay(p); return words.every(x => hay.includes(x));
}
function cardHtml(p) {
  const a = ageOf(p), on = S.short?.has(p.id);
  return `<div class="cwrap"><button class="card" data-id="${esc(p.id)}">
    ${p.blurred ? `<img class="ph" src="${esc(p.blurred)}" alt="Blurred photo of ${esc(p.display_name)}" loading="lazy">` : `<span class="ph"></span>`}
    <span class="tx"><span class="nm">${esc(p.display_name)}${a ? `, ${a}` : ''}</span>${idTag(p)}${tick(p)}${p.match != null ? ` <span class="match${p.match >= 75 ? ' hi' : ''}">${p.match}% match</span>` : ''}<br>
    <span class="mt">${esc([heightLabel(p.height_cm), p.city, p.maslak && p.maslak !== 'Prefer not to say' ? p.maslak : ''].filter(Boolean).join(' · '))}</span><br>
    <span class="mt">${esc([p.profession, p.education].filter(Boolean).join(' · '))}</span>${p.college ? `<br><span class="mt">${esc(p.college)}</span>` : ''}</span></button>
    ${S.user && !S.admin ? `<button class="heart${on ? ' on' : ''}" data-heart="${esc(p.id)}" aria-pressed="${!!on}" aria-label="${on ? 'Remove from shortlist' : 'Add to shortlist'}">${HEART}</button>` : ''}</div>`;
}
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/></svg>';
async function heartClick(btn) {
  const id = btn.dataset.heart;
  try {
    const on = await api.toggleShort(id); if (on) S.short.add(id); else S.short.delete(id);
    [...document.querySelectorAll('[data-heart]')].filter(b => b.dataset.heart === id).forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Remove from shortlist' : 'Add to shortlist'); const t = b.querySelector('.ht'); if (t) t.textContent = on ? 'Shortlisted' : 'Shortlist'; });
    toast(on ? 'Added to your shortlist' : 'Removed from your shortlist'); nav();
  } catch (x) { toast(x.message); }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-heart]'); if (b) { e.preventDefault(); e.stopPropagation(); heartClick(b); } }, true);
function lockNote() {
  if (S.admin) return '';
  if (S.me?.status === 'approved' && S.me?.verified && canSee()) return '<div class="note">Like a profile? Send an interest. Phone numbers and clear photos open only when both sides accept.</div>';
  if (S.me?.status !== 'approved') return `<div class="note">Photos are blurred and phone numbers are hidden until your own profile is approved. <a href="#my">See your profile status</a>.</div>`;
  if (!S.me?.verified) return `<div class="note">Send interests to profiles you like. Phone numbers show only to verified members, after both sides accept. <a href="#create">Get the verified badge</a> (free).</div>`;
  return `<div class="note">Photos are blurred and phone numbers are hidden. <a href="#membership">Unlock them for ₹${esc(S.settings.price_inr)}</a>, ${planText()}.</div>`;
}
async function vBrowse() {
  if (!S.user) {
    view.innerHTML = `<div class="narrow panel"><h2>Sign in to see profiles</h2><p>To see other profiles, every family first adds their own biodata. It is free and takes about 5 minutes.</p><p class="hint">After it is approved, you can hide or show your profile from Browse any time, from My profile.</p><div class="row">${knownHere() ? '<a class="btn gold" href="#login">Sign in</a><a class="btn ghost" href="#signup">Create account</a>' : '<a class="btn gold" href="#signup">Create account</a><a class="btn ghost" href="#login">Sign in</a>'}</div></div>`;
    return;
  }
  view.innerHTML = '<p class="loading">Loading profiles…</p>';
  let all;
  try { all = await api.browse(); }
  catch (x) {
    if (x.message !== 'noprofile') throw x;
    view.innerHTML = `<div class="narrow panel"><h2>Add your biodata first</h2><p>Filling your biodata is needed to see other profiles. It is free and takes about 5 minutes.</p><p class="hint">After it is approved, you can hide or show your profile from Browse any time, from My profile.</p><a class="btn gold" href="#create">Add your biodata</a></div>`;
    return;
  }
  const F = S.filters;
  if (F.g === undefined) F.g = S.me ? (S.me.gender === 'male' ? 'female' : 'male') : '';
  F.ms = F.ms || []; F.sort = F.sort || (S.me?.preferences ? 'match' : 'new');
  const MS = ['Never married', 'Divorced', 'Widowed', 'Awaiting divorce'];
  const hOpt = (id, val, first) => `<select id="${id}"><option value="">${first}</option>${HEIGHTS.map(h => `<option value="${h.v}"${+val === h.v ? ' selected' : ''}>${h.l}</option>`).join('')}</select>`;
  view.innerHTML = `${lockNote()}
    <div class="bbar">
      <input id="fl-q" type="search" aria-label="Search profiles" placeholder="Search city, degree, job, or a profile ID like RN1024" value="${esc(F.q || '')}">
      <button class="ghost" id="fl-open" aria-expanded="false"><span>Filters</span> <b id="fl-n"></b></button>
      <select id="fl-sort" aria-label="Sort">
        <option value="new">Newest first</option>${S.me?.preferences ? '<option value="match">Best match</option>' : ''}
        <option value="age_lo">Age: youngest first</option><option value="age_hi">Age: oldest first</option></select>
    </div>
    <div class="filters fpanel" id="fl-panel" hidden>
      <div class="fh"><h3>Filters</h3><button class="small ghost" id="fl-clear" type="button">Clear all</button></div>
      <fieldset><legend>Looking for</legend>
        <div class="seg"><label><input type="radio" name="fl-g" value="female"${F.g === 'female' ? ' checked' : ''}> Bride</label><label><input type="radio" name="fl-g" value="male"${F.g === 'male' ? ' checked' : ''}> Groom</label><label><input type="radio" name="fl-g" value=""${!F.g ? ' checked' : ''}> Both</label></div>
        <select id="fl-g" hidden><option value="">Everyone</option><option value="female">Brides</option><option value="male">Grooms</option></select></fieldset>
      <fieldset><legend>Age</legend><div class="two"><input id="fl-a1" type="number" inputmode="numeric" placeholder="From" aria-label="Age from" value="${esc(F.a1 || '')}"><input id="fl-a2" type="number" inputmode="numeric" placeholder="To" aria-label="Age to" value="${esc(F.a2 || '')}"></div></fieldset>
      <fieldset><legend>Height</legend><div class="two">${hOpt('fl-h1', F.h1, 'Any, from')}${hOpt('fl-h2', F.h2, 'Any, up to')}</div></fieldset>
      <fieldset><legend>Marital status</legend><div class="chips">${MS.map(m => `<label><input type="checkbox" name="fl-ms" value="${esc(m)}"${F.ms.includes(m) ? ' checked' : ''}> ${esc(m)}</label>`).join('')}</div></fieldset>
      <fieldset><legend>Education</legend><select id="fl-edu"><option value="">Any</option><option value="grad"${F.edu === 'grad' ? ' selected' : ''}>Graduate or above</option><option value="pg"${F.edu === 'pg' ? ' selected' : ''}>Postgraduate or above</option></select></fieldset>
      <fieldset><legend>City or state</legend><input id="fl-place" placeholder="For example Delhi, Telangana" value="${esc(F.place || '')}"></fieldset>
      <fieldset><legend>Community or sect</legend><input id="fl-comm" placeholder="For example Sunni" value="${esc(F.comm || '')}"></fieldset>
      <fieldset><legend>Sect or maslak</legend><select id="fl-maslak"><option value="">Any</option>${['Sunni', 'Sunni, Deobandi', 'Sunni, Barelvi', 'Ahl-e-Hadith', 'Shia', 'Other'].map(o => `<option${F.maslak === o ? ' selected' : ''}>${o}</option>`).join('')}</select></fieldset>
      <fieldset><legend>Namaz</legend><select id="fl-namaz"><option value="">Any</option>${['Five times a day', 'Mostly', 'Sometimes'].map(o => `<option${F.namaz === o ? ' selected' : ''}>${o}</option>`).join('')}</select></fieldset>
      <fieldset><legend>Mother tongue</legend><select id="fl-tongue"><option value="">Any</option>${['Urdu', 'Hindi', 'Telugu', 'Marathi', 'Bengali', 'Gujarati', 'Kannada', 'Tamil', 'Malayalam', 'Other'].map(o => `<option${F.tongue === o ? ' selected' : ''}>${o}</option>`).join('')}</select></fieldset>
      <fieldset><legend>Job or business</legend><input id="fl-job" placeholder="For example doctor, teacher" value="${esc(F.job || '')}"></fieldset>
      <fieldset><legend>More</legend>
        <label class="check"><input type="checkbox" id="fl-v"${F.v ? ' checked' : ''}> Aadhaar verified only</label>
        <label class="check"><input type="checkbox" id="fl-ph"${F.ph ? ' checked' : ''}> With photo only</label>
        ${S.me?.preferences ? `<label class="check"><input type="checkbox" id="fl-m"${F.m ? ' checked' : ''}> Match my preferences (50% or more)</label>` : `<p class="hint"><a href="#create">Write what you look for in a partner</a> to see a match % on each profile.</p>`}
      </fieldset>
      <button id="fl-done" type="button" class="gold">Show profiles</button>
    </div>
    <div class="fchips" id="fl-chips"></div>
    <p class="hint"><span id="count"></span> · <button class="linkbtn" data-rules="1">Safety rules</button></p><div class="grid" id="cards"></div>`;
  $('#fl-g').value = F.g; $('#fl-sort').value = F.sort;
  const has = (t, w) => String(t || '').toLowerCase().includes(String(w).trim().toLowerCase());
  const read = () => {
    const r = view.querySelector('input[name="fl-g"]:checked'); if (r && r.dataset.touched) $('#fl-g').value = r.value;
    F.g = $('#fl-g').value; F.a1 = $('#fl-a1').value; F.a2 = $('#fl-a2').value; F.h1 = $('#fl-h1').value; F.h2 = $('#fl-h2').value;
    F.ms = [...view.querySelectorAll('input[name="fl-ms"]:checked')].map(x => x.value); F.edu = $('#fl-edu').value;
    F.place = $('#fl-place').value.trim(); F.maslak = $('#fl-maslak').value; F.namaz = $('#fl-namaz').value; F.tongue = $('#fl-tongue').value; F.comm = $('#fl-comm').value.trim(); F.job = $('#fl-job').value.trim();
    F.q = $('#fl-q').value.trim(); F.v = $('#fl-v').checked; F.ph = $('#fl-ph').checked; F.m = !!$('#fl-m')?.checked; F.sort = $('#fl-sort').value;
  };
  const chips = () => [
    F.g && ['g', F.g === 'female' ? 'Brides' : 'Grooms'], (F.a1 || F.a2) && ['a', `Age ${F.a1 || 18} to ${F.a2 || 'any'}`],
    (F.h1 || F.h2) && ['h', `Height ${F.h1 ? heightLabel(+F.h1) : 'any'} to ${F.h2 ? heightLabel(+F.h2) : 'any'}`],
    F.ms.length && ['ms', F.ms.join(', ')], F.edu && ['edu', F.edu === 'pg' ? 'Postgraduate+' : 'Graduate+'],
    F.place && ['place', F.place], F.maslak && ['maslak', F.maslak], F.namaz && ['namaz', 'Namaz: ' + F.namaz], F.tongue && ['tongue', F.tongue], F.comm && ['comm', F.comm], F.job && ['job', F.job],
    F.v && ['v', 'Aadhaar verified'], F.ph && ['ph', 'With photo'], F.m && ['m', 'Match 50%+'],
  ].filter(Boolean);
  const draw = () => {
    read();
    all.forEach(p => { p.match = matchPct(p); });
    const places = F.place ? F.place.split(',').map(x => x.trim()).filter(Boolean) : [];
    let list = all.filter(p => (!F.g || p.gender === F.g) && (!F.a1 || ageOf(p) >= +F.a1) && (!F.a2 || ageOf(p) <= +F.a2)
      && (!F.h1 || (p.height_cm && p.height_cm >= +F.h1)) && (!F.h2 || (p.height_cm && p.height_cm <= +F.h2))
      && (!F.ms.length || F.ms.includes(p.marital_status)) && (!F.edu || eduLevel(p.education) >= (F.edu === 'pg' ? 2 : 1))
      && (!places.length || places.some(x => has([p.city, p.state, p.native_place].join(' '), x))) && (!F.maslak || p.maslak === F.maslak || (F.maslak === 'Sunni' && String(p.maslak || '').startsWith('Sunni'))) && (!F.namaz || p.namaz === F.namaz) && (!F.tongue || p.mother_tongue === F.tongue) && (!F.comm || has(p.community, F.comm)) && (!F.job || has(p.profession, F.job))
      && (!F.v || p.verified) && (!F.ph || p.has_photo) && (!F.m || (p.match ?? 0) >= 50) && matchesQuery(p, F.q));
    const by = { new: (x, y) => String(y.created_at).localeCompare(String(x.created_at)), match: (x, y) => (y.match ?? -1) - (x.match ?? -1), age_lo: (x, y) => ageOf(x) - ageOf(y), age_hi: (x, y) => ageOf(y) - ageOf(x) };
    if (F.m && F.sort === 'new') list.sort(by.match); else list.sort(by[F.sort] || by.new);
    const c = chips().filter(([k]) => k !== 'g');
    $('#fl-n').textContent = c.length ? `(${c.length})` : '';
    $('#fl-chips').innerHTML = chips().map(([k, l]) => `<button class="fchip" data-k="${k}" aria-label="Remove filter ${esc(l)}">${esc(l)} ×</button>`).join('');
    $('#count').textContent = `${list.length} profile${list.length === 1 ? '' : 's'}`;
    $('#cards').innerHTML = list.map(cardHtml).join('') || '<p>No profiles match. Try removing a filter.</p>';
    $('#fl-done').textContent = `Show ${list.length} profile${list.length === 1 ? '' : 's'}`;
    const idq = String(F.q || '').trim().toUpperCase().replace(/\s+/g, '');
    if (/^RN\d{4,}$/.test(idq) && S.lastIdOpen !== idq) { const hit = all.find(p => pid(p) === idq); if (hit) { S.lastIdOpen = idq; openProfile(hit); } }
  };
  const panel = $('#fl-panel');
  const toggle = open => { panel.hidden = !open; $('#fl-open').setAttribute('aria-expanded', String(open)); };
  $('#fl-open').onclick = () => toggle(panel.hidden);
  $('#fl-done').onclick = () => { toggle(false); $('#cards').scrollIntoView?.({ block: 'start' }); };
  panel.addEventListener('change', e => { if (e.target.name === 'fl-g') { e.target.dataset.touched = '1'; } draw(); });
  panel.addEventListener('input', draw);
  $('#fl-q').addEventListener('input', draw); $('#fl-sort').addEventListener('change', draw);
  $('#fl-clear').onclick = () => {
    panel.querySelectorAll('input[type=number],input:not([type]),input[type=search]').forEach(x => { x.value = ''; });
    panel.querySelectorAll('select').forEach(x => { if (x.id !== 'fl-g') x.value = ''; });
    panel.querySelectorAll('input[type=checkbox]').forEach(x => { x.checked = false; }); draw();
  };
  $('#fl-chips').onclick = e => {
    const k = e.target.dataset?.k; if (!k) return;
    const clr = { g: () => { $('#fl-g').value = ''; const r = view.querySelector('input[name="fl-g"][value=""]'); r.checked = true; r.dataset.touched = '1'; }, a: () => { $('#fl-a1').value = $('#fl-a2').value = ''; }, h: () => { $('#fl-h1').value = $('#fl-h2').value = ''; },
      ms: () => view.querySelectorAll('input[name="fl-ms"]').forEach(x => { x.checked = false; }), edu: () => { $('#fl-edu').value = ''; }, place: () => { $('#fl-place').value = ''; },
      comm: () => { $('#fl-comm').value = ''; }, maslak: () => { $('#fl-maslak').value = ''; }, namaz: () => { $('#fl-namaz').value = ''; }, tongue: () => { $('#fl-tongue').value = ''; }, job: () => { $('#fl-job').value = ''; }, v: () => { $('#fl-v').checked = false; }, ph: () => { $('#fl-ph').checked = false; }, m: () => { $('#fl-m').checked = false; } };
    clr[k]?.(); draw();
  };
  draw();
  $('#cards').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openProfile(all.find(p => p.id === c.dataset.id)); });
}
function detailRows(p, keys) {
  return keys.map(k => {
    let v = p[k]; if (k === 'height_cm') v = heightLabel(v);
    if (k === 'income' && p.income_private) v = p.contact?.income ? `${p.contact.income} (kept private)` : 'Kept private';
    if (k === 'community' && p.caste_no_bar) v = v ? `${v}, caste no bar` : 'Caste no bar'; if (k === 'gender') v = v === 'female' ? 'Bride' : v === 'male' ? 'Groom' : '';
    if (k === 'birth_year' && v) v = `${v} (age ${ageOf(p)})`;
    const w = LONG_KEYS.has(k) ? ' class="wide"' : '';
    return v ? `<dt${w}>${esc(k === 'gender' ? 'Profile of' : showLabel(k))}</dt><dd${w}>${esc(v)}</dd>` : '';
  }).join('');
}
function deenRows(p) {
  const rows = DEEN.filter(k => p[k]).map(k => `<dt>${esc(showLabel(k))}</dt><dd>${esc(p[k])}</dd>`);
  return rows.length ? `<h3 style="margin:14px 0 6px">Deen and family</h3><dl>${rows.join('')}</dl>` : '';
}
function partnerRows(p) {
  return p.preferences ? `<h3 style="margin:14px 0 6px">Partner expectations</h3><p>${esc(p.preferences)}</p>` : '';
}
async function openProfile(p) {
  if (!p) return;
  const body = $('#sheet-body');
  body.innerHTML = `<div class="det"><div><img id="det-ph" src="${esc(p.blurred || '')}" alt="Photo of ${esc(p.display_name)}"></div><div>
    <h2 id="sheet-title">${esc(p.display_name)}${ageOf(p) ? `, ${ageOf(p)}` : ''}${idTag(p)}${tick(p)}</h2>
    ${S.user && !S.admin ? `<button class="small ghost heartbtn${S.short?.has(p.id) ? ' on' : ''}" data-heart="${esc(p.id)}" aria-pressed="${!!S.short?.has(p.id)}">${HEART}<span class="ht">${S.short?.has(p.id) ? 'Shortlisted' : 'Shortlist'}</span></button>` : ''}
    ${p.match != null ? `<p><span class="match${p.match >= 75 ? ' hi' : ''}">${p.match}% match with your preferences</span></p>` : ''}
    <dl>${detailRows(p, ['gender', 'birth_year', 'height_cm', 'marital_status', 'religion', 'community', 'education', 'college', 'profession', 'income', 'city', 'state', 'native_place', 'family', 'about', 'created_for'])}</dl>
    ${deenRows(p)}
    ${partnerRows(p)}
    <div class="lock" id="det-c"><span class="spin"></span></div>
    ${S.admin ? '' : `<div class="row" style="margin-top:12px"><button class="small ghost" id="det-rep">Report profile</button><button class="small ghost" id="det-blk">Block</button></div>`}
  </div></div>`;
  $('#sheet').hidden = false; $('#sheet-close').focus();
  if (!S.admin) {
    $('#det-rep').onclick = () => reportForm(p);
    $('#det-blk').onclick = async () => {
      if (!confirm(`Block ${p.display_name}? You won't see each other, and any interest between you stops.`)) return;
      try { await api.block(p.id); closeSheet(); toast('Blocked'); route(); } catch (x) { toast(x.message); }
    };
  }
  await contactBox(p);
}
async function contactBox(p) {
  const box = $('#det-c'); if (!box) return;
  const showContact = async () => {
    try {
      const [c, ph] = await Promise.all([api.contact(p.id), api.clearPhoto(p.id)]);
      if (ph) $('#det-ph').src = ph;
      const wa = (c.whatsapp || c.phone || '').replace(/\D/g, '');
      box.innerHTML = `<h3>Contact</h3><dl>${detailRows(c, ['full_name', 'phone', 'whatsapp', 'email', 'guardian_name', 'guardian_phone'])}</dl>
        ${wa ? `<div class="row" style="margin-top:12px"><a class="btn gold" href="https://wa.me/${wa.length === 10 ? '91' + wa : wa}" target="_blank" rel="noopener">Message on WhatsApp</a></div>` : ''}
        <p class="hint" style="margin-top:8px">Please keep this number private. Never send money to anyone you meet here.</p>`;
    } catch (x) {
      box.innerHTML = x.message === 'limit'
        ? `<h3>Today's limit reached</h3><p>This is one of ${esc(S.settings.site_name)}'s safety rules: a member can open ${esc(S.settings.daily_contact_limit)} new numbers a day. You can't open more today. Please come back tomorrow.</p>`
        : '<p>Contact details could not load. Please try again.</p>';
    }
  };
  if (S.admin) return showContact();
  if (S.me?.status !== 'approved') { box.innerHTML = `<h3>Contact details are hidden for now</h3><p>Once your own profile is approved, you can send an interest. Numbers and clear photos open when both sides accept.</p>`; return; }
  const all = await api.interests();
  const sent = all.find(x => x.from_id === S.me.id && x.to_id === p.id), got = all.find(x => x.from_id === p.id && x.to_id === S.me.id);
  const matched = [sent, got].some(x => x?.status === 'accepted');
  if (matched) {
    if (!S.me.verified) { box.innerHTML = `<h3>You both said yes</h3><p>Phone numbers show only to verified members. <a href="#create">Add a masked Aadhaar</a> for the free verified badge, and the number opens here once the admin checks it.</p>`; return; }
    if (paidOn() && !paidNow()) { box.innerHTML = `<h3>You both said yes</h3><p>Unlock contact details to see the number.</p><a class="btn gold" href="#membership">Unlock for ₹${esc(S.settings.price_inr)}</a>`; return; }
    return showContact();
  }
  if (got?.status === 'pending') {
    box.innerHTML = `<h3>${esc(p.display_name)} sent you an interest</h3><p>If you accept, you can both see each other's number and clear photo.</p>
      <div class="row" style="margin-top:10px"><button id="i-yes">Accept</button><button class="ghost" id="i-no">Not interested</button></div>`;
    $('#i-yes').onclick = async () => { try { await api.respondInterest(got.id, true); toast('Accepted'); contactBox(p); } catch (x) { toast(x.message); } };
    $('#i-no').onclick = async () => { try { await api.respondInterest(got.id, false); toast('Done'); contactBox(p); } catch (x) { toast(x.message); } };
    return;
  }
  if (sent?.status === 'pending') { box.innerHTML = `<h3>Interest sent</h3><p>The number and clear photo open if ${esc(p.display_name)}'s family accepts.</p>`; return; }
  if (sent || got) { box.innerHTML = `<h3>Not taken forward</h3><p>This match was not taken forward.</p>`; return; }
  box.innerHTML = `<h3>Interested?</h3><p>Send an interest. The number and clear photo open only if ${esc(p.display_name)}'s family accepts.</p>
    <div class="row" style="margin-top:10px"><button class="gold" id="i-send">Send interest</button></div>`;
  $('#i-send').onclick = async () => { try { await api.sendInterest(p.id); toast('Interest sent'); contactBox(p); } catch (x) { toast(x.message); } };
}
function reportForm(p) {
  $('#det-c').innerHTML = `<h3>Report ${esc(p.display_name)}</h3>
    <label for="r-why">What is wrong?</label><select id="r-why"><option>Fake or wrong details</option><option>Asked for money</option><option>Rude or harassing</option><option>Already married</option><option>Shared my number outside the site</option><option>Something else</option></select>
    <label for="r-more" style="margin-top:8px">More details (optional)</label><textarea id="r-more" rows="3"></textarea>
    <label class="check"><input type="checkbox" id="r-blk" checked> Also block this profile</label>
    <div class="row" style="margin-top:10px"><button id="r-send">Send report</button><button class="ghost" id="r-back">Cancel</button></div>`;
  $('#r-back').onclick = () => contactBox(p);
  $('#r-send').onclick = async () => {
    const reason = [$('#r-why').value, $('#r-more').value.trim()].filter(Boolean).join(': ').slice(0, 500);
    try { await api.report(p.id, reason); if ($('#r-blk').checked) await api.block(p.id); closeSheet(); toast('Thank you. The admin will look at it.'); route(); }
    catch (x) { toast(x.message); }
  };
}
async function vShortlist() {
  if (!S.user) { go('join'); return; }
  view.innerHTML = '<p class="loading">Loading…</p>';
  const ids = await api.shortlist(); S.short = new Set(ids);
  const P = await api.names(ids);
  const list = ids.map(i => P[i]).filter(p => p && p.status === 'approved');
  list.forEach(p => { p.match = matchPct(p); });
  view.innerHTML = `<div class="narrow" style="max-width:900px"><h2>Your shortlist</h2>
    <p class="hint">Only you see your shortlist. The family isn't told. Tap the heart to remove a profile.</p>
    ${list.length ? `<div class="grid">${list.map(cardHtml).join('')}</div>` : '<p>No saved profiles yet. Tap the heart on any profile in Browse to save it here.</p>'}</div>`;
  view.onclick = e => { const c = e.target.closest('.card'); if (c) openProfile(P[c.dataset.id]); };
}
async function vInterests() {
  if (!S.user) { go('join'); return; }
  if (!S.me) { go('my'); return; }
  view.innerHTML = '<p class="loading">Loading…</p>';
  const all = await api.interests();
  const ids = [...new Set(all.map(x => x.from_id === S.me.id ? x.to_id : x.from_id))];
  const P = await api.names(ids);
  const other = x => P[x.from_id === S.me.id ? x.to_id : x.from_id];
  const got = all.filter(x => x.to_id === S.me.id && x.status === 'pending' && other(x));
  const sent = all.filter(x => x.from_id === S.me.id && x.status === 'pending' && other(x));
  const matches = all.filter(x => x.status === 'accepted' && other(x));
  const row = x => { const p = other(x); return `<button class="card" data-id="${esc(p.id)}">${p.blurred ? `<img class="ph" src="${esc(p.blurred)}" alt="">` : '<span class="ph"></span>'}<span class="tx"><span class="nm">${esc(p.display_name)}${ageOf(p) ? `, ${ageOf(p)}` : ''}</span>${tick(p)}<br><span class="mt">${esc([p.city, p.profession].filter(Boolean).join(' · '))}</span></span></button>`; };
  const T3 = [['got', 'Waiting for your answer', got, 'No new interests.'], ['yes', 'You both said yes', matches, 'No matches yet.'], ['sent', 'Sent by you', sent, 'Nothing sent yet. Open a profile in Browse to send one.']];
  if (!S.itab) S.itab = got.length ? 'got' : 'yes';
  const cur = T3.find(t => t[0] === S.itab) || T3[0];
  view.innerHTML = `<div class="narrow" style="max-width:900px"><h2>Interests</h2>
    <p class="hint">A phone number opens only when both families say yes${S.me.verified ? '' : ', and only for verified members'}. <button class="linkbtn" data-rules="1">Safety rules</button></p>
    <div class="tabs" role="tablist">${T3.map(([k, l, list]) => `<button role="tab" aria-selected="${k === cur[0]}" class="${k === cur[0] ? 'on' : ''}" data-itab="${k}">${l} (${list.length})</button>`).join('')}</div>
    ${cur[2].length ? `<div class="grid">${cur[2].map(row).join('')}</div>` : `<p class="hint">${cur[3]}</p>`}</div>`;
  view.onclick = e => {
    const t = e.target.closest('[data-itab]'); if (t) { S.itab = t.dataset.itab; vInterests(); return; }
    const c = e.target.closest('.card'); if (c) openProfile(P[c.dataset.id]);
  };
}
function openRules() {
  $('#sheet-body').innerHTML = `<h2 id="sheet-title">Safety rules</h2><p class="hint">These rules keep every family's number and photos safe.</p>${rulesList()}`;
  $('#sheet').hidden = false; $('#sheet-close').focus();
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-rules]')) { e.preventDefault(); openRules(); } });
const HELP_WA = String(CFG.HELP_WHATSAPP || '').replace(/\D/g, '');
function helpBody() {
  const wa = HELP_WA ? `https://wa.me/${HELP_WA.length === 10 ? '91' + HELP_WA : HELP_WA}?text=${encodeURIComponent('Assalamu alaikum, I need help with Rishtanama.')}` : '';
  return `<p>Stuck somewhere, or something not working? ${wa ? 'Message us on WhatsApp and we will sort it out.' : 'Send us a message and we will sort it out.'}</p>
    <div class="row">${wa ? `<a class="btn gold" href="${wa}" target="_blank" rel="noopener">Chat with us on WhatsApp</a>` : ''}<button class="ghost" data-suggest="1" type="button">Send a suggestion</button></div>`;
}
function openHelp() { $('#sheet-body').innerHTML = `<h2 id="sheet-title">Help</h2>${helpBody()}`; $('#sheet').hidden = false; $('#sheet-close').focus(); }
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-help]')) { e.preventDefault(); openHelp(); } });
function vfButtons(q) {
  if (!CONTACT_VERIFY_ON) return '';
  return ['phone_verified', 'email_verified'].map(f => `<button class="small ghost" data-flag="${f}" data-fid="${esc(q.id)}" data-val="${q[f] ? '0' : '1'}">${q[f] ? 'Undo ' : 'Mark '}${f === 'phone_verified' ? 'phone' : 'email'} verified</button>`).join('');
}
const FB_KINDS = { suggestion: 'Suggestion', feature: 'New feature idea', problem: 'Something is not working', other: 'Other' };
function openSuggest() {
  const body = $('#sheet-body');
  if (!S.user) {
    body.innerHTML = `<h2 id="sheet-title">Send a suggestion</h2><p>Please sign in first, so we can keep this box free of spam.</p><div class="row"><a class="btn gold" href="#${knownHere() ? 'login' : 'signup'}" id="fb-signin">${knownHere() ? 'Sign in' : 'Create a free account'}</a></div>`;
    $('#fb-signin').addEventListener('click', closeSheet);
  } else {
    body.innerHTML = `<h2 id="sheet-title">Send a suggestion</h2><p class="hint">Tell us what would make ${esc(S.settings.site_name || 'Rishtanama')} better for your family. Only the admin reads these.</p>
      <form id="fb-form" class="form" style="grid-template-columns:1fr" novalidate>
        <div><label for="fb-kind">What is it about?</label><select id="fb-kind">${Object.entries(FB_KINDS).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
        <div><label for="fb-msg">Your message</label><textarea id="fb-msg" rows="5" maxlength="1000" placeholder="For example: please add a filter for ..."></textarea><p class="hint">Please don't write phone numbers here.</p></div>
        <p class="err" id="fb-err"></p>
        <button type="submit">Send</button>
      </form>`;
    $('#fb-form').onsubmit = async e => {
      e.preventDefault(); const b = $('#fb-form button'); const msg = $('#fb-msg').value.trim();
      if (msg.length < 3) { $('#fb-err').textContent = 'Please write a few words first.'; return; }
      b.disabled = true; $('#fb-err').textContent = '';
      try { await api.sendFeedback($('#fb-kind').value, msg); body.innerHTML = '<h2 id="sheet-title">Thank you!</h2><p>Your suggestion has reached us. We read every one.</p>'; }
      catch (x) { $('#fb-err').textContent = /5 suggestions/.test(x.message || '') ? x.message : (x.message || 'Could not send. Please try again.'); b.disabled = false; }
    };
  }
  $('#sheet').hidden = false; $('#sheet-close').focus();
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-suggest]')) { e.preventDefault(); openSuggest(); } });
const closeSheet = () => { $('#sheet').hidden = true; };
$('#sheet-close').onclick = closeSheet;
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

async function vMy() {
  if (!S.user) { go('join'); return; }
  const p = S.me; const sent = S.justSent; S.justSent = false;
  const account = `<div class="panel acct">
      <h3>Account and sign-in</h3>
      <dl><dt>Email</dt><dd>${esc(S.user.email || '')}</dd></dl>
      <p class="hint">You sign in with this email. To use a different email, send a suggestion from the link at the bottom of the page.</p>
      <details class="acct-pw"><summary>Change password</summary>
        <form id="pwf" class="form" style="grid-template-columns:1fr;margin-top:10px" novalidate>
          <div><label for="pw1">New password</label><input id="pw1" type="password" autocomplete="new-password" minlength="6"></div>
          <div><label for="pw2">Type it again</label><input id="pw2" type="password" autocomplete="new-password" minlength="6"></div>
          <label class="check"><input type="checkbox" id="pw-show"> Show password</label>
          <p class="err" id="pw-err"></p>
          <button type="submit">Save new password</button>
        </form></details>
      <div class="row" style="margin-top:10px"><a class="btn ghost" href="#logout">Sign out</a></div>
    </div>
    <div class="panel"><h3>Help</h3>${helpBody()}</div>`;
  if (!p) {
    view.innerHTML = `<div class="narrow" style="max-width:820px"><h2>My profile</h2>
      <div class="panel"><h3>No biodata yet</h3><p>Add your biodata so families can find you, and so you can see theirs. It takes about 5 minutes.</p><a class="btn gold" href="#create">Add your biodata</a></div>
      ${account}</div>`;
    wirePw(); return;
  }
  const vf = p.verification, c = p.contact || {};
  const verifLine = p.verified ? '<span class="badge approved">Aadhaar verified</span>'
    : vf?.has_file ? 'Aadhaar sent, waiting for the admin to check it.'
    : 'Not verified yet. <a href="#create" data-focus="v-card">Add a masked Aadhaar</a> for the verified badge (optional).';
  const sec = (title, focus, body) => body ? `<div class="panel mysec"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${title}</h3><a class="small btn ghost" href="#create" data-focus="${focus}">Edit</a></div>${body}</div>` : '';
  const dl = keys => { const r = detailRows({ ...p, ...c }, keys); return r ? `<dl style="margin-top:10px">${r}</dl>` : ''; };
  const deen = DEEN.filter(k => p[k]).map(k => `<dt>${esc(showLabel(k))}</dt><dd>${esc(p[k])}</dd>`).join('');
  view.innerHTML = `<div class="narrow" style="max-width:820px">
    <h2>My profile</h2>
    ${p.status === 'rejected' && p.admin_note ? `<div class="note"><b>Note from the admin:</b> ${esc(p.admin_note)}</div>` : ''}
    ${sent ? `<div class="panel sent"><h3 style="margin:0 0 6px">Thank you, your biodata is sent</h3><p>The admin will check it. Your profile shows to families once it is approved, and the status below changes to "Approved and visible".</p><p>Meanwhile you can browse profiles. Add an Aadhaar card any time from Edit profile for the verified badge.</p><a class="btn gold" href="#browse">Browse profiles</a></div>` : ''}
    <div class="panel mytop">
      <div class="myphoto">${p.photo ? `<img src="${esc(p.photo)}" alt="Your photo">` : '<div class="myph" aria-hidden="true"></div>'}
        <a class="small btn ghost" href="#create" data-focus="f-photo">${p.photo ? 'Change photo' : 'Add a photo'}</a></div>
      <div>
        <h3 style="margin:0">${esc(c.full_name || p.display_name)}${idTag(p)}</h3>
        <p style="margin:8px 0"><span class="badge ${esc(p.status)}">${esc(statusText[p.status] || p.status)}</span></p>
        ${p.status === 'pending' && !sent ? '<p class="hint">Your profile shows to families once the admin approves it.</p>' : ''}
        <p class="hint">${verifLine}</p>
        <p class="hint">Members see only your first name, ${esc(p.display_name)}, until both families say yes.</p>
      </div>
    </div>
    ${sec('Basic details', 'f-full_name', dl(['full_name', 'gender', 'birth_year', 'height_cm', 'marital_status', 'religion', 'community', 'created_for']))}
    ${sec('Education and work', 'f-education', dl(['education', 'college', 'profession', 'income']))}
    ${sec('Where you live', 'f-city', dl(['city', 'state', 'native_place']))}
    ${sec('Family and about you', 'f-family', dl(['family', 'about']))}
    ${sec('Deen and family', 'f-maslak', deen ? `<dl style="margin-top:10px">${deen}</dl>` : '<p class="hint" style="margin-top:8px">Not filled yet.</p>')}
    ${sec('Partner expectations', 'f-preferences', p.preferences ? `<p style="margin-top:10px;white-space:pre-wrap">${esc(p.preferences)}</p>` : '<p class="hint" style="margin-top:8px">Not filled yet.</p>')}
    ${sec('Contact details', 'f-phone', dl(['phone', 'whatsapp', 'email', 'guardian_name', 'guardian_phone']) + (CONTACT_VERIFY_ON ? `<div class="vrows">
        <div class="row" style="justify-content:space-between;align-items:center"><span>Phone ${p.phone_verified ? '<span class="badge approved">Verified</span>' : '<span class="badge pending">Not verified yet</span>'}</span>${p.phone_verified ? '' : '<button class="small ghost" type="button" disabled>Verify phone (coming soon)</button>'}</div>
        <div class="row" style="justify-content:space-between;align-items:center"><span>Email ${p.email_verified ? '<span class="badge approved">Verified</span>' : '<span class="badge pending">Not verified yet</span>'}</span>${p.email_verified ? '' : '<button class="small ghost" type="button" disabled>Verify email (coming soon)</button>'}</div>
        <p class="hint">We will ask you to verify your phone and email soon. Verified profiles show a badge.</p></div>` : '') + `
      <p class="hint">Contact details are shown only after both families say yes.</p>`)}
    ${account}
    <div class="panel"><h3>Privacy</h3>
      <div class="row"><button class="ghost" id="hide">${p.status === 'hidden' ? 'Show my profile again' : 'Hide my profile'}</button>
      <button class="danger" id="del">Delete my profile</button></div>
      <p class="hint" id="del-q"></p>
      <div id="blocked"></div></div>
  </div>`;
  wirePw();
  $('#hide').onclick = async () => { await api.setHidden(p.status !== 'hidden'); await refresh(); vMy(); toast(p.status === 'hidden' ? 'Sent for approval again' : 'Your profile is hidden'); };
  $('#del').onclick = async e => {
    const b = e.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Press again to delete for good'; $('#del-q').textContent = 'This removes your details, photo and Aadhaar from the site.'; return; }
    await api.deleteProfile(); await refresh(); toast('Profile deleted'); go('home');
  };
  const bl = await api.myBlocks();
  if (bl.length) {
    const P = await api.names(bl);
    $('#blocked').innerHTML = `<h3 style="margin-top:14px">Profiles you blocked</h3><div class="list">${bl.map(id => `<div class="row" style="justify-content:space-between"><span>${esc(P[id]?.display_name || 'Removed profile')}</span><button class="small ghost" data-unb="${esc(id)}">Unblock</button></div>`).join('')}</div>`;
    $('#blocked').onclick = async e => { const id = e.target.dataset?.unb; if (id) { await api.unblock(id); toast('Unblocked'); vMy(); } };
  }
}
function wirePw() {
  const f = $('#pwf'); if (!f) return;
  $('#pw-show').onchange = e => { $('#pw1').type = $('#pw2').type = e.target.checked ? 'text' : 'password'; };
  f.onsubmit = async e => {
    e.preventDefault(); const a = $('#pw1').value, b2 = $('#pw2').value, er = $('#pw-err');
    if (a.length < 6) { er.textContent = 'Use at least 6 characters.'; return; }
    if (a !== b2) { er.textContent = 'The two passwords are different. Please type them again.'; return; }
    const btn = f.querySelector('button'); btn.disabled = true; er.textContent = '';
    try { await api.changePassword(a); f.reset(); $('#pw1').type = $('#pw2').type = 'password'; f.closest('details').open = false; toast('Password changed'); }
    catch (x) { er.textContent = x.message || 'Could not change the password. Please try again.'; }
    btn.disabled = false;
  };
}
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-focus]'); if (a) S.focus = a.dataset.focus; }, true);

async function vMembership() {
  if (!S.user) { go('join'); return; }
  const st = S.settings;
  if (!paidOn()) { view.innerHTML = `<div class="narrow panel"><h2>Everything is free right now</h2><p>There are no charges. Once your profile is approved, send interests, and when both families say yes, verified members can see each other's number.</p><a class="btn gold" href="#browse">Browse profiles</a></div>`; return; }
  const pays = await api.myPayments();
  const upi = `upi://pay?pa=${encodeURIComponent(st.upi_id)}&pn=${encodeURIComponent(st.upi_name || st.site_name)}&am=${encodeURIComponent(st.price_inr)}&cu=INR&tn=${encodeURIComponent('Contact unlock')}`;
  view.innerHTML = `<div class="narrow">
    <h2>Unlock contact details</h2>
    ${paidNow() ? `<div class="panel"><span class="badge approved">Unlocked</span><p>You can see phone numbers and clear photos${S.paidUntil === 'infinity' ? '.' : ` until <b>${fmtDate(S.paidUntil)}</b>.`}</p></div>` : ''}
    <div class="panel">
      <h3>₹${esc(st.price_inr)}, ${planText()}</h3>
      <p>See the full name, phone and WhatsApp number and clear photo of each family who accepts your interest (or whose interest you accept).</p>
      <p><b>1.</b> Pay by UPI to:</p>
      <p class="upi">${esc(st.upi_id || 'UPI ID not set yet')}</p>
      <p class="hint">${esc(st.upi_name || '')}</p>
      <div class="row"><a class="btn gold" href="${esc(upi)}">Pay ₹${esc(st.price_inr)} with a UPI app</a><button class="ghost" id="copy">Copy UPI ID</button></div>
      <p style="margin-top:16px"><b>2.</b> Enter the transaction ID (UTR, 12 digits) from your payment app:</p>
      <form id="payf" class="row"><input id="utr" inputmode="numeric" maxlength="22" placeholder="For example 412345678901" style="flex:1 1 200px">
      <button type="submit">Send</button></form>
      <p class="err" id="pay-err"></p>
      <p class="hint">We check the payment and unlock your account, usually the same day.</p>
    </div>
    ${pays.length ? `<h3>Your payments</h3><div class="list">${pays.map(p => `<div class="panel" style="margin:0"><div class="row" style="justify-content:space-between"><span>₹${esc(p.amount_inr)} · ${esc(p.utr)}</span><span class="badge ${esc(p.status)}">${esc(p.status === 'pending' ? 'Being checked' : statusText[p.status] || p.status)}</span></div><p class="hint">${fmtDate(p.created_at)}</p></div>`).join('')}</div>` : ''}
  </div>`;
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(st.upi_id); toast('UPI ID copied'); } catch { toast('Copy did not work. Please type it.'); } };
  $('#payf').onsubmit = async e => {
    e.preventDefault(); const utr = $('#utr').value.replace(/\s/g, '');
    if (!/^[A-Za-z0-9]{10,22}$/.test(utr)) { $('#pay-err').textContent = 'Please enter the transaction ID shown in your payment app.'; return; }
    try { await api.pay(utr); toast('Sent. We will confirm soon.'); vMembership(); } catch (x) { $('#pay-err').textContent = x.message; }
  };
}

async function vAdmin() {
  if (!S.admin) { view.innerHTML = '<p>This page is for the site admin.</p>'; return; }
  view.innerHTML = '<p class="loading">Loading…</p>';
  const [profiles, pays, paidCount, reps, views, fbs] = await Promise.all([api.admin.profiles(), api.admin.payments(), api.admin.paidCount(), api.admin.reports(), api.admin.views(), api.admin.feedback().catch(() => [])]);
  const openFb = fbs.filter(f => f.status === 'open');
  const openReps = reps.filter(r => r.status === 'open');
  const pend = profiles.filter(p => p.status === 'pending'), pendPay = pays.filter(p => p.status === 'pending');
  const income = pays.filter(p => p.status === 'confirmed').reduce((a, p) => a + (p.amount_inr || 0), 0);
  const tabs = [['review', `Profiles to check (${pend.length})`], ...(paidOn() || pays.length ? [['pay', `Payments (${pendPay.length})`]] : []), ['reports', `Reports (${openReps.length})`], ['fb', `Suggestions (${openFb.length})`], ['log', 'Number log'], ['all', `All profiles (${profiles.length})`], ['set', 'Settings']];
  view.innerHTML = `<h2>Admin</h2>
    <div class="stats">
      <div class="stat"><b>${profiles.filter(p => p.status === 'approved').length}</b>approved profiles</div>
      <div class="stat"><b>${pend.length}</b>waiting for you</div>
      <div class="stat"><b>${profiles.filter(p => p.verified).length}</b>verified</div>
      ${paidOn() ? `<div class="stat"><b>₹${income.toLocaleString('en-IN')}</b>from ${paidCount} unlocks</div>` : '<div class="stat"><b>Free</b>contact unlock is off</div>'}
    </div>
    <div class="tabs">${tabs.map(([k, l]) => `<button class="${S.tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
    <div id="adm"></div>`;
  view.querySelector('.tabs').onclick = e => { const t = e.target.dataset.tab; if (t) { S.tab = t; vAdmin(); } };
  const box = $('#adm');
  const profItem = (p, actions) => `<div class="item${p.photo ? '' : ' noimg'}">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : ''}<div>
      <div class="row" style="justify-content:space-between"><b>${esc(p.contact.full_name || p.display_name)}${ageOf(p) ? `, ${ageOf(p)}` : ''}${tick(p)}</b><span class="badge ${esc(p.status)}">${esc(p.status)}</span></div>
      <p class="hint">${esc([p.gender === 'female' ? 'Bride' : 'Groom', heightLabel(p.height_cm), p.city, p.profession, p.education, p.college].filter(Boolean).join(' · '))}</p>
      <p class="hint">${esc([p.contact.phone, p.contact.guardian_name, p.contact.guardian_phone].filter(Boolean).join(' · '))}</p>
      ${p.verification?.has_file && !p.verified ? '<p class="hint">Aadhaar sent for the verified badge.</p>' : ''}
      ${actions ? `<div class="row" style="margin-top:8px">${actions(p)}</div>` : ''}</div></div>`;
  if (S.tab === 'review') {
    box.innerHTML = pend.length ? `<p class="hint">Tap a profile to open it. If an Aadhaar card was uploaded, check that its name and photo match the profile. Accept approves the profile and gives the Aadhaar verified badge. The Aadhaar picture is deleted either way.</p>
      <div class="list">${pend.map(p => `<details class="rev panel" style="margin:0">
        <summary><span class="row" style="justify-content:space-between;width:100%"><b>${esc(p.contact.full_name || p.display_name)}${ageOf(p) ? `, ${ageOf(p)}` : ''}${idTag(p)}</b><span class="hint">${p.card ? 'Aadhaar uploaded' : 'No Aadhaar'} · tap to open</span></span></summary>
        <div class="det" style="margin-top:10px"><div>${p.photo ? `<img src="${esc(p.photo)}" alt="Profile photo">` : ''}</div><div>
          <dl>${detailRows({ ...p, ...p.contact }, ['gender', 'birth_year', 'dob', 'height_cm', 'marital_status', 'religion', 'community', 'education', 'college', 'profession', 'income', 'city', 'state', 'native_place', 'family', 'about', 'preferences', 'maslak', 'namaz', 'hijab_beard', 'quran', 'mother_tongue', 'brothers', 'sisters', 'created_for', 'full_name', 'phone', 'whatsapp', 'email', 'guardian_name', 'guardian_phone'])}</dl></div></div>
        ${p.card ? `<h3 style="margin:14px 0 6px">Aadhaar card</h3><img class="aadhaar-img" src="${esc(p.card)}" alt="Uploaded Aadhaar card">${p.verification?.aadhaar_last4 ? `<p class="hint">Last 4 digits typed: ${esc(p.verification.aadhaar_last4)}</p>` : ''}` : '<p class="hint" style="margin-top:12px">No Aadhaar uploaded, so Accept approves the profile without the badge.</p>'}
        <div class="row" style="margin-top:12px"><button class="small" data-acc="${esc(p.id)}">Accept</button><input id="n-${esc(p.id)}" placeholder="Reason if rejecting" style="flex:1 1 160px;padding:8px"><button class="small danger" data-rej="${esc(p.id)}">Reject</button></div>
      </details>`).join('')}</div>` : '<p>Nothing to check right now.</p>';
  } else if (S.tab === 'pay') {
    box.innerHTML = pendPay.length ? `<p class="hint">Check each UTR in your bank or UPI app before confirming.</p><div class="list">${pendPay.map(p => `<div class="panel" style="margin:0">
      <div class="row" style="justify-content:space-between"><b>${esc(p.name)}</b><span>₹${esc(p.amount_inr)}</span></div>
      <p class="upi">UTR ${esc(p.utr)}</p><p class="hint">${fmtDate(p.created_at)} ${esc(p.phone || '')}</p>
      <div class="row"><button class="small" data-pay="${esc(p.id)}">Payment received</button><button class="small danger" data-unpay="${esc(p.id)}">Not received</button></div></div>`).join('')}</div>` : '<p>No payments to check.</p>';
  } else if (S.tab === 'reports') {
    box.innerHTML = openReps.length ? `<p class="hint">Open the reported profile in All profiles if you need its details. Taking it down hides it from everyone.</p><div class="list">${openReps.map(r => `<div class="panel" style="margin:0">
      <div class="row" style="justify-content:space-between"><b>${esc(r.target_name || 'Unknown')}</b><span class="badge ${esc(r.target_status)}">${esc(r.target_status)}</span></div>
      <p>${esc(r.reason)}</p><p class="hint">Reported by ${esc(r.reporter_name || 'a member')} · ${fmtDate(r.created_at)}</p>
      <div class="row">${r.target_status === 'approved' ? `<button class="small danger" data-down="${esc(r.target)}" data-rid="${esc(r.id)}">Take profile down</button>` : ''}<button class="small ghost" data-close="${esc(r.id)}">Close report</button></div></div>`).join('')}</div>` : '<p>No open reports.</p>';
  } else if (S.tab === 'fb') {
    box.innerHTML = openFb.length ? `<p class="hint">Suggestions and feature requests from members, newest first. Only you see these.</p><div class="list">${openFb.map(f => `<div class="panel" style="margin:0">
      <div class="row" style="justify-content:space-between"><b>${esc(FB_KINDS[f.kind] || 'Suggestion')}</b><span class="hint">${fmtDate(f.created_at)}</span></div>
      <p style="white-space:pre-wrap">${esc(f.message)}</p><p class="hint">From ${f.sender_name ? esc(f.sender_name) + (f.sender_no ? ' (RN' + (1000 + f.sender_no) + ')' : '') : 'a member with no biodata yet'}</p>
      <div class="row"><button class="small ghost" data-fbdone="${esc(f.id)}">Mark as done</button></div></div>`).join('')}</div>` : '<p>No new suggestions.</p>';
  } else if (S.tab === 'log') {
    box.innerHTML = views.length ? `<p class="hint">Who opened whose phone number, newest first. If one member opens many numbers, check their profile.</p><div class="list">${views.map(v => `<div class="row" style="justify-content:space-between"><span><b>${esc(v.viewer_name || 'Member')}</b> opened ${esc(v.target_name || 'a profile')}</span><span class="hint">${fmtDate(v.viewed_at)}</span></div>`).join('')}</div>` : '<p>No numbers opened yet.</p>';
  } else if (S.tab === 'all') {
    box.innerHTML = `<div class="list">${profiles.map(p => profItem(p, q => vfButtons(q) + (q.status === 'approved' ? `<button class="small ghost" data-hide="${esc(q.id)}">Take down</button>` : q.status !== 'pending' ? `<button class="small" data-ok="${esc(q.id)}">Approve</button>` : ''))).join('')}</div>`;
  } else {
    const s = S.settings;
    box.innerHTML = `<form id="setf" class="form narrow" style="max-width:640px">
      <div class="wide"><label for="s-name">Site name</label><input id="s-name" value="${esc(s.site_name)}"></div>
      <div class="wide"><label class="check"><input type="checkbox" id="s-paid"${s.paid_unlock ? ' checked' : ''}> Charge for contact details (paid unlock). Leave off to keep everything free.</label></div>
      <div><label for="s-price">Unlock price (₹)</label><input id="s-price" type="number" inputmode="numeric" value="${esc(s.price_inr)}"></div>
      <div><label for="s-days">Unlock lasts (days)</label><input id="s-days" type="number" inputmode="numeric" value="${esc(s.plan_days)}"><p class="hint">0 means one-time payment, never expires.</p></div>
      <div><label for="s-upi">Your UPI ID</label><input id="s-upi" value="${esc(s.upi_id)}"></div>
      <div><label for="s-upin">Name shown for UPI</label><input id="s-upin" value="${esc(s.upi_name)}"></div>
      <div class="wide"><label class="check"><input type="checkbox" id="s-lim"${s.daily_limits_on ? ' checked' : ''}> Daily limits on interests and new phone numbers (members see them only when they reach a limit). The Number log works either way.</label></div>
      <div><label for="s-il">Interests a member can send a day</label><input id="s-il" type="number" inputmode="numeric" value="${esc(s.daily_interest_limit)}"></div>
      <div><label for="s-cl">New numbers a member can open a day</label><input id="s-cl" type="number" inputmode="numeric" value="${esc(s.daily_contact_limit)}"></div>
      <div class="wide"><button type="submit">Save settings</button></div></form>`;
    $('#setf').onsubmit = async e => {
      e.preventDefault();
      try { await api.saveSettings({ site_name: $('#s-name').value.trim() || 'Matrimony', paid_unlock: $('#s-paid').checked, price_inr: Math.max(0, +$('#s-price').value || 0), plan_days: Math.max(0, +$('#s-days').value || 0), upi_id: $('#s-upi').value.trim(), upi_name: $('#s-upin').value.trim(), daily_limits_on: $('#s-lim').checked, daily_interest_limit: Math.max(1, +$('#s-il').value || 10), daily_contact_limit: Math.max(1, +$('#s-cl').value || 10) }); await refresh(); toast('Settings saved'); vAdmin(); }
      catch (x) { toast(x.message); }
    };
  }
  box.onclick = async e => {
    const d = e.target.dataset; if (!d) return;
    try {
      if (d.acc) { const p = pend.find(x => x.id === d.acc); await api.admin.setStatus(d.acc, 'approved'); if (p?.verification?.has_file) await api.admin.setVerified(d.acc, true); }
      else if (d.rej) { const p = pend.find(x => x.id === d.rej); await api.admin.setStatus(d.rej, 'rejected', $('#n-' + d.rej)?.value.trim()); if (p?.verification?.has_file) await api.admin.setVerified(d.rej, false); }
      else if (d.ok) await api.admin.setStatus(d.ok, 'approved');
      else if (d.no) await api.admin.setStatus(d.no, 'rejected', $('#n-' + d.no)?.value.trim());
      else if (d.hide) await api.admin.setStatus(d.hide, 'rejected', 'Taken down by admin');
      else if (d.ver) await api.admin.setVerified(d.ver, true);
      else if (d.unver) await api.admin.setVerified(d.unver, false);
      else if (d.down) { await api.admin.setStatus(d.down, 'rejected', 'Taken down after a report'); await api.admin.closeReport(d.rid); }
      else if (d.close) await api.admin.closeReport(d.close);
      else if (d.fbdone) await api.admin.feedbackDone(d.fbdone);
      else if (d.flag) await api.admin.setFlag(d.fid, d.flag, d.val === '1');
      else if (d.pay) await api.admin.decide(d.pay, true);
      else if (d.unpay) await api.admin.decide(d.unpay, false);
      else return;
      toast('Done'); await refresh(); vAdmin();
    } catch (x) { toast(x.message); }
  };
}

function vPrivacy() {
  view.innerHTML = `<div class="narrow" style="max-width:720px"><h2>Privacy</h2>
  <p><b>What we keep:</b> the details and photo you add, your email, who you sent or accepted interests with, and whose number you opened${paidOn() ? ', and your payments' : ''}. If you send a suggestion, only the admin reads it.</p>
  <p><b>Who sees what:</b> families who have added their own biodata see your details and a blurred photo. Your full name, phone numbers, date of birth and clear photo show only to a verified member whose interest you accept, or who accepts yours. The admin sees everything to check profiles and reports.</p>
  <p><b>Aadhaar (optional):</b> only for the verified badge. A masked Aadhaar, which shows only the last 4 digits, is better, but a normal card is fine. Only the admin can open it, and it is deleted as soon as it is checked.</p>
  <p><b>Your control:</b> you can edit, hide or delete your profile at any time from "My profile", and block anyone. Deleting removes your details, photo and Aadhaar.</p>
  <p>The safety rules are on the <a href="#home">home page</a>.</p></div>`;
}
function rulesList() {
  const s = S.settings;
  return `<ol class="rules">
    <li><b>Numbers only when both say yes.</b> Phone numbers and clear photos stay hidden until one family sends an interest and the other accepts.</li>
    <li><b>Only verified members see numbers.</b> To see a number, you need the free verified badge (an Aadhaar card checked by the admin).</li>
    <li><b>No numbers in your profile.</b> Don't write phone numbers, emails, Instagram or links in your profile. The site won't save them.</li>
    <li><b>Report and block.</b> If someone is fake, rude or asks for money, press Report on their profile. You can block anyone, and you will stop seeing each other.</li>
    <li><b>Aadhaar verified badge.</b> Profiles with the badge have had their Aadhaar card checked by the admin. Add a profile only with the person's agreement, and give true details.</li>
    <li><b>Keep numbers private.</b> Don't share other members' numbers or photos outside this site.</li>
    <li><b>Never send money</b> to anyone you meet here, for any reason.</li>
  </ol>`;
}
function vRules() {
  view.innerHTML = `<div class="narrow" style="max-width:720px"><h2>Safety rules</h2>
  <p class="hint">These rules keep every family's number and photos safe.</p>
  ${rulesList()}
  <p>Profiles that break these rules are removed. <a href="#privacy">Read about privacy</a></p></div>`;
}

// ---------------------------------------------------------------- router
// Our own page switcher: the test version runs inside a frame where plain # links may not change the page,
// so every in-site link is handled here instead.
let CUR = RECOVERY_LINK ? 'newpass' : LINK_ERROR ? 'forgot' : ((location.hash || '').slice(1) || 'home');
const here = () => CUR;
function go(h) {
  CUR = String(h || 'home').replace(/^#/, '');
  try { history.replaceState(null, '', '#' + CUR); } catch {}
  route();
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault(); go(a.getAttribute('href'));
}, true);
async function route() {
  closeSheet(); view.onclick = null;
  const h = here();
  nav(); scrollTo(0, 0);
  try {
    if (h === 'logout') {
      if (!S.user) { go('home'); return; }
      view.innerHTML = `<div class="narrow panel"><h2>Sign out of ${esc(S.settings.site_name)}?</h2><p>You can sign in again any time with your email and password.</p>
        <div class="row" style="margin-top:12px"><button id="so-yes">Yes, sign out</button><button class="ghost" id="so-no">Cancel</button></div></div>`;
      $('#so-yes').onclick = async () => { await api.signOut(); await refresh(); toast('Signed out'); go('home'); };
      $('#so-no').onclick = () => go(S.me ? 'browse' : 'home');
      return;
    }
    ({ home: vHome, join: () => vJoin('smart'), signup: () => vJoin('up'), login: () => vJoin('in'), forgot: vForgot, newpass: vNewPass, create: vCreate, browse: vBrowse, my: vMy, membership: vMembership, admin: vAdmin, privacy: vPrivacy, interests: vInterests, rules: vRules, shortlist: vShortlist }[h] || vHome)();
  } catch (err) { view.innerHTML = `<p class="err">Something went wrong: ${esc(err.message)}</p>`; }
}
addEventListener('hashchange', () => { const h = location.hash.slice(1) || 'home'; if (h !== CUR) { CUR = h; route(); } });

async function start(saved) {
  try { api = LIVE ? await makeLive() : makeDemo(); }
  catch { view.innerHTML = '<p class="err">The site could not connect. Please check your internet and reload.</p>'; return; }
  if (saved?.draft) S.draft = saved.draft;
  await refresh();
  route();
}
const hot = window.claude?.hot;
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
