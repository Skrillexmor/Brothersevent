const crypto = require('crypto');
const { MongoClient } = require('mongodb');

let ready;
function connect() {
  ready ||= (async () => {
    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    const db = client.db('brothers');
    await seed(db);
    return { client, db };
  })().catch(err => { ready = null; throw err; });
  return ready;
}

async function seed(db) {
  await db.collection('bookings').createIndex({ code: 1 }, { unique: true });
  await db.collection('bookings').createIndex({ mobile: 1 });
  await db.collection('tickets').createIndex({ booking_id: 1 });
  const P = [
    [1,'raj','Gold Single','Gold zone standing. Full view of stage and LED wall','ગોલ્ડ ઝોન સ્ટેન્ડિંગ. સ્ટેજ અને LED વોલનો પૂરો વ્યૂ',299,1,100,true],
    [2,'raj','Gold Couple','Gold zone for two. Save ₹99','બે વ્યક્તિ માટે ગોલ્ડ ઝોન. ₹99 ની બચત',499,2,100,true],
    [3,'raj','Fanpit Single','Standing right by the stage, both sides of the ramp','સ્ટેજની એકદમ પાસે, રેમ્પની બંને બાજુ',499,1,100,true],
    [4,'raj','Fanpit Couple','Fanpit for two. Save ₹99','બે વ્યક્તિ માટે ફેનપિટ. ₹99 ની બચત',899,2,100,true],
    [5,'sachet','Sachet Parampara Pass','Edit details in admin','વિગત ટૂંક સમયમાં',0,1,0,false],
    [6,'combo','Golden Deal (2 passes)','Confirm inclusions before activating','વિગત ટૂંક સમયમાં',799,2,0,false],
    [7,'raj','Prestige Table for 4','Reserved seated table beside the ramp','રેમ્પની બાજુમાં 4 લોકો માટે રિઝર્વ્ડ ટેબલ',19999,4,5,true],
  ];
  for (const [_id,event,name,info,info_gu,price,people,stock,active] of P)
    await db.collection('packages').updateOne({ _id }, { $setOnInsert: { event,name,info,info_gu,price,people,stock,active } }, { upsert: true });
  const S = { phone1:'919512689178', phone2:'918469690103', qr:'/qr.webp',
    venue_raj:'https://www.google.com/maps/search/?api=1&query=Moments+Party+Plot+Rajkot',
    venue_sachet:'https://share.google/2ErQytA5SS1rkQupg' };
  for (const [_id, v] of Object.entries(S))
    await db.collection('settings').updateOne({ _id }, { $setOnInsert: { v } }, { upsert: true });
}

const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hex = n => crypto.randomBytes(n).toString('hex');
const same = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
const sign = exp => crypto.createHmac('sha256', process.env.ADMIN_PASS).update(String(exp)).digest('hex');
const isAdmin = c => { if (!process.env.ADMIN_PASS || !c.admin) return false; const [exp, sig] = c.admin.split('.'); return +exp > Date.now() && same(sig, sign(exp)); };
const inr = d => d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '';

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body !== undefined) return resolve(typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : req.body);
    let s = ''; req.on('data', d => { s += d; if (s.length > 2e6) req.destroy(); });
    req.on('end', () => resolve(Object.fromEntries(new URLSearchParams(s)))); req.on('error', reject);
  });
}

module.exports = async (req, res) => {
  try { await route(req, res); }
  catch (err) { console.error(err); res.statusCode = 500; res.end('Server error. Please try again.'); }
};

async function route(req, res) {
  const url = new URL(req.url, 'http://x');
  const query = Object.fromEntries(url.searchParams);
  const page = query.r || url.pathname.slice(1) || 'home';
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map(x => x.trim().split('=')).filter(x => x[0]));
  const set = [];
  const cookie = (k, v, age = 86400) => { set.push(`${k}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`); res.setHeader('Set-Cookie', set); };
  const lang = (query.lang || cookies.lang) === 'gu' ? 'gu' : 'en';
  if (query.lang) cookie('lang', lang);
  const t = (en, gu) => lang === 'gu' ? gu : en;
  const token = cookies.csrf || hex(16);
  if (!cookies.csrf) cookie('csrf', token);
  const csrf = `<input type="hidden" name="csrf" value="${e(token)}">`;
  const post = req.method === 'POST' ? await readBody(req) : null;
  const send = (body, type = 'text/html; charset=utf-8') => { res.setHeader('Content-Type', type); res.setHeader('Cache-Control', 'no-store'); res.end(body); };
  const redirect = to => { res.statusCode = 303; res.setHeader('Location', to); res.end(); };
  if (post && !same(post.csrf || '', token)) return send('Session expired. Go back and refresh.');
  const { client, db } = await connect();
  const C = n => db.collection(n);
  const settings = Object.fromEntries((await C('settings').find().toArray()).map(x => [x._id, x.v]));
  const head = title => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}</title><meta name="description" content="Sachet Parampara 19 Dec and Raj Gadhvi Raag Raaj 3.0 20 Dec, Rajkot. Book passes."><link href="https://fonts.googleapis.com/css2?family=Anek+Gujarati:wght@400;600;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="/style.css"></head><body><header><img src="/logo.webp" alt="Brothers Event"><nav><a href="?lang=en">English</a><a href="?lang=gu">ગુજરાતી</a></nav></header>`;
  const ctx = { query, post, cookies, cookie, t, csrf, token, send, redirect, client, C, settings, head, req, download: n => res.setHeader('Content-Disposition', `attachment; filename=${n}`) };
  if (page === 'ticket') return ticket(ctx);
  if (page === 'admin') return admin(ctx);
  return home(ctx);
}

async function home({ post, t, csrf, send, redirect, C, settings, head }) {
  let err = '';
  if (post) {
    const n = String(post.name || '').trim(), m = String(post.mobile || '').replace(/\D/g, ''), qty = parseInt(post.qty) || 0;
    const p = await C('packages').findOne({ _id: parseInt(post.pid) || 0, active: true });
    if (!p || n.length < 2 || n.length > 80 || !/^[6-9]\d{9}$/.test(m) || qty < 1 || qty > 10 || !post.agree)
      err = t('Choose a pass, then enter your name and 10-digit mobile.','પાસ પસંદ કરો, નામ અને 10 અંકનો મોબાઇલ લખો.');
    else if (qty > p.stock) err = t('Not enough passes left.','પૂરતા પાસ બાકી નથી.');
    else {
      const old = await C('bookings').findOne({ mobile: m, name: n, package_id: p._id, qty, status: 'PENDING', created: { $gt: new Date(Date.now() - 6e5) } });
      if (old) return redirect(`/ticket?b=${old.code}&new=1`);
      if (await C('bookings').countDocuments({ mobile: m, created: { $gt: new Date(Date.now() - 36e5) } }) >= 5)
        err = t('Too many bookings. Please WhatsApp us.','ઘણાં બુકિંગ થયાં. WhatsApp કરો.');
      else {
        const code = 'BE-' + hex(8).toUpperCase();
        await C('bookings').insertOne({ code, package_id: p._id, name: n, mobile: m, qty, total: qty * p.price, status: 'PENDING', txn: '', created: new Date() });
        return redirect(`/ticket?b=${code}&new=1`);
      }
    }
  }
  const packs = await C('packages').find({ active: true }).sort({ price: 1 }).toArray();
  const faq = [
    [t('How do I book?','બુકિંગ કેવી રીતે?'), t('Pick a pass, fill your name and number, pay by UPI QR, send the screenshot on WhatsApp.','પાસ પસંદ કરો, નામ-નંબર ભરો, UPI QR થી પેમેન્ટ કરી સ્ક્રીનશોટ WhatsApp કરો.')],
    [t('When do I get my ticket?','ટિકિટ ક્યારે મળશે?'), t('After we verify your payment.','પેમેન્ટ ચકાસ્યા પછી.')],
    [t('Refunds','રિફંડ'), t('No refunds or transfers. If cancelled due to natural calamity, weather or government restrictions, 50% is refunded within 30 days.','રિફંડ કે ટ્રાન્સફર નથી. કુદરતી આફત, હવામાન કે સરકારી પ્રતિબંધથી શો રદ થાય તો 30 દિવસમાં 50% રિફંડ.')],
    [t('What is not allowed?','શું લાવી ન શકાય?'), t('Alcohol, smoking, vaping, tobacco, drugs, weapons, sharp objects. Carry a government ID. Children need an adult.','દારૂ, ધૂમ્રપાન, વેપિંગ, તમાકુ, ડ્રગ્સ, હથિયાર પ્રતિબંધિત. સરકારી ID સાથે રાખો. બાળકો સાથે વડીલ જરૂરી.')]];
  send(head('Brothers Event | Sachet Parampara x Raj Gadhvi, Rajkot') + `
<nav class="menu"><a href="#artists">${t('Artists','કલાકારો')}</a><a href="#book">${t('Passes','પાસ')}</a><a href="#venue">${t('Venue','સ્થળ')}</a><a href="#faq">FAQ</a></nav>
<section class="hero"><i class="beam"></i><i class="beam two"></i>
<h1><span>Sachet Parampara</span><em>×</em><span>Raj Gadhvi</span></h1>
<p>${t('Two nights of live music in Rajkot, 19 and 20 December','રાજકોટમાં બે રાત લાઇવ મ્યુઝિક, 19 અને 20 ડિસેમ્બર')}</p>
<div class="eq">${'<b></b>'.repeat(24)}</div>
<a class="btn" href="#book">${t('Book your passes','તમારા પાસ બુક કરો')}</a>
<p>${t('Raag Raaj 3.0 starts in','રાગ રાજ 3.0 શરૂ થવામાં')}</p><div id="cd"></div></section>
<div class="tape"><div>${'<span>Sachet Parampara ★ 19 Dec</span><span>Raag Raaj 3.0 ★ 20 Dec</span>'.repeat(6)}</div></div>
<main>
<h2 id="artists">${t('Who is performing','કોણ પર્ફોર્મ કરશે')}</h2>
<h3>${t('19 December: Sachet Parampara','19 ડિસેમ્બર: સચેત પરંપરા')}</h3>
<div class="duo rv"><img src="/sachet.webp" alt="Sachet" loading="lazy"><img src="/parampara.webp" alt="Parampara" loading="lazy"></div>
<h3>${t('20 December: Raj Gadhvi, Raag Raaj 3.0','20 ડિસેમ્બર: રાજ ગઢવી, રાગ રાજ 3.0')}</h3>
<div class="duo rv"><img src="/poster.webp" alt="Raag Raaj 3.0 poster" loading="lazy"><img src="/crowd.webp" alt="Raj Gadhvi with the crowd" loading="lazy"></div>
<h2 id="book">${t('Choose your pass','તમારો પાસ પસંદ કરો')}</h2>
${err ? `<p class="err">${e(err)}</p>` : ''}
<form method="post" action="/#book">${csrf}<div class="grid">
${packs.map(p => `<label class="pass rv"><input type="radio" name="pid" value="${p._id}" data-price="${p.price}" data-name="${e(p.name)}" required ${p.stock < 1 ? 'disabled' : ''}><span><strong>${e(p.name)}</strong><em>₹${p.price.toLocaleString('en-IN')}</em>${e(t(p.info, p.info_gu))}<br>${({raj:'20 Dec',sachet:'19 Dec'})[p.event] || ''} · ${p.people} ${t('person','વ્યક્તિ')}<u>${p.stock < 1 ? t('Sold out','વેચાઈ ગયા') : t('Select','પસંદ કરો')}</u></span></label>`).join('')}</div>
<div class="box" id="form">
<label>${t('How many passes?','કેટલા પાસ?')}<span class="step"><button type="button" data-d="-1">−</button><input type="number" name="qty" id="qty" value="1" min="1" max="10" required><button type="button" data-d="1">+</button></span></label>
<label>${t('Full name','પૂરું નામ')}<input name="name" required maxlength="80" autocomplete="name"></label>
<label>${t('WhatsApp mobile number','WhatsApp મોબાઇલ નંબર')}<input name="mobile" type="tel" inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" required></label>
<label class="check"><input type="checkbox" name="agree" required> ${t('I agree to the terms below.','હું નીચેની શરતો સાથે સંમત છું.')}</label></div>
<button class="btn bar">${t('Book now','હમણાં બુક કરો')} <span id="total"></span></button></form>
<h2 id="venue">${t('Venue','સ્થળ')}</h2><div class="grid">
<div class="card rv"><h3>19 Dec</h3><p>${t('Venue and time: ask us on WhatsApp','સ્થળ અને સમય: WhatsApp પર પૂછો')}</p><a href="${e(settings.venue_sachet)}">${t('Open map','મેપ ખોલો')}</a></div>
<div class="card rv"><h3>20 Dec, 7 PM – 12 AM</h3><p>Moments Party Plot, New 150 Feet Main Road, Rajkot</p><a href="${e(settings.venue_raj)}">${t('Open map','મેપ ખોલો')}</a></div></div>
<h2 id="faq">${t('Good to know','જાણવા જેવું')}</h2>
${faq.map(([a, b]) => `<details class="card"><summary>${a}</summary><p>${b}</p></details>`).join('')}
${[settings.phone1, settings.phone2].map(x => `<a class="wa" href="https://wa.me/${e(x)}">WhatsApp +${e(x)}</a>`).join('')}
<p class="foot">Soham Gondaliya, Brothers Event<br>brothersenterprise.help@gmail.com<br><img src="/elyvora.webp" alt="Elyvora Entertainment"></p></main>
<a class="float" href="https://wa.me/${e(settings.phone1)}">WhatsApp</a>
<script src="/main.js"></script></body></html>`);
}

async function ticket({ query, t, send, C, settings, head }) {
  const b = await C('bookings').findOne({ code: String(query.b || '') });
  if (!b) return send('Booking not found');
  const p = await C('packages').findOne({ _id: b.package_id });
  const msg = `Hello! I want to book passes for the Rajkot Live Concert.\nBooking ID: ${b.code}\nName: ${b.name}\nMobile: ${b.mobile}\nPass: ${p.name}\nQuantity: ${b.qty}\nTotal: ₹${b.total}\nPlease confirm my booking.`;
  let body;
  if (b.status === 'PAID') {
    const tickets = await C('tickets').find({ booking_id: b._id }).toArray();
    const title = ({raj:'Raj Gadhvi, 20 Dec 2026',sachet:'Sachet Parampara, 19 Dec 2026',combo:'Golden Deal'})[p.event];
    body = tickets.map((k, i) => `<div class="tk"><strong>${title}</strong><div class="qr" data-t="${k._id}"></div><p>${e(p.name)} · ${t('Entry for 1','1 વ્યક્તિ')} · #${i + 1}<br>${t('Show this QR at the gate. Used once only.','ગેટ પર આ QR બતાવો. એક જ વાર માન્ય.')}</p></div>`).join('') +
      `<button class="btn" onclick="print()">${t('Save as PDF','PDF સેવ કરો')}</button><script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script><script>document.querySelectorAll('.qr').forEach(d=>new QRCode(d,{text:d.dataset.t,width:200,height:200}))</script>`;
  } else if (b.status === 'PENDING') {
    body = `<p class="err">${t('Booking saved. Payment pending. Keep this page link.','બુકિંગ સેવ થયું. પેમેન્ટ બાકી છે. આ લિંક સાચવો.')}</p>` +
      (settings.qr ? `<img class="pay" src="${e(settings.qr)}" alt="Payment QR"><a class="wa" href="${e(settings.qr)}" download="payment-qr">${t('Save QR','QR સેવ કરો')}</a><button onclick="navigator.clipboard.writeText('paytmqr5m6o8j@ptys');this.textContent='Copied'">Copy UPI ID: paytmqr5m6o8j@ptys</button><p>${t('Pay','ચૂકવો')} ₹${b.total}</p>` : '') +
      [settings.phone1, settings.phone2].map(x => `<a class="wa" href="https://wa.me/${e(x)}?text=${encodeURIComponent(msg)}">${t('Send on WhatsApp','WhatsApp પર મોકલો')} +${e(x)}</a>`).join('');
  } else body = `<p class="err">${e(b.status)}</p>`;
  const confetti = query.new ? `<script>for(let i=0;i<70;i++){const c=document.createElement('i');c.className='conf';c.style.cssText='left:'+Math.random()*100+'vw;background:hsl('+Math.random()*360+' 90% 60%);animation-delay:'+Math.random()+'s';document.body.append(c)}</script>` : '';
  send(head('Booking ' + b.code) + `<main><h2>${e(b.name)}</h2><p>${e(p.name)} × ${b.qty} = ₹${b.total}<br>ID: ${b.code}</p>${body}</main>${confetti}</body></html>`);
}

async function admin({ query, post, cookies, cookie, csrf, token, send, redirect, client, C, settings, head, req, download }) {
  if (post && 'pass' in post) {
    await new Promise(r => setTimeout(r, 1000));
    if (process.env.ADMIN_PASS && same(post.pass, process.env.ADMIN_PASS)) {
      const exp = Date.now() + 43200000;
      cookie('admin', `${exp}.${sign(exp)}`, 43200);
      return redirect('/admin');
    }
  }
  if (!isAdmin(cookies)) return send(head('Admin') + `<main><form method="post" action="/admin">${csrf}<label>Password<input type="password" name="pass" required></label><button class="btn">Login</button></form></main>`);
  let msg = '';
  const a = post?.a;
  if (a === 'scan') {
    const k = await C('tickets').findOne({ _id: String(post.token) });
    const b = k && await C('bookings').findOne({ _id: k.booking_id });
    if (!b || b.status !== 'PAID') return send('❌ INVALID', 'text/plain; charset=utf-8');
    const p = await C('packages').findOne({ _id: b.package_id });
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    if (({sachet:'2026-12-19',raj:'2026-12-20'})[p.event] !== today) return send('❌ WRONG DATE', 'text/plain; charset=utf-8');
    const ok = (await C('tickets').updateOne({ _id: k._id, used_at: null }, { $set: { used_at: new Date() } })).modifiedCount;
    const used = ok ? null : (await C('tickets').findOne({ _id: k._id })).used_at;
    return send(`${ok ? '✅ VALID' : '⚠️ ALREADY USED ' + inr(used)} - ${b.name} (${p.name})`, 'text/plain; charset=utf-8');
  }
  if (a === 'status') {
    const next = ['PAID','PENDING','FAILED','CANCELLED'].includes(post.s) ? post.s : 'PENDING';
    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        msg = '';
        const o = { session };
        const code = String(post.code);
        const b = await C('bookings').findOne({ code }, o);
        if (!b) return;
        const p = await C('packages').findOne({ _id: b.package_id }, o);
        if (next === 'PAID' && b.status !== 'PAID') {
          const r = await C('packages').updateOne({ _id: p._id, stock: { $gte: b.qty } }, { $inc: { stock: -b.qty } }, o);
          if (!r.modifiedCount) { msg = 'Stock khatam hai'; return; }
          await C('tickets').insertMany(Array.from({ length: b.qty * p.people }, () => ({ _id: hex(16), booking_id: b._id, used_at: null })), o);
        } else if (next !== 'PAID' && b.status === 'PAID') {
          await C('packages').updateOne({ _id: p._id }, { $inc: { stock: b.qty } }, o);
          await C('tickets').deleteMany({ booking_id: b._id }, o);
        }
        await C('bookings').updateOne({ _id: b._id }, { $set: { status: next, txn: String(post.txn || '').slice(0, 80) } }, o);
      });
    } finally { await session.endSession(); }
  }
  if (a === 'pkg') await C('packages').updateOne({ _id: +post.id }, { $set: {
    name: String(post.name), info: String(post.info), info_gu: String(post.info_gu),
    price: Math.max(0, parseInt(post.price) || 0), people: Math.max(1, parseInt(post.people) || 1),
    stock: Math.max(0, parseInt(post.stock) || 0), active: !!post.active } });
  if (a === 'set') {
    for (const k of ['phone1','phone2','venue_raj','venue_sachet']) {
      settings[k] = String(post[k] || '').trim();
      await C('settings').updateOne({ _id: k }, { $set: { v: settings[k] } });
    }
    if (post.qrdata) {
      if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(post.qrdata) && post.qrdata.length < 1400000)
        await C('settings').updateOne({ _id: 'qr' }, { $set: { v: post.qrdata } });
      else msg = 'QR upload failed (PNG/JPG under 1 MB only)';
    }
  }
  const s = new RegExp(String(query.s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const filter = { $or: [{ name: s }, { mobile: s }, { code: s }] };
  if (query.st) filter.status = String(query.st);
  const packs = await C('packages').find().sort({ _id: 1 }).toArray();
  const byId = Object.fromEntries(packs.map(p => [p._id, p]));
  const rows = await C('bookings').find(filter).sort({ created: -1 }).toArray();
  if (query.csv) {
    const cell = v => { let x = String(v ?? ''); if (/^[=+\-@]/.test(x)) x = "'" + x; return `"${x.replace(/"/g, '""')}"`; };
    const lines = [['ID','Name','Mobile','Pass','Qty','Total','Status','Txn','Date'], ...rows.map(r => [r.code, r.name, r.mobile, byId[r.package_id]?.name, r.qty, r.total, r.status, r.txn, inr(r.created)])];
    download('bookings.csv'); return send('\uFEFF' + lines.map(l => l.map(cell).join(',')).join('\r\n'), 'text/csv; charset=utf-8');
  }
  const all = await C('bookings').find().toArray();
  const entries = await C('tickets').countDocuments({ used_at: { $ne: null } });
  const host = `https://${req.headers.host}`;
  send(head('Admin') + `<main><p class="err">${e(msg)}</p><div class="stats"><p>Bookings<b>${all.length}</b></p><p>Pending<b>${all.filter(x => x.status === 'PENDING').length}</b></p><p>Revenue<b>₹${all.filter(x => x.status === 'PAID').reduce((n, x) => n + x.total, 0)}</b></p><p>Entries<b>${entries}</b></p></div>
<details id="scan"><summary>📷 Gate scanner</summary><div id="cam"></div><h2 id="res"></h2></details>
<form action="/admin"><input name="s" placeholder="Name / mobile / ID" value="${e(query.s)}"><select name="st"><option value="">All</option><option>PENDING</option><option>PAID</option><option>FAILED</option><option>CANCELLED</option></select><button class="btn">Search</button> <a href="/admin?csv=1">Excel (CSV) download</a></form>
${rows.map(r => `<div class="card"><b>${e(r.name)}</b> · <a href="tel:${e(r.mobile)}">${e(r.mobile)}</a><br>${e(byId[r.package_id]?.name)} × ${r.qty} = ₹${r.total} · <mark>${r.status}</mark><br><small>${r.code} · ${inr(r.created)}</small>
<form method="post" action="/admin">${csrf}<input type="hidden" name="a" value="status"><input type="hidden" name="code" value="${r.code}"><input name="txn" placeholder="UTR / transaction no." value="${e(r.txn)}"><button class="btn" name="s" value="PAID">✔ Paid</button><button name="s" value="PENDING">Pending</button><button name="s" value="FAILED">Failed</button><button name="s" value="CANCELLED">Cancel</button></form>
${r.status === 'PAID' ? `<a class="wa" href="https://wa.me/91${e(r.mobile)}?text=${encodeURIComponent(`Your ticket: ${host}/ticket?b=${r.code}`)}">Send ticket on WhatsApp</a>` : ''}</div>`).join('')}
<details><summary>🎟 Passes, price, stock</summary>${packs.map(p => `<form method="post" action="/admin" class="card">${csrf}<input type="hidden" name="a" value="pkg"><input type="hidden" name="id" value="${p._id}">${[['name','Name'],['info','Details (English)'],['info_gu','Details (Gujarati)'],['price','Price ₹'],['people','People per pass'],['stock','Passes left']].map(([k, l]) => `<label>${l}<input name="${k}" value="${e(p[k])}"></label>`).join('')}<label class="check"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}> Show on website</label><button class="btn">Save</button></form>`).join('')}</details>
<details><summary>⚙ Numbers, venue, payment QR</summary><form method="post" action="/admin">${csrf}<input type="hidden" name="a" value="set">${['phone1','phone2','venue_raj','venue_sachet'].map(k => `<label>${k}<input name="${k}" value="${e(settings[k])}"></label>`).join('')}<label>Payment QR<input type="file" id="qrfile" accept="image/png,image/jpeg,image/webp"></label><input type="hidden" name="qrdata" id="qrdata"><button class="btn">Save</button></form></details></main>
<script src="https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js"></script><script>
qrfile.onchange=()=>{const r=new FileReader();r.onload=()=>qrdata.value=r.result;r.readAsDataURL(qrfile.files[0])};
let last='';scan.addEventListener('toggle',()=>{if(window.sc)return;window.sc=new Html5QrcodeScanner('cam',{fps:10,qrbox:220});sc.render(async v=>{if(v===last)return;last=v;res.textContent=await(await fetch('/admin',{method:'POST',body:new URLSearchParams({a:'scan',token:v,csrf:'${e(token)}'})})).text()})})</script></body></html>`);
}
