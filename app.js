{
const db = window.db;
const CLIENT_BASE = 'https://home.alorateam.com';
const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pdate = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const TODAY = () => iso(new Date());
const fmtDay = s => { const d = pdate(s); const t = TODAY(); if (s === t) return 'Today'; if (s === iso(addDays(new Date(), 1))) return 'Tomorrow'; return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
const money = n => { const v = Math.round(Number(n) || 0); return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString(); };
const monthKey = s => String(s).slice(0, 7);
const DONE = ['finished'], DEAD = ['skipped', 'cancelled'], OPEN = ['scheduled', 'on_the_way', 'arrived'];
const REQ = { reschedule: 'Change date', skip: 'Skip next visit', pause: 'Pause', resume: 'Resume', cancel: 'Cancel membership', detail_change: 'Change request' };
const VSTAT = [['scheduled', 'Scheduled'], ['on_the_way', 'On the way'], ['arrived', 'Arrived'], ['finished', 'Finished'], ['skipped', 'Skipped'], ['cancelled', 'Cancelled']];
const ZB_BADGE = '<span class="pill" style="background:#e8f1fe;color:#2f7bec">Zenbooker</span>';
const MSTAT = [['active', 'Active'], ['paused', 'Paused'], ['cancelled', 'Cancelled']];

// ---------- hub-only saved state ----------
const LS = (k, d) => window.HUB[k] ?? d;
const SV = (k, v) => { window.HUB[k] = v; window.saveHub(); };
let inv = LS('alora-inv', [['All-purpose cleaner', 3, 4, 9], ['Glass cleaner', 1, 3, 7], ['pH-neutral stone cleaner', 2, 2, 14], ['Microfiber cloths', 38, 40, 1], ['Mop pads', 10, 8, 3], ['Trash bags (box)', 2, 2, 12], ['Shoe covers (box)', 1, 2, 10], ['Lavender diffuser oil', 1, 2, 11]]);
let equip = LS('alora-equip', [['Vacuum 1', 'Filter washed monthly', 'OK'], ['Vacuum 2', 'Filter washed monthly', 'OK'], ['Uniforms', 'Check sets each month', 'OK']]);
let ladder = LS('alora-ladder', [['Now', 'You drive the crew in the Alora car until 15 visits a month. You don\'t clean.'], ['15/mo', 'Hire a cleaning lead who drives the Alora car to every visit.'], ['25–30/mo', 'Lead goes only on first visits. Backup cleaners in their own car do repeats.']]);
let reorder = new Set(LS('alora-re', [])), supplyDay = LS('alora-sday', iso(addDays(new Date(), 3)));
let avail = LS('alora-avail', {});
let growth = LS('alora-growth', { weeks: {}, goals: { ads: 150, reviews: 3, bookings: 2, collabs: 2, posts: 3, stories: 7 } }), gWeek = null, editGoals = false;
let kit = LS('alora-kit', {"caddy": ["Dawn solution spray", "Mold and mildew spray", "Heavy duty degreaser spray", "Bleach spray", "Pink Stuff diluted spray", "ZEP disinfectant spray", "Glass cleaner", "Easy-Off", "Stainless steel spray", "5 blue microfiber cloths (shine, streak free)", "15 black microfiber cloths (bathroom only)", "5 yellow microfiber cloths (kitchen)", "15 white microfiber cloths (general cleaning)", "Small bag for dirty cloths", "3 non-scratch scrub sponges", "4 pairs of gloves", "3 pairs of shoe covers", "1 grout brush", "1 squeegee", "1 duster", "1 scrub brush", "Clorox wand with 3 refills", "10 small bags", "2 large bags", "Scent for the house"], "trunk": ["Vacuum", "Vacuum filters (4)", "Vacuum bags (30)", "Vacuum cloth bags (3)", "Mop with microfiber pads (10)", "5 buckets", "Extendable pole with duster head", "30 black microfiber cloths", "30 blue microfiber cloths", "30 yellow microfiber cloths", "50 white microfiber cloths", "2 bags for dirty rags", "100 sponges", "200 gloves", "Dawn concentrated refill", "Mold and mildew refill", "Heavy duty degreaser refill", "Bleach refill", "2 Pink Stuff refills", "ZEP disinfectant refill", "2 glass cleaners", "2 Easy-Off", "100 shoe covers", "4 grout brushes", "3 scrub brushes", "2 dusters", "Box of small bags", "Box of large bags", "1 paper towel roll", "Clean uniforms (2 S, 2 M, 1 L)", "Air filter"], "inside": ["Sanitizing wipes", "Water and snacks", "Scents kit", "Alora treats or thank-you cards"]});
let kitCk = LS('alora-kitck', {}), kitTab = 'caddy', editKit = false;
const KITS = [['caddy', 'Caddy Main'], ['trunk', 'Trunk'], ['inside', 'Inside car']];
let hireCk = LS('alora-hire', {});
let pipe = LS('alora-pipe', {});
let costs = LS('alora-costs', { rate: 25, hours: 3, cleaners: 2, supplies: 12, fixed: 700, revGoal: 4350 });
let prices = LS('alora-prices', { 'Deep Reset': [210, 30, 50, 20], 'Monthly': [180, 22, 36, 15], 'Biweekly': [160, 20, 30, 12], 'Weekly': [145, 18, 29, 12] });
const saveAll = () => { SV('alora-inv', inv); SV('alora-equip', equip); SV('alora-ladder', ladder); SV('alora-re', [...reorder]); SV('alora-sday', supplyDay); SV('alora-avail', avail); SV('alora-growth', growth); SV('alora-kit', kit); SV('alora-kitck', kitCk); SV('alora-hire', hireCk); SV('alora-pipe', pipe); SV('alora-costs', costs); SV('alora-prices', prices); };

// ---------- daily checklist (Alora Ops database) ----------
const OPS0 = { dailyEngines: [{ id: 'outreach', title: 'Outreach', color: '#3B9EE8', tasks: [{ id: 'o1', text: 'Send 15 DMs to influencers for collab', tag: '×15' }, { id: 'o2', text: 'Send 5 collab pitches to real estate agents', tag: '×5' }, { id: 'o3', text: 'Follow up — past customers, emails, DMs' }, { id: 'o4', text: 'Promote on Nextdoor — 20 min' }] }, { id: 'conversion', title: 'Conversion', color: '#F2A840', tasks: [{ id: 'c1', text: 'Call leads — customers, agents, PMs' }, { id: 'c2', text: 'Answer Google reviews' }, { id: 'c3', text: 'Send appreciation to returning customers' }] }, { id: 'ops', title: 'Ops', color: '#5DBF9A', tasks: [{ id: 'p1', text: 'Assign cleaners for upcoming bookings' }, { id: 'p2', text: 'Check car supplies and inventory' }, { id: 'p3', text: 'Check quality + ask new customers for Google review' }] }, { id: 'content', title: 'Content', color: '#9B8FE0', tasks: [{ id: 'cn1', text: 'Upload job site story or get photo from cleaner' }, { id: 'cn2', text: 'Engage on social — 30 likes, 10 comments' }] }], weeklyTasks: [], monthlyTasks: [], completions: {} };
let OPS = window.OPSDATA || OPS0, opsEdit = false, opsDay = new Date();
const wkey = d => { const m = new Date(d), w = m.getDay(); m.setDate(m.getDate() - (w === 0 ? 6 : w - 1)); return 'week-' + iso(m); };
const mkey = d => `month-${d.getFullYear()}-${d.getMonth() + 1}`;
const isSat = d => d.getDay() === 6, is30 = d => d.getDate() === Math.min(30, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate());
const saveOps = () => window.saveOps(OPS);

// ---------- live data from the customer database ----------
let D = { customers: [], visits: [], areas: [], msgs: [], touchups: [], requests: [], team: [], ct: [], settings: {}, photos: [] };
const q = async p => { const { data, error } = await p; if (error) throw error; return data; };
async function loadAll() {
  const since = iso(addDays(new Date(), -200));
  const [customers, visits, areas, msgs, touchups, requests, team, ct, settings, photos, zbl, recurring, todos] = await Promise.all([
    q(db.from('customers').select('*').order('created_at')),
    q(db.from('visits').select('*').gte('scheduled_date', since).order('scheduled_date')),
    q(db.from('care_areas').select('*').order('sort')),
    q(db.from('messages').select('*').order('created_at', { ascending: false }).limit(500)),
    q(db.from('touchups').select('*').order('created_at', { ascending: false })),
    q(db.from('requests').select('*').order('created_at', { ascending: false })),
    q(db.from('team_members').select('*').order('name')),
    q(db.from('customer_team').select('*')),
    q(db.from('app_settings').select('*').eq('id', 1).maybeSingle()),
    q(db.from('visit_photos').select('id,visit_id,customer_id,url,path').gte('created_at', since + 'T00:00:00')),
    q(db.from('zenbooker_events').select('received_at').order('id', { ascending: false }).limit(1)).catch(() => []),
    q(db.from('zenbooker_recurring').select('*')).catch(() => []),
    q(db.from('hub_events').select('*').gte('event_date', since).order('event_date')).catch(() => [])
  ]);
  D = { customers, visits, areas, msgs, touchups, requests, team, ct, settings: settings || {}, photos, zbLast: (zbl[0] || {}).received_at, recurring, todos };
}
const cust = id => D.customers.find(c => c.id === id) || {};
const homeName = c => c.home_name || [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Home';
const town = c => { const p = String(c.address || '').split(',').map(s => s.trim()).filter(s => s && !/^(usa|us|united states)$/i.test(s)); if (!p.length) return 'No address yet'; while (p.length > 1 && /^([A-Za-z]{2}|georgia)(\s+\d{5}(-\d{4})?)?$/i.test(p[p.length - 1])) p.pop(); return p.length > 1 ? p[p.length - 1] : p[0]; };
const teamNames = ids => (ids || []).map(id => (D.team.find(t => t.id === id) || {}).name).filter(Boolean).join(' + ') || 'No crew yet';
const areaNames = ids => (ids || []).map(id => (D.areas.find(a => a.id === id) || {}).name).filter(Boolean);
const focusOf = v => { const a = areaNames(v.priorities); return a.length ? 'Deep clean + ' + a.join(', ') : (v.client_request ? 'Deep clean · ' + v.client_request : 'Full deep clean'); };
const finished = () => D.visits.filter(v => v.status === 'finished');
const upcoming = () => D.visits.filter(v => OPEN.includes(v.status)).sort((a, b) => (a.scheduled_date + (a.window_label || '')).localeCompare(b.scheduled_date + (b.window_label || '')));
// ----- planned visits from Zenbooker recurring bookings (Zenbooker only creates the next job or two) -----
const WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
function occurrences(r, fromIso, toIso) {
  if (!r.rrule || !r.recur_from) return [];
  const rule = Object.fromEntries(String(r.rrule).replace(/^RRULE:/i, '').split(';').map(x => x.split('=')));
  const start = new Date(r.recur_from); const s0 = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const n = Math.max(1, +rule.INTERVAL || 1); const out = []; const until = pdate(toIso); const from = pdate(fromIso);
  const time = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if ((rule.FREQ || '').toUpperCase() === 'WEEKLY') {
    const days = (rule.BYDAY ? rule.BYDAY.split(',') : [Object.keys(WD).find(k => WD[k] === s0.getDay())]).map(x => WD[x.slice(-2)]);
    const mon0 = addDays(s0, -((s0.getDay() + 6) % 7));
    for (let d = new Date(s0); d <= until; d = addDays(d, 1)) { const wk = Math.round((addDays(d, -((d.getDay() + 6) % 7)) - mon0) / 6048e5); if (wk % n === 0 && days.includes(d.getDay()) && d >= from) out.push([iso(d), time]); }
  } else if ((rule.FREQ || '').toUpperCase() === 'MONTHLY') {
    const day = +(rule.BYMONTHDAY || s0.getDate());
    for (let m = 0; m < 48; m += n) { const y = s0.getFullYear(), mo = s0.getMonth() + m; const last = new Date(y, mo + 1, 0).getDate(); const d = new Date(y, mo, Math.min(day, last)); if (d > until) break; if (d >= s0 && d >= from) out.push([iso(d), time]); }
  }
  return out;
}
function planned() {
  const T = TODAY(), end = iso(addDays(new Date(), 120)), outv = [];
  for (const r of (D.recurring || [])) { if (/cancel/i.test(r.status || '')) continue;
    const c = D.customers.find(x => x.zenbooker_customer_id && x.zenbooker_customer_id === r.customer_zb_id);
    const real = c ? D.visits.filter(v => v.customer_id === c.id && !DEAD.includes(v.status)).map(v => pdate(v.scheduled_date)) : [];
    for (const [d, t] of occurrences(r, T, end)) { const dd = pdate(d); if (real.some(x => Math.abs(x - dd) < 3.5 * 864e5)) continue;
      outv.push({ id: 'p_' + r.id + '_' + d, planned: true, rid: r.id, customer_id: c ? c.id : null, _name: c ? null : (r.customer_name ? r.customer_name.replace(/\b\w/g, m => m.toUpperCase()).replace(/\B\w+/g, m => m.toLowerCase()) + ' (new)' : 'New client'), scheduled_date: d, window_label: t, status: 'scheduled', team_ids: [], priorities: [], summary: r.summary }); }
  }
  return outv;
}
const ahead = () => upcoming().concat(planned()).sort((a, b) => (a.scheduled_date + (a.window_label || '')).localeCompare(b.scheduled_date + (b.window_label || '')));
const vName = v => v._name || homeName(cust(v.customer_id));
const planLabel = c => c.cadence_days ? (c.cadence_days <= 7 ? 'Weekly' : c.cadence_days <= 14 ? 'Biweekly' : 'Monthly') : (c.plan_name || 'Plan');

// ---------- shell ----------
const ic = {
  today: '<path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  schedule: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  homes: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  quality: '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.4.2 4 1.9 4.5 5"/>',
  supplies: '<path d="M9 3h6v4l2 3v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10l2-3z"/><path d="M7 13h10"/>',
  bookings: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h5M15 16l2 2 3-4"/>',
  money: '<rect x="2.5" y="6" width="19" height="13" rx="3"/><circle cx="12" cy="12.5" r="2.8"/>',
  apps: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  playbook: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>'
};
const tabs = [['today', 'Today'], ['schedule', 'Schedule'], ['homes', 'Homes'], ['quality', 'Quality'], ['team', 'Team'], ['supplies', 'Supplies'], ['bookings', 'Bookings'], ['money', 'Money'], ['apps', 'Apps'], ['playbook', 'Playbook']];
const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ic[k]}</svg>`;
const nav = $('#nav'), view = $('#view'), toastEl = $('#toast');
nav.insertAdjacentHTML('beforeend', tabs.map(([k, n]) => `<button data-t="${k}">${svg(k)}${n}</button>`).join('') + '<div class="foot"><span id="sync">Saved</span> · <button id="signout" style="background:none;border:0;color:inherit;text-decoration:underline;padding:0;font:inherit;cursor:pointer">Sign out</button><br><button id="refresh" style="background:none;border:0;color:inherit;text-decoration:underline;padding:0;font:inherit;cursor:pointer">Refresh data</button></div>');
document.body.insertAdjacentHTML('beforeend', '<div id="drawer"></div>');
const drawerEl = $('#drawer');
const toast = (m, bad) => { toastEl.textContent = m; toastEl.style.background = bad ? '#e5484d' : ''; toastEl.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove('on'), 2200); };
const top = (t, s, right = '') => `<div class="top"><div><h1>${t}</h1><div class="sub">${s}</div></div>${right}</div>`;
const kpi = (l, v, n, cls = '') => `<div class="card kpi ${cls}"><span>${l}</span><b>${v}</b>${n ? `<small>${n}</small>` : ''}</div>`;
const P = (t, c = '') => `<span class="pill ${c}">${t}</span>`;
const row = (t, m, r = '') => `<div class="row"><div class="grow"><div class="t">${t}</div>${m ? `<div class="m">${m}</div>` : ''}</div>${r}</div>`;
const inp = 'font:inherit;font-size:16px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);width:100%';
const sbtn = 'min-height:36px;padding:4px 14px';
const empty = t => `<div class="m" style="color:var(--mute);padding:10px 0">${t}</div>`;
async function act(fn, ok) { try { await fn(); if (ok) toast(ok); return true; } catch (e) { console.error(e); toast(e.message || 'Something went wrong', true); return false; } }

// ---------- generic form fields ----------
function fieldsHTML(F, o, lock = []) {
  return `<div class="ff">${F.map(f => { const [k, l, t = 'text', opts] = f; const v = o[k] ?? ''; const id = 'f_' + k; const dis = lock.includes(k) ? ' disabled' : '';
    const full = t === 'area' ? ' full' : '';
    const ctl = t === 'area' ? `<textarea id="${id}" data-f="${k}" rows="3" style="${inp}"${dis}>${esc(v)}</textarea>`
      : t === 'select' ? `<select id="${id}" data-f="${k}" style="${inp}"${dis}>${opts.map(([a, b]) => `<option value="${esc(a)}" ${String(v) === String(a) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`
      : t === 'check' ? `<input id="${id}" type="checkbox" data-f="${k}" ${v ? 'checked' : ''} style="width:22px;height:22px"${dis}>`
      : `<input id="${id}" data-f="${k}" type="${t}" value="${esc(v)}" style="${inp}" ${t === 'number' ? 'step="any"' : ''}${dis}>`;
    return `<label class="fl${full}"><span>${esc(l)}</span>${ctl}</label>`; }).join('')}</div>`;
}
function readFields(box, F) {
  const o = {}; for (const [k, , t = 'text'] of F) { const el = box.querySelector(`[data-f="${k}"]`); if (!el || el.disabled) continue;
    if (t === 'check') o[k] = el.checked; else if (t === 'number') o[k] = el.value === '' ? null : Number(el.value); else o[k] = el.value.trim() === '' ? null : el.value.trim(); }
  return o;
}
function drawer(title, body, wide) {
  drawerEl.innerHTML = `<div class="drawer" data-close="1"><div class="card dcard ${wide ? 'wide' : ''}" role="dialog" aria-label="${esc(title)}"><div class="dh"><h2 style="margin:0">${esc(title)}</h2><button class="x" data-close="1" aria-label="Close">×</button></div><div class="db">${body}</div></div></div>`;
}
const closeDrawer = () => { drawerEl.innerHTML = ''; };
drawerEl.addEventListener('click', e => { if (e.target.dataset.close) closeDrawer(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

// ---------- views ----------
const V = {};

// ----- car restock & prep: due after every finished cleaning until marked done -----
function carState() {
  const readyAt = LS('car-ready', null);
  const doneAfter = finished().filter(v => v.finished_at && (!readyAt || new Date(v.finished_at) > new Date(readyAt))).sort((a, b) => new Date(b.finished_at) - new Date(a.finished_at));
  return { due: doneAfter.length > 0, last: doneAfter[0], count: doneAfter.length, readyAt };
}
function carCard() {
  const s = carState();
  if (s.due) return `<div class="carcard due"><div class="grow"><div class="ct">Car restock & prep is due</div><div class="cm">After ${esc(homeName(cust(s.last.customer_id)))} (${fmtDay(iso(new Date(s.last.finished_at)))})${s.count > 1 ? ` and ${s.count - 1} more cleaning${s.count > 2 ? 's' : ''}` : ''}. Restock supplies, bag dirty microfiber, empty trash, charge the car.</div></div><button class="btn carbtn" data-carready="1">Car is ready ✓</button></div>`;
  return `<div class="carcard ok"><div class="grow"><div class="ct">Car is ready</div><div class="cm">${s.readyAt ? 'Prepped ' + new Date(s.readyAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Marks itself due after each finished cleaning.'}</div></div></div>`;
}

V.today = () => {
  const T = TODAY();
  const todays = D.visits.filter(v => v.scheduled_date === T && !DEAD.includes(v.status));
  const next = upcoming().filter(v => v.scheduled_date > T).slice(0, 10);
  const weekEnd = iso(addDays(new Date(), 7 - ((new Date().getDay() + 6) % 7)));
  const thisWeek = D.visits.filter(v => v.scheduled_date >= T && v.scheduled_date < weekEnd && !DEAD.includes(v.status)).length;
  const active = D.customers.filter(c => c.status === 'active').length;
  const rated = finished().filter(v => v.rating); const avg = rated.length ? (rated.reduce((t, v) => t + v.rating, 0) / rated.length).toFixed(1) : '—';
  const openTu = D.touchups.filter(t => t.status === 'open');
  const rc = openTu.length;
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const step = v => v.status === 'scheduled' ? ['on_the_way', 'Mark on the way'] : v.status === 'on_the_way' ? ['arrived', 'Mark arrived'] : v.status === 'arrived' ? ['finish', 'Finish visit'] : null;
  return `${top(`${hello}, Andres`, new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + ' · here is what is next')}
  ${carState().due ? carCard() : ''}<div class="hero next"><div><div class="k">Today · ${todays.length} visit${todays.length === 1 ? '' : 's'}</div>
  ${todays.length ? todays.map(v => { const c = cust(v.customer_id); const s = step(v); return `<div class="visit"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><button class="lnk" data-home="${c.id}" style="font-weight:800;font-size:22px">${esc(homeName(c))}</button><div style="font-weight:700">${esc(v.window_label || '')}</div></div><div class="k">${esc(town(c))}${c.beds ? ` · ${+c.beds} bd · ${+c.baths || 0} ba` : ''} · ${esc(planLabel(c))}</div>
  <div style="margin-top:8px"><span class="k">Focus</span> <b class="inl">${esc(focusOf(v))}</b></div><div><span class="k">Crew</span> <b class="inl">${esc(teamNames(v.team_ids))}</b></div>
  <div class="k" style="margin-top:4px">${esc([c.entry_notes ? 'Entry: ' + c.entry_notes : '', c.pets ? 'Pets: ' + c.pets : ''].filter(Boolean).join(' · ') || c.address || '')}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${v.status === 'finished' ? '<span class="pill" style="background:#fff;color:#1d8a52">✓ Finished</span>' : s ? `<button class="btn wbtn" data-vstep="${v.id}:${s[0]}">${s[1]}</button>` : ''}<button class="btn wbtn ghost" data-visit="${v.id}">Open visit</button></div></div>`; }).join('')
  : `<div class="visit"><div style="font-weight:800;font-size:22px">No visits today</div><div class="k">${next[0] ? 'Next: ' + esc(homeName(cust(next[0].customer_id))) + ' · ' + fmtDay(next[0].scheduled_date) : 'Nothing scheduled yet'}</div><button class="btn wbtn" style="margin-top:10px" data-newvisit="${T}">+ Add a visit</button></div>`}</div>
  <div class="list10"><div style="font-weight:700;margin-bottom:6px">${next.length > 1 ? 'Next ' + next.length + ' visits' : 'Next visit'}</div>${next.length ? next.map(v => { const c = cust(v.customer_id); return `<button class="v" ${v.planned ? `data-planned="${esc(v.summary || '')}"` : `data-visit="${v.id}"`}><span class="when"><b>${fmtDay(v.scheduled_date)}</b>${esc(v.window_label || '')}</span><span class="grow"><b>${esc(vName(v))}</b><span>${v.planned ? 'Planned · ' + esc(v.summary || 'recurring') : esc(town(c)) + ' · ' + esc(teamNames(v.team_ids))}</span></span>${v.planned ? P('Planned', 'a') : P(planLabel(c), 'g')}</button>`; }).join('') : '<div style="color:#6b7a90;padding:8px 0">No upcoming visits. Add one from Schedule.</div>'}</div></div>
  <div class="grid g4" style="margin-bottom:16px">${kpi('Visits today', '' + todays.length, thisWeek + ' this week')}${kpi('Active members', '' + active, 'Of ' + D.customers.length + ' homes')}${kpi('Avg rating', avg === '—' ? '—' : avg + '★', rated.length + ' ratings')}<div class="card kpi ${rc ? 'bad' : ''}"><span>Re-clean requests</span><b>${rc ? rc : '0 ✓'}</b><small style="${rc ? '' : 'color:var(--ink)'}">${rc ? 'Fix within 24 hrs' : 'All clear'}</small></div></div>
  <div class="grid g2" style="align-items:start">${checklist()}${needsYou()}</div>`;
};

function needsYou() {
  const items = [];
  D.touchups.filter(t => t.status === 'open').forEach(t => { const c = cust(t.customer_id); items.push(`<div class="row"><div class="grow"><div class="t">Re-clean request · ${esc(homeName(c))}</div><div class="m">${esc([t.areas, t.note].filter(Boolean).join(': ') || 'No details')} · ${fmtDay(iso(new Date(t.created_at)))}</div></div><button class="btn soft" style="${sbtn}" data-tu="${t.id}:scheduled">Scheduled</button><button class="btn" style="${sbtn}" data-tu="${t.id}:done">Done</button></div>`); });
  D.requests.filter(r => r.status === 'open').forEach(r => { const c = cust(r.customer_id); items.push(`<div class="row"><div class="grow"><div class="t">${esc(REQ[r.kind] || r.kind)} · ${esc(homeName(c))}</div><div class="m">${esc(r.details || '')} · ${fmtDay(iso(new Date(r.created_at)))}</div></div><button class="btn soft" style="${sbtn}" data-req="${r.id}:declined">Decline</button><button class="btn" style="${sbtn}" data-req="${r.id}:done">Done</button></div>`); });
  (D.todos || []).filter(x => !x.done && x.event_date <= TODAY()).forEach(x => { items.push(`<div class="row"><div class="grow"><div class="t">To-do · ${esc(x.title)}</div><div class="m">${x.event_date < TODAY() ? 'Overdue · ' : ''}${fmtDay(x.event_date)}${x.start_time ? ' · ' + esc(x.start_time) : ''}${x.notes ? ' · ' + esc(x.notes.slice(0, 80)) : ''}</div></div><button class="btn soft" style="${sbtn}" data-todo="${x.id}">Open</button><button class="btn" style="${sbtn}" data-tododone="${x.id}">Done</button></div>`); });
  const unread = {}; D.msgs.filter(m => m.sender !== 'alora' && !m.read_by_admin).forEach(m => { (unread[m.customer_id] = unread[m.customer_id] || []).push(m); });
  Object.entries(unread).forEach(([cid, ms]) => { const c = cust(cid); items.push(`<div class="row"><div class="grow"><div class="t">${ms.length} new message${ms.length > 1 ? 's' : ''} · ${esc(homeName(c))}</div><div class="m">“${esc(ms[0].body.slice(0, 90))}”</div></div><button class="btn" style="${sbtn}" data-home="${cid}" data-htab="messages">Reply</button></div>`); });
  return `<div class="card"><h2>Needs you</h2>${items.length ? items.join('') : empty('All clear ✓ Nothing waiting on you.')}</div>`;
}

// ----- Schedule -----
// ----- Google Calendar events for the shown week (read back into the hub) -----
let GC = {};
function loadGC(ws, n = 7) {
  if (GC[ws]) return; GC[ws] = { loading: true };
  const from = pdate(ws), to = addDays(from, n);
  db.functions.invoke('gcal-sync', { body: { list: true, from: from.toISOString(), to: to.toISOString() } }).then(async ({ data, error }) => {
    let b = data; if (error) { try { b = await error.context.json(); } catch { b = { error: error.message }; } }
    GC[ws] = b && b.ok ? { events: b.events } : { err: (b && (b.skipped ? 'Google Calendar not connected yet' : b.error)) || 'Could not read Google Calendar' };
    if (cur === 'schedule' && gridStart() === ws) show();
  }).catch(e => { GC[ws] = { err: e.message }; if (cur === 'schedule') show(); });
}
const gcDate = e => e.allDay ? String(e.start).slice(0, 10) : iso(new Date(e.start));
const gcTime = e => e.allDay ? 'All day' : new Date(e.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
let monthStart = TODAY().slice(0, 8) + '01';
const gridStart = () => { const d = pdate(monthStart); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
V.schedule = () => {
  const gs = pdate(gridStart()), ms = pdate(monthStart), mEnd = new Date(ms.getFullYear(), ms.getMonth() + 1, 0);
  const nDays = Math.ceil(((mEnd - gs) / 864e5 + 1) / 7) * 7, days = [...Array(nDays)].map((_, i) => iso(addDays(gs, i)));
  const inWeek = D.visits.filter(v => v.scheduled_date >= days[0] && v.scheduled_date <= days[days.length - 1] && !DEAD.includes(v.status));
  const wk0 = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); })(), wk1 = iso(addDays(pdate(wk0), 6));
  const thisWeek = D.visits.filter(v => v.scheduled_date >= wk0 && v.scheduled_date <= wk1 && !DEAD.includes(v.status)).length;
  const mk = monthStart.slice(0, 7);
  const m = monthKey(TODAY()); const monthCount = D.visits.filter(v => monthKey(v.scheduled_date) === m && !DEAD.includes(v.status)).length;
  const doneMonth = D.visits.filter(v => monthKey(v.scheduled_date) === m && v.status === 'finished').length;
  const run = [...reorder]; loadGC(days[0], nDays); const gc = GC[days[0]] || {};
  return `${top('Schedule', 'Live from Zenbooker · ' + (D.zbLast ? 'last update ' + new Date(D.zbLast).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'waiting for the first update'), `<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn soft" style="text-decoration:none;display:inline-flex;align-items:center" href="https://calendar.google.com/calendar/r?authuser=aloracleaningsolutions@gmail.com" target="_blank" rel="noopener">Open Google Calendar</a><button class="btn soft" data-gcal="1">Resync calendar</button><button class="btn soft" data-newtodo="${TODAY()}">+ To-do</button><button class="btn" data-newvisit="${TODAY()}">+ Add visit</button></div>`)}
  <div class="grid g4" style="margin-bottom:16px">${kpi('Visits this week', '' + thisWeek, 'Capacity 12 (2 a day)')}${kpi('Booked this month', '' + monthCount, 'Hire a lead at 15')}${kpi('Finished this month', '' + doneMonth)}${kpi('Supply run', run.length ? run.length + ' item' + (run.length > 1 ? 's' : '') : 'None', run.length ? fmtDay(supplyDay) : 'Tap Reorder in Supplies')}</div>
  <div class="card scroll"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px"><h2 style="margin:0">${ms.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2><div style="display:flex;gap:6px"><button class="btn soft" style="${sbtn}" data-mo="-1" aria-label="Previous month">‹</button><button class="btn soft" style="${sbtn}" data-mo="0">This month</button><button class="btn soft" style="${sbtn}" data-mo="1" aria-label="Next month">›</button></div></div>
  <div class="mhead">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<div>${x}</div>`).join('')}</div>
  <div class="week month">${days.map(d => { const vs = inWeek.filter(v => v.scheduled_date === d); return `<div class="day ${d === TODAY() ? 'is-today' : ''} ${d.slice(0, 7) !== mk ? 'out' : ''}"><div class="d"><span>${pdate(d).getDate()}</span><button class="dadd" data-dayadd="${d}" aria-label="Add on ${d}">+</button></div>${vs.map(v => v.planned ? `<button class="e plan" data-planned="${esc(v.summary || '')}">${esc(vName(v))}<small>${esc(v.window_label || '')} · planned</small></button>` : `<button class="e ${v.status === 'finished' ? 'fin' : ''}" data-visit="${v.id}">${v.zenbooker_job_id ? '<i class="zbdot" title="From Zenbooker"></i>' : ''}${esc(homeName(cust(v.customer_id)))}<small>${esc(v.window_label || '')}${v.status === 'finished' ? ' · ✓' : ''}</small></button>`).join('')}${(D.todos || []).filter(x => x.event_date === d).map(x => `<button class="e todo ${x.done ? 'fin' : ''}" data-todo="${x.id}">${x.done ? '✓ ' : ''}${esc(x.title)}<small>${esc(x.start_time || 'Any time')} · to-do</small></button>`).join('')}${(gc.events || []).filter(e => e.alora !== 'visit' && e.alora !== 'todo' && gcDate(e) === d).map(e => `<a class="e ${e.alora === 'series' ? 'plan' : 'gev'}" href="${esc(e.link)}" target="_blank" rel="noopener" title="Open in Google Calendar">${esc(e.summary)}<small>${gcTime(e)}${e.alora === 'series' ? ' · recurring' : ' · Google'}</small></a>`).join('')}${d === supplyDay && run.length ? `<button class="e sup" data-t2="supplies"><b>Supply run · ${run.length}</b><br>${run.map(esc).join('<br>')}</button>` : ''}</div>`; }).join('')}</div>
  <div class="sub" style="margin-top:12px">${P('Visit')} ${P('Finished', 'g')} <span class="pill" style="background:#eaf2ff;color:#1d4fa8">To-do</span> <span class="pill" style="background:var(--bg);color:var(--mute)">Google Calendar</span> ${gc.loading ? 'Loading Google Calendar…' : gc.err ? esc(gc.err) + '.' : 'Showing your Google Calendar too.'} Visits and to-dos also go to your Google Calendar. Tap a visit to change its crew or focus; customers see changes in their app.</div></div>`;
};

// ----- Homes -----
let homeFilter = 'active';
V.homes = () => {
  const f = [['active', 'Active'], ['paused', 'Paused'], ['cancelled', 'Cancelled'], ['all', 'All']];
  return `${top('Homes', D.customers.length + ' homes · new Zenbooker customers appear here automatically', '<button class="btn soft" data-newhome="1">+ New client (not in Zenbooker)</button>')}
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;align-items:center"><input id="q" type="search" placeholder="Search name, area or plan" style="${inp};max-width:340px;padding:11px 14px;background:var(--card)">
  <div class="seg">${f.map(([k, l]) => `<button data-hf="${k}" class="${k === homeFilter ? 'on' : ''}">${l} <span>${k === 'all' ? D.customers.length : D.customers.filter(c => c.status === k).length}</span></button>`).join('')}</div></div>
  <div class="tiles" id="homeGrid">${homeTiles('')}</div>`;
};
function homeTiles(t) {
  const list = D.customers.filter(c => (homeFilter === 'all' || c.status === homeFilter) && (!t || (homeName(c) + ' ' + (c.first_name || '') + ' ' + (c.last_name || '') + ' ' + (c.address || '') + ' ' + (c.plan_name || '')).toLowerCase().includes(t))).sort((x, y) => ({ active: 0, paused: 1, cancelled: 2 }[x.status] ?? 3) - ({ active: 0, paused: 1, cancelled: 2 }[y.status] ?? 3) || homeName(x).localeCompare(homeName(y)));
  return list.map(c => { const nv = upcoming().find(v => v.customer_id === c.id); return `<button class="tile ${c.status !== 'active' ? 'dim' : ''}" data-home="${c.id}"><b><i class="sdot ${c.status === 'paused' ? 'p' : c.status === 'cancelled' ? 'x' : 'a'}" title="${esc(c.status)}${c.zenbooker_customer_id ? ' · from Zenbooker' : ''}"></i>${esc(homeName(c))}</b><span>${esc(town(c))}</span><span class="tl"><em class="${c.status === 'paused' ? 'a' : c.status === 'cancelled' ? 'p' : ''}">${c.status === 'active' ? esc(planLabel(c)) : esc(c.status)}</em><i>${nv ? fmtDay(nv.scheduled_date) : '—'}</i></span></button>`; }).join('') || empty(D.customers.length ? 'No homes match.' : 'No homes yet. Tap + New client.');
}
const CF = [['first_name', 'First name'], ['last_name', 'Last name'], ['home_name', 'Home name'], ['phone', 'Phone', 'tel'], ['email', 'Email', 'email'], ['address', 'Address'],
  ['status', 'Membership status', 'select', MSTAT], ['plan_name', 'Plan name'], ['cadence_days', 'Every how many days', 'number'], ['price', 'Price per visit ($)', 'number'], ['default_window', 'Arrival window'],
  ['beds', 'Bedrooms', 'number'], ['baths', 'Bathrooms', 'number'], ['sqft', 'Sq ft', 'number'], ['year_built', 'Year built', 'number'], ['household', 'Household'], ['pets', 'Pets'],
  ['scent', 'Scent preference'], ['linens', 'Linens'], ['sensitivities', 'Sensitivities', 'area'], ['leave_alone', 'Leave alone', 'area'], ['good_to_know', 'Good to know', 'area'],
  ['entry_notes', 'Entry notes (private, only you see this)', 'area'], ['admin_notes', 'Admin notes (private)', 'area']];
let HX = null; // open home
async function openHome(id, tab = 'details') {
  const c = cust(id); if (!c.id) return;
  const [spots, surfaces, notes] = await Promise.all([q(db.from('key_spots').select('*').eq('customer_id', id).order('sort')), q(db.from('surfaces').select('*').eq('customer_id', id).order('sort')), q(db.from('team_notes').select('*').eq('customer_id', id).order('created_at', { ascending: false }))]).catch(e => { toast(e.message, true); return [[], [], []]; });
  HX = { c, spots, surfaces, notes, tab };
  if (tab === 'messages') { const unread = D.msgs.filter(m => m.customer_id === id && m.sender !== 'alora' && !m.read_by_admin); if (unread.length) { await act(() => q(db.from('messages').update({ read_by_admin: true }).eq('customer_id', id).neq('sender', 'alora'))); unread.forEach(m => m.read_by_admin = true); } }
  renderHome();
}
function renderHome() {
  const { c, tab } = HX; const T = [['details', 'Details'], ['visits', 'Visits'], ['areas', 'Focus areas'], ['info', 'Home info'], ['messages', 'Messages'], ['link', 'Link & crew']];
  let body = '';
  if (tab === 'details') body = `${c.zenbooker_customer_id ? `<div class="zbnote">${ZB_BADGE} Email, phone and address come from Zenbooker. Change them there. Everything else here is yours to edit.</div>` : ''}<form id="homeform">${fieldsHTML(CF, c, c.zenbooker_customer_id ? ['email', 'phone', 'address'] : [])}<div class="dfoot"><button class="btn">Save changes</button></div></form>`;
  if (tab === 'visits') { const vs = D.visits.filter(v => v.customer_id === c.id).sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date)); body = `<div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button class="btn soft" style="${sbtn}" data-newvisit="${TODAY()}" data-cid="${c.id}">+ Add visit</button></div>${vs.length ? vs.map(v => row(fmtDay(v.scheduled_date) + ' · ' + esc(v.window_label || ''), esc(teamNames(v.team_ids)) + (v.rating ? ' · ' + v.rating + '★' : '') + (v.amount ? ' · ' + money(v.amount) : ''), `<button class="btn soft" style="${sbtn}" data-visit="${v.id}">${esc((VSTAT.find(s => s[0] === v.status) || [, v.status])[1])}</button>`)).join('') : empty('No visits yet.')}`; }
  if (tab === 'areas') { const as = D.areas.filter(a => a.customer_id === c.id); body = `<p class="m" style="color:var(--mute);margin-top:0">These rotate through visits. The customer sees them in their app and can pick priorities.</p>${as.map(a => `<div class="erow"><input style="${inp};max-width:60px;text-align:center" data-ar="${a.id}:icon" value="${esc(a.icon || '')}" aria-label="Icon"><input style="${inp}" data-ar="${a.id}:name" value="${esc(a.name)}" aria-label="Area"><input type="number" style="${inp};max-width:90px" data-ar="${a.id}:interval_days" value="${esc(a.interval_days || '')}" aria-label="Every days"><label style="display:flex;align-items:center;gap:4px;font-size:13px;color:var(--mute)"><input type="checkbox" data-ar="${a.id}:active" ${a.active !== false ? 'checked' : ''}>On</label><button class="x" data-delarea="${a.id}" aria-label="Delete">×</button></div><div class="m" style="color:var(--mute);font-size:12.5px;padding:0 12px 4px">Last done: ${a.last_done ? fmtDay(a.last_done) : 'never'} · every ${a.interval_days || '—'} days</div>`).join('') || empty('No focus areas yet.')}<button class="slot" style="width:100%;margin-top:8px" data-addarea="${c.id}">+ Add focus area</button>`; }
  if (tab === 'info') body = `<h3 class="h3">Key spots</h3>${HX.spots.map(k => `<div class="erow"><input style="${inp};max-width:60px;text-align:center" data-ks="${k.id}:icon" value="${esc(k.icon || '')}"><input style="${inp}" data-ks="${k.id}:name" value="${esc(k.name)}" placeholder="Name"><input style="${inp}" data-ks="${k.id}:location" value="${esc(k.location || '')}" placeholder="Where"><button class="x" data-delks="${k.id}" aria-label="Delete">×</button></div>`).join('')}<button class="slot" style="width:100%" data-addks="${c.id}">+ Add key spot</button>
    <h3 class="h3">Surfaces & care</h3>${HX.surfaces.map(s => `<div class="erow"><input style="${inp}" data-sf="${s.id}:room" value="${esc(s.room || '')}" placeholder="Room"><input style="${inp}" data-sf="${s.id}:name" value="${esc(s.name || '')}" placeholder="Surface"><input style="${inp}" data-sf="${s.id}:care_note" value="${esc(s.care_note || '')}" placeholder="How to clean it"><button class="x" data-delsf="${s.id}" aria-label="Delete">×</button></div>`).join('')}<button class="slot" style="width:100%" data-addsf="${c.id}">+ Add surface</button>
    <h3 class="h3">Notes from the team <small style="font-weight:400;color:var(--mute)">(the customer sees these)</small></h3>${HX.notes.map(n => `<div class="erow"><input style="${inp}" data-nt="${n.id}:note" value="${esc(n.note || '')}"><label style="display:flex;align-items:center;gap:4px;font-size:13px;color:var(--mute);white-space:nowrap"><input type="checkbox" data-nt="${n.id}:resolved" ${n.resolved ? 'checked' : ''}>Resolved</label><button class="x" data-delnt="${n.id}" aria-label="Delete">×</button></div>`).join('')}<button class="slot" style="width:100%" data-addnt="${c.id}">+ Add note</button>`;
  if (tab === 'messages') { const ms = D.msgs.filter(m => m.customer_id === c.id).slice().reverse(); body = `<div class="thread">${ms.map(m => `<div class="msg ${m.sender === 'alora' ? 'me' : ''}"><div>${esc(m.body)}</div><small>${new Date(m.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small></div>`).join('') || empty('No messages yet.')}</div><form id="msgform" class="erow" style="padding:10px 0 0"><textarea id="msgbody" rows="2" style="${inp}" placeholder="Write a reply… the customer sees it in their app" required></textarea><button class="btn">Send</button></form>`; }
  if (tab === 'link') { const link = c.token ? `${CLIENT_BASE}/h/${c.token}` : ''; const crew = D.ct.filter(x => x.customer_id === c.id).map(x => x.member_id);
    body = `<h3 class="h3" style="margin-top:0">Customer's private app link</h3>${link && c.link_active ? `<div class="linkbox"><code>${esc(link)}</code><button class="btn" style="${sbtn}" data-copy="${esc(link)}">Copy</button></div>` : empty(c.token ? 'The link is turned off.' : 'No link yet.')}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn soft" style="${sbtn}" data-newlink="${c.id}">${c.token ? 'Make a new link (old one stops working)' : 'Create link'}</button>${c.token ? `<button class="btn soft" style="${sbtn}" data-linkon="${c.id}:${c.link_active ? 0 : 1}">${c.link_active ? 'Turn link off' : 'Turn link on'}</button>` : ''}</div>
    <h3 class="h3">Usual crew</h3><div class="chips2">${D.team.filter(t => t.active).map(t => `<label><input type="checkbox" data-crew="${c.id}:${t.id}" ${crew.includes(t.id) ? 'checked' : ''}> ${esc(t.name)}</label>`).join('') || empty('Add cleaners in Team first.')}</div>`; }
  drawer(homeName(c), `<div class="seg" style="margin-bottom:14px">${T.map(([k, l]) => `<button data-htab2="${k}" class="${k === tab ? 'on' : ''}">${l}${k === 'messages' && D.msgs.some(m => m.customer_id === c.id && m.sender !== 'alora' && !m.read_by_admin) ? ' •' : ''}</button>`).join('')}</div>${body}`, true);
}

// ----- Visit drawer -----
const VF = () => [['customer_id', 'Home', 'select', D.customers.map(c => [c.id, homeName(c)])], ['scheduled_date', 'Date', 'date'], ['window_label', 'Arrival window'], ['status', 'Status', 'select', VSTAT], ['amount', 'Amount charged ($)', 'number'], ['tip', 'Tip ($)', 'number'], ['client_request', 'Customer request', 'area'], ['team_note', 'Note to the customer after the visit', 'area']];
function visitForm(v, isNew) {
  const zb = !!v.zenbooker_job_id;
  const areas = D.areas.filter(a => a.customer_id === v.customer_id && a.active !== false);
  const photos = D.photos.filter(p => p.visit_id === v.id);
  return `${zb ? `<div class="zbnote">${ZB_BADGE} Booked in Zenbooker. Change the date, time or cancel it in <a href="https://zenbooker.com/app?view=jobs" target="_blank" rel="noopener">Zenbooker</a>, and it updates here and in the customer's app. Crew, focus, notes and photos are edited here.</div>` : ''}<form id="visitform" data-id="${v.id || ''}">${fieldsHTML(VF(), v, zb ? ['customer_id', 'scheduled_date', 'window_label', 'status', 'amount', 'tip'] : [])}
  <h3 class="h3">Crew</h3><div class="chips2">${D.team.filter(t => t.active).map(t => `<label><input type="checkbox" data-vcrew="${t.id}" ${(v.team_ids || []).includes(t.id) ? 'checked' : ''}> ${esc(t.name)}</label>`).join('') || empty('Add cleaners in Team first.')}</div>
  ${areas.length ? `<h3 class="h3">Focus this visit</h3><div class="chips2">${areas.map(a => `<label><input type="checkbox" data-vpri="${a.id}" ${(v.priorities || []).includes(a.id) ? 'checked' : ''}> ${esc(a.icon || '')} ${esc(a.name)}</label>`).join('')}</div>` : ''}
  ${!isNew ? `<h3 class="h3">Photos (${photos.length})</h3><div class="pgrid">${photos.map(p => `<img src="${esc(p.url)}" alt="Visit photo">`).join('')}<label class="slot upl">+ Add photos<input type="file" accept="image/*" multiple data-upload="${v.id}" hidden></label></div>` : ''}
  <div class="dfoot">${!isNew && OPEN.includes(v.status) ? `<button type="button" class="btn soft" data-finish="${v.id}">Finish visit</button>` : ''}${!isNew && !zb ? `<button type="button" class="btn soft danger" data-delvisit="${v.id}">Delete</button>` : ''}<button class="btn">${isNew ? 'Add visit' : 'Save'}</button></div></form>`;
}
function todoForm(x) {
  const I = (n, l, v, ex = '') => `<label class="fl">${l}<input name="${n}" value="${esc(v ?? '')}" style="${inp}" ${ex}></label>`;
  return `<div class="zbnote">Saved here and added to your Google Calendar. Leave the time empty for an all-day to-do.</div><form id="todoform" data-id="${x.id || ''}"><div class="ff">
  <label class="fl full">What<input name="title" required value="${esc(x.title || '')}" placeholder="Pick up supplies, call a client, send a quote…" style="${inp}"></label>
  ${I('event_date', 'Date', x.event_date || TODAY(), 'type="date" required')}${I('start_time', 'Time (optional)', x.start_time, 'placeholder="2:00 PM"')}
  ${I('duration_min', 'How long (minutes)', x.duration_min || 60, 'type="number" min="15" step="15"')}<label class="fl" style="align-self:end;flex-direction:row;display:flex;gap:8px;align-items:center"><input type="checkbox" name="done" ${x.done ? 'checked' : ''}> Done</label>
  <label class="fl full">Notes<textarea name="notes" rows="3" style="${inp}">${esc(x.notes || '')}</textarea></label></div>
  <div class="dfoot">${x.id ? `<button type="button" class="btn soft danger" data-deltodo="${x.id}">Delete</button>` : ''}<button class="btn">${x.id ? 'Save' : 'Add to-do'}</button></div></form>`;
}
function openTodo(id) { const x = (D.todos || []).find(t => t.id === id); if (x) drawer('To-do · ' + fmtDay(x.event_date), todoForm(x)); }
function openVisit(id) { const v = D.visits.find(x => x.id === id); if (!v) return; drawer(homeName(cust(v.customer_id)) + ' · ' + fmtDay(v.scheduled_date), visitForm(v)); }
function newVisit(date, cid) { const c = cid ? cust(cid) : (D.customers.find(x => x.status === 'active') || D.customers[0]); if (!c) { toast('Add a home first', true); return; } const crew = D.ct.filter(x => x.customer_id === c.id).map(x => x.member_id); drawer('New visit', visitForm({ customer_id: c.id, scheduled_date: date, window_label: c.default_window || '9:00 to 9:30 AM', status: 'scheduled', team_ids: crew, priorities: [] }, true)); }

// ----- Quality -----
V.quality = () => {
  const m = monthKey(TODAY()); const fin = finished(); const finM = fin.filter(v => monthKey(v.scheduled_date) === m);
  const rated = fin.filter(v => v.rating); const avg = rated.length ? (rated.reduce((t, v) => t + v.rating, 0) / rated.length).toFixed(1) + '★' : '—';
  const tuM = D.touchups.filter(t => monthKey(t.created_at) === m).length; const rate = finM.length ? Math.round(tuM / finM.length * 100) : 0;
  const withPh = finM.filter(v => D.photos.some(p => p.visit_id === v.id)).length;
  const recent = fin.slice().sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date)).slice(0, 12);
  return `${top('Quality', 'Every visit checked, rated and photographed')}
  <div class="grid g4" style="margin-bottom:16px">${kpi('Avg rating', avg, rated.length + ' ratings')}${kpi('Re-clean rate', rate + '%', tuM + ' of ' + finM.length + ' visits this month · goal under 5%', rate > 5 ? 'warn' : '')}${kpi('Finished this month', '' + finM.length)}${kpi('Photo reports', withPh + ' of ' + finM.length, 'Visits with photos this month')}</div>
  <div class="grid g2"><div class="card scroll"><h2>Recent visits</h2>${recent.length ? `<table class="stack"><thead><tr><th>Visit</th><th>Crew</th><th>Photos</th><th>Rating</th></tr></thead><tbody>${recent.map(v => { const n = D.photos.filter(p => p.visit_id === v.id).length; return `<tr data-visit="${v.id}" style="cursor:pointer"><td><b>${esc(homeName(cust(v.customer_id)))}</b><br><small style="color:var(--mute)">${fmtDay(v.scheduled_date)}</small></td><td>${esc(teamNames(v.team_ids))}</td><td>${n || '<span class="pill a">None</span>'}</td><td>${v.rating ? v.rating + '★' : '—'}</td></tr>`; }).join('')}</tbody></table>` : empty('No finished visits yet.')}</div>
  <div class="card"><h2>Re-cleans</h2>${D.touchups.slice(0, 15).map(t => row(esc(homeName(cust(t.customer_id))) + ' · ' + esc([t.areas, t.note].filter(Boolean).join(': ')), fmtDay(iso(new Date(t.created_at))), t.status === 'open' ? `<button class="btn" style="${sbtn}" data-tu="${t.id}:done">Done</button>` : P(t.status, 'g'))).join('') || empty('No re-clean requests ✓')}</div></div>`;
};

// ----- Team -----
let editLadder = false;
V.team = () => {
  const fin = finished(); const m = monthKey(TODAY());
  const stats = id => { const vs = fin.filter(v => (v.team_ids || []).includes(id)); const r = vs.filter(v => v.rating); return { all: vs.length, month: vs.filter(v => monthKey(v.scheduled_date) === m).length, avg: r.length ? (r.reduce((t, v) => t + v.rating, 0) / r.length).toFixed(1) : null }; };
  const monthVisits = D.visits.filter(v => monthKey(v.scheduled_date) === m && !DEAD.includes(v.status)).length;
  const D7 = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return `${top('Team', 'Crew, availability, pay and the next hire', '<button class="btn" data-newmember="1">+ Add cleaner</button>')}
  <div class="grid g2" style="margin-bottom:16px"><div class="card"><h2>Crew</h2>${D.team.map(t => { const s = stats(t.id); return `<div class="row"><span class="dotc" style="background:${esc(t.color || '#2f7bec')}"></span><div class="grow"><div class="t">${esc(t.name)}${t.active ? '' : ' <span class="pill a">Inactive</span>'}</div><div class="m">${s.month} visit${s.month === 1 ? '' : 's'} this month · ${s.all} total · ~${s.month * costs.hours} hrs · ${money(s.month * costs.hours * costs.rate)} owed</div></div>${s.avg ? P(s.avg + '★', 'g') : ''}<button class="btn soft" style="${sbtn}" data-member="${t.id}">Edit</button></div>`; }).join('') || empty('No cleaners yet.')}
  <div class="how">Visits count when a visit is marked Finished with that person on the crew. Hours use ${costs.hours} hrs per visit at $${costs.rate}/hr. Change those in Money.</div></div>
  <div class="card scroll"><h2>Availability</h2><table><thead><tr><th>Cleaner</th>${D7.map(d => `<th>${d}</th>`).join('')}</tr></thead><tbody>${D.team.filter(t => t.active).map(t => `<tr><td><b>${esc(t.name)}</b></td>${D7.map((_, i) => { const on = (avail[t.id] || [1, 1, 1, 1, 1, 1, 0])[i]; return `<td><button class="avl ${on ? 'on' : ''}" data-avail="${t.id}:${i}" aria-label="Toggle">${on ? '✓' : '–'}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table><div class="m" style="color:var(--mute);font-size:13.5px;margin-top:10px">Tap to switch a day on or off.</div></div></div>
  <div class="grid g2"><div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2>Hand-off ladder</h2><button class="btn soft" style="${sbtn}" data-act="ladder">${editLadder ? 'Save' : 'Edit'}</button></div><div class="ladder">
  ${ladder.map((r, i) => editLadder ? `<div class="rung"><input style="${inp};font-weight:800" data-lad="${i}:0" value="${esc(r[0])}"><textarea rows="2" style="${inp}" data-lad="${i}:1">${esc(r[1])}</textarea></div>` : `<div class="rung ${i === 0 ? 'on' : ''}"><b>${esc(r[0])}</b><div>${esc(r[1])}</div></div>`).join('')}${editLadder ? '<button class="slot" data-act="addrung">+ Add step</button>' : ''}</div>
  <div style="margin-top:14px"><div class="m" style="color:var(--mute);font-size:13.5px;margin-bottom:6px">${monthVisits} of 15 visits this month to the lead hire</div><div class="bar"><i style="width:${Math.min(100, monthVisits / 15 * 100)}%"></i></div></div></div>
  <div class="card"><h2>New-hire checklist</h2>${['Background check', 'W-9 (1099) or W-2 paperwork', 'Shadow 2 visits', 'Room-by-room checklist sign-off', 'Uniform + Alora Ops code', 'Products & surfaces training (marble, wood, glass)'].map((t, i) => `<label class="row"><input type="checkbox" data-hire="${i}" ${hireCk[i] ? 'checked' : ''} style="width:20px;height:20px"><span class="grow">${t}</span></label>`).join('')}</div></div>`;
};
const MF = [['name', 'Name'], ['phone', 'Phone', 'tel'], ['color', 'Color', 'color'], ['active', 'Active', 'check']];

// ----- Supplies -----
let editEquip = false;
V.supplies = () => {
  const runDays = [...Array(14)].map((_, i) => iso(addDays(new Date(), i)));
  if (!runDays.includes(supplyDay)) runDays.unshift(supplyDay);
  const all = ['caddy|__all', ...KITS.filter(([k]) => k !== 'caddy').flatMap(([k]) => (kit[k] || []).map(n => k + '|' + n))], done = all.filter(x => kitCk[x]).length;
  const list = kit[kitTab] || [], tDone = list.filter(n => kitCk[kitTab + '|' + n]).length;
  return `${top('Supplies', 'Check the kit, reorder what is missing, and plan the supply run')}
  ${carCard()}
  <div class="grid g4" style="margin-bottom:16px">${kpi('Kit checked', done + ' / ' + all.length, done === all.length ? 'Everything in place ✓' : 'Mark items as you check them')}${kpi('Missing', '' + (all.length - done), all.length - done ? 'Not checked yet' : 'None', all.length - done ? 'warn' : '')}${kpi('On next supply run', '' + reorder.size, fmtDay(supplyDay))}${kpi('Supplies per visit', money(costs.supplies), 'Set in Money')}</div>
  <div class="card" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><h2 style="margin:0">Kit checklist</h2><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn soft" style="${sbtn}" data-kitreset="1">Uncheck ${esc((KITS.find(k => k[0] === kitTab) || [, ''])[1])}</button><button class="btn soft" style="${sbtn}" data-act="kitedit">${editKit ? 'Save' : 'Edit list'}</button></div></div>
  <div class="seg" style="margin-bottom:12px">${KITS.map(([k, l]) => { const n = (kit[k] || []).length, c = (kit[k] || []).filter(x => kitCk[k + '|' + x]).length; return `<button data-kt="${k}" class="${k === kitTab ? 'on' : ''}">${l} <span>${k === 'caddy' ? (kitCk['caddy|__all'] ? '✓' : '—') : c + '/' + n}</span></button>`; }).join('')}</div>
  ${kitTab === 'caddy' && !editKit ? `<label class="kitrow big ${kitCk['caddy|__all'] ? 'ok' : ''}" style="margin-bottom:10px"><span style="display:flex;gap:12px;align-items:center"><input type="checkbox" data-kck="caddy|__all" ${kitCk['caddy|__all'] ? 'checked' : ''}><b>${kitCk['caddy|__all'] ? 'Caddy is fully restocked ✓' : 'Mark when the caddy is fully refilled and restocked'}</b></span></label><div class="m" style="color:var(--mute);font-size:13px;margin:0 0 8px">What a full caddy has:</div>` : ''}
  <div class="kitlist">${list.map((n, i) => { const key = kitTab + '|' + n, on = reorder.has(n); return editKit
    ? `<div class="addrow" style="margin:4px 0"><input style="${inp}" data-kn="${i}" value="${esc(n)}"><button class="x" data-kdel="${i}" aria-label="Remove item">×</button></div>`
    : kitTab === 'caddy' ? `<div class="kitrow ref"><span>${esc(n)}</span><button class="btn ${on ? '' : 'soft'}" style="${sbtn}" data-re="${esc(n)}">${on ? '✓ ' + fmtDay(supplyDay) : 'Reorder'}</button></div>`
    : `<div class="kitrow ${kitCk[key] ? 'ok' : ''}"><label><input type="checkbox" data-kck="${esc(key)}" ${kitCk[key] ? 'checked' : ''}><span>${esc(n)}</span></label><button class="btn ${on ? '' : 'soft'}" style="${sbtn}" data-re="${esc(n)}">${on ? '✓ ' + fmtDay(supplyDay) : 'Reorder'}</button></div>`; }).join('') || empty('No items yet.')}</div>
  ${editKit ? `<form id="addkit" class="addrow" style="margin-top:8px"><input name="n" placeholder="New item" required style="${inp}"><button class="btn">Add item</button></form>` : `<div class="m" style="color:var(--mute);font-size:13px;margin-top:10px">${kitTab === 'caddy' ? 'One check for the whole caddy.' : tDone + '/' + list.length + ' checked here.'} Tap Reorder on anything you need to buy and it goes on the supply run.</div>`}
  <div style="display:flex;justify-content:flex-end;margin-top:12px"><label style="display:flex;gap:8px;align-items:center;color:var(--mute);font-size:14px">Supply run on<select id="sday" style="${inp};width:auto">${runDays.map(d => `<option value="${d}" ${d === supplyDay ? 'selected' : ''}>${fmtDay(d)}</option>`).join('')}</select></label></div></div>`;
};

// ----- Bookings -----
const wkStart = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x); };
const GK = [['ads', 'Google Ads', '$'], ['reviews', 'Google reviews'], ['bookings', 'New bookings'], ['collabs', 'Influencer collabs'], ['posts', 'Posts'], ['stories', 'Stories (days)']];
const gVal = (w, k) => { const o = growth.weeks[w] || {}; return k === 'stories' ? Object.keys(o.stories || {}).length : +(o[k] || 0); };
V.bookings = () => {
  const ws = gWeek || wkStart(new Date()), we = iso(addDays(pdate(ws), 6)), days = [...Array(7)].map((_, i) => iso(addDays(pdate(ws), i)));
  const G = growth.goals, wk = growth.weeks[ws] || {};
  const newHomes = D.customers.filter(c => c.created_at && iso(new Date(c.created_at)) >= ws && iso(new Date(c.created_at)) <= we).length;
  const mk = monthKey(ws), mWeeks = Object.keys(growth.weeks).filter(w => monthKey(w) === mk || monthKey(iso(addDays(pdate(w), 6))) === mk);
  const mSum = k => Object.keys(growth.weeks).filter(w => monthKey(w) === mk).reduce((t, w) => t + gVal(w, k), 0);
  const cpb = mSum('bookings') ? money(mSum('ads') / mSum('bookings')) : '—';
  const card = (k, l, cur) => { const v = gVal(ws, k), g = +G[k] || 0, pct = g ? Math.min(100, v / g * 100) : 0, met = g && v >= g;
    const ctl = k === 'ads' ? `<input type="number" min="0" step="1" data-gads="1" value="${wk.ads || ''}" placeholder="0" style="${inp};max-width:120px;font-weight:700;font-size:18px">`
      : k === 'stories' ? `<div class="sdays">${days.map(d => `<button class="${(wk.stories || {})[d] ? 'on' : ''} ${d === TODAY() ? 'td' : ''}" data-gst="${d}" title="${fmtDay(d)}">${pdate(d).toLocaleDateString('en-US', { weekday: 'narrow' })}</button>`).join('')}</div>`
      : `<span class="step"><button data-g="${k}:-1" aria-label="Less">−</button><b>${v}</b><button data-g="${k}:1" aria-label="More">+</button></span>`;
    return `<div class="card gk ${met ? 'met' : ''}"><div class="gh"><span>${l}</span><em>${cur ? '$' : ''}${v}${g ? ' / ' + (cur ? '$' : '') + g : ''}${met ? ' ✓' : ''}</em></div>${ctl}<div class="bar" style="margin-top:10px"><i style="width:${pct}%;background:${met ? 'var(--sage)' : 'var(--blue)'}"></i></div>${k === 'bookings' ? `<small>${newHomes} new home${newHomes === 1 ? '' : 's'} added in the hub this week</small>` : k === 'ads' ? `<small>Weekly budget $${g}</small>` : ''}</div>`; };
  const hit = GK.filter(([k]) => G[k] && gVal(ws, k) >= G[k]).length;
  return `${top('Bookings', 'The numbers that fill the calendar, week by week')}
  <div class="card" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="margin:0">Week of ${pdate(ws).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${hit}/${GK.length} goals hit</h2><div style="display:flex;gap:6px"><button class="btn soft" style="${sbtn}" data-gw="-7" aria-label="Previous week">‹</button><button class="btn soft" style="${sbtn}" data-gw="0">This week</button><button class="btn soft" style="${sbtn}" data-gw="7" aria-label="Next week">›</button><button class="btn soft" style="${sbtn}" data-act="goals">${editGoals ? 'Save goals' : 'Edit goals'}</button></div></div>
  ${editGoals ? `<div class="ff" style="margin-top:12px">${GK.map(([k, l, c]) => `<label class="fl">${l} goal per week${c ? ' ($)' : ''}<input type="number" min="0" data-goal="${k}" value="${G[k] ?? ''}" style="${inp}"></label>`).join('')}</div>` : ''}</div>
  <div class="grid g3" style="margin-bottom:16px">${GK.map(([k, l, c]) => card(k, l, c)).join('')}</div>
  <div class="grid g4" style="margin-bottom:16px">${kpi(pdate(ws).toLocaleDateString('en-US', { month: 'long' }) + ' ad spend', money(mSum('ads')))}${kpi('New bookings this month', '' + mSum('bookings'), 'Cost per booking ' + cpb)}${kpi('Reviews this month', '' + mSum('reviews'))}${kpi('Collabs this month', '' + mSum('collabs'), mSum('posts') + ' posts · ' + mSum('stories') + ' story days')}</div>
  <div class="grid g2"><div class="card"><h2>Quote calculator</h2>
  <div class="form"><label>Plan<select id="qp">${Object.keys(prices).map(p => `<option ${p === 'Monthly' ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
  <label>Bedrooms<input id="qb" type="number" min="1" max="8" value="4"></label><label>Full baths<input id="qf" type="number" min="1" max="8" value="3"></label><label>Half baths<input id="qh" type="number" min="0" max="4" value="1"></label></div>
  <div class="quote"><div><span>Price</span><b id="qprice">$</b></div><div><span>Est. time (${costs.cleaners} cleaners)</span><b id="qhrs"></b></div><div><span>Est. profit</span><b id="qprof"></b></div></div>
  <button class="btn" style="margin-top:12px" data-copyquote="1">Copy quote text</button></div>
  <div class="card"><h2>Last 6 weeks</h2><div class="scroll"><table><thead><tr><th>Week</th><th>Ads</th><th>Reviews</th><th>Bookings</th><th>Collabs</th><th>Posts</th><th>Stories</th></tr></thead><tbody>${[...Array(6)].map((_, i) => iso(addDays(pdate(wkStart(new Date())), -7 * i))).map(w => `<tr><td><b>${pdate(w).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</b></td>${GK.map(([k, , c]) => { const v = gVal(w, k), g = +G[k] || 0; return `<td style="${g && v >= g ? 'color:#1d8a52;font-weight:700' : ''}">${c ? '$' : ''}${v}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div></div>`;
};

// ----- Money -----
V.money = () => {
  const m = monthKey(TODAY());
  const finIn = mk => finished().filter(v => monthKey(v.scheduled_date) === mk);
  const revOf = vs => vs.reduce((t, v) => t + (Number(v.amount) || 0), 0);
  const costOf = vs => vs.length * (costs.rate * costs.hours * costs.cleaners + costs.supplies) + costs.fixed;
  const fm = finIn(m); const rev = revOf(fm); const np = rev - costOf(fm);
  const mrr = D.customers.filter(c => c.status === 'active' && c.cadence_days).reduce((t, c) => t + (Number(c.price) || 0) * 30 / c.cadence_days, 0);
  const margin = rev ? Math.round(np / rev * 100) : 0; const ppv = fm.length ? (rev - fm.length * (costs.rate * costs.hours * costs.cleaners + costs.supplies)) / fm.length : 0;
  const months = [...Array(6)].map((_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); return iso(d).slice(0, 7); });
  const ser = months.map(k => { const vs = finIn(k); return [k, revOf(vs), vs.length ? costOf(vs) : costs.fixed]; }); const mx = Math.max(1, ...ser.map(s => Math.max(s[1], s[2])));
  const CF2 = [['rate', 'Cleaner pay ($/hr)', 'number'], ['hours', 'Hours per visit', 'number'], ['cleaners', 'Cleaners per visit', 'number'], ['supplies', 'Supplies per visit ($)', 'number'], ['fixed', 'Fixed costs per month ($)', 'number'], ['revGoal', 'Monthly revenue goal ($)', 'number']];
  return `${top('Money', new Date().toLocaleDateString('en-US', { month: 'long' }) + ' · from finished visits · Google Sheet later')}
  <div class="grid g5" style="margin-bottom:16px">${kpi('Revenue', money(rev), 'Goal ' + money(costs.revGoal))}${kpi('Net profit', money(np), np >= 0 ? 'In the green' : 'Losing money', np >= 0 ? 'good' : 'bad')}${kpi('MRR', money(mrr), 'From active memberships')}${kpi('Profit margin', margin + '%', 'Healthy: 25–40%')}${kpi('Profit per visit', money(ppv), 'Floor $120')}</div>
  <div class="grid g2"><div class="card"><h2>Revenue vs costs · 6 months</h2>${ser.map(([k, r, c]) => `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:13.5px"><b>${pdate(k + '-01').toLocaleDateString('en-US', { month: 'short' })}</b><span style="color:var(--mute)">${money(r)} in · ${money(c)} out</span></div><div class="bar" style="margin-top:4px"><i style="width:${r / mx * 100}%;background:var(--blue)"></i></div><div class="bar" style="margin-top:3px;height:6px"><i style="width:${c / mx * 100}%;background:var(--amber)"></i></div></div>`).join('')}<div class="sub">${P('Revenue')} ${P('Costs (estimated)', 'a')}</div></div>
  <div class="card"><h2>Cost settings</h2><form id="costform">${fieldsHTML(CF2, costs)}<div class="dfoot"><button class="btn">Save</button></div></form><div class="m" style="color:var(--mute);font-size:13px">Costs are estimates from these settings until the Google Sheet is connected.</div></div></div>`;
};

// ----- Apps -----
V.apps = () => {
  const s = D.settings; const SF = [['company_name', 'Company name'], ['support_phone', 'Support phone', 'tel'], ['google_review_url', 'Google review link'], ['referral_offer', 'Referral offer', 'area'], ['referral_url', 'Referral link']];
  return `${top('Apps', 'What Alora runs on and what the hub pulls from each')}
  <div class="grid g2"><div class="card"><h2>Connected apps</h2>
  ${[['Customer app', 'Each customer opens their private link. Changes in the hub show up there.', CLIENT_BASE, '#2f7bec', 'C', 'Live'], ['alorateam.com', 'Website and booking buttons', 'https://alorateam.com', '#15233a', 'W', 'Live'], ['Zenbooker', 'Bookings, reschedules and cancels flow in live. Book and reschedule there.', 'https://zenbooker.com/app', '#6b7f8c', 'Z', 'Live'], ['Google Calendar', 'aloracleaningsolutions@gmail.com · visits and to-dos go in, your own events show on Schedule', 'https://calendar.google.com/calendar/r?authuser=aloracleaningsolutions@gmail.com', '#3a9a6a', 'G', 'Live'], ['Google Sheet', 'Money numbers', '', '#3a9a6a', 'S', 'Not connected']].map(a => `<div class="row"><div class="ic sm" style="background:${a[3]}">${a[4]}</div><div class="grow"><div class="t">${a[0]}</div><div class="m">${a[1]}</div></div>${a[2] ? `<a class="pill g" href="${a[2]}" target="_blank" rel="noopener" style="text-decoration:none">Open</a>` : P(a[5], 'a')}</div>`).join('')}</div>
  <div class="card"><h2>Customer app settings</h2><form id="setform">${fieldsHTML(SF, s)}<h3 class="h3">Default visit checklist</h3><textarea id="defck" rows="6" style="${inp}">${esc((s.default_checklist || []).join('\n'))}</textarea><div class="m" style="color:var(--mute);font-size:13px">One item per line. Customers see it on finished visits.</div><div class="dfoot"><button class="btn">Save settings</button></div></form></div></div>`;
};

// ----- Playbook -----
V.playbook = () => `${top('Playbook', 'How an Alora visit is done, so a lead can run it without you')}
  <div class="grid g2"><div class="card"><h2>Visit checklist</h2>${(D.settings.default_checklist || []).map(t => row(esc(t))).join('') || empty('Set it in Apps.')}</div>
  <div class="card scroll"><h2>Prices</h2><table><thead><tr><th>Plan</th><th>Base</th><th>+ Bed</th><th>+ Bath</th><th>+ Half</th></tr></thead><tbody>
  ${Object.entries(prices).map(([k, r]) => `<tr><td><b>${esc(k)}</b></td>${r.map((x, i) => `<td><input type="number" data-price="${esc(k)}:${i}" value="${x}" style="${inp};max-width:80px;padding:6px 8px"></td>`).join('')}</tr>`).join('')}</tbody></table>
  <div class="m" style="color:var(--mute);font-size:13.5px;margin-top:10px">Edit here; the quote calculator uses these. Members pay the recurring price from the first visit. Early cancel pays the difference to one-time.</div></div>
  <div class="card"><h2>Policies</h2>${row('Payments', 'Memberships by card only. One-time by card or Zelle, paid by 6 PM the day before.')}${row('Guarantee', 'Re-clean within 24 hours if anything was missed.')}${row('Services', 'Deep cleans only. Dishes and organizing yes; no laundry or offices.')}${row('Photos', 'OK for marketing with no personal items or identifying details.')}</div>
  <div class="card"><h2>Visit-day steps</h2>${['Load car: supplies, uniforms, shoe covers', 'Tap On the way in the hub', 'Arrive, walk the home, confirm focus', 'Deep clean + focus areas', 'Before/after photos (no personal items)', 'Final walk, tap Finish visit: next visit is created'].map((s, i) => `<div class="row"><span class="pill">${i + 1}</span><span class="grow">${s}</span></div>`).join('')}</div></div>`;

// ---------- daily checklist card ----------
function checklist() {
  const d = opsDay, key = iso(d), comp = OPS.completions[key] || {}, W = wkey(d), M = mkey(d);
  let total = 0, done = 0; OPS.dailyEngines.forEach(e => e.tasks.forEach(t => { total++; if (comp[t.id]) done++; }));
  if (isSat(d)) OPS.weeklyTasks.forEach(t => { total++; if (OPS.completions[W + '-' + t.id]) done++; }); if (is30(d)) OPS.monthlyTasks.forEach(t => { total++; if (OPS.completions[M + '-' + t.id]) done++; });
  const pct = total ? Math.round(done / total * 100) : 0; let streak = 0; const sd = new Date(); while (streak < 365) { const c = OPS.completions[iso(sd)] || {}; const n = OPS.dailyEngines.flatMap(e => e.tasks).filter(t => c[t.id]).length; if (!n && iso(sd) !== TODAY()) break; if (n) streak++; sd.setDate(sd.getDate() - 1); }
  const mon = new Date(d); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)); const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const eng = (e, isDone, ref) => { const n = e.tasks.filter(t => isDone(t.id)).length; return `<div class="eng"><div class="eh"><i style="background:${esc(e.color)}"></i><b style="color:${esc(e.color)}">${esc(e.title)}</b><span>${n}/${e.tasks.length}</span><div class="mp"><u style="width:${e.tasks.length ? n / e.tasks.length * 100 : 0}%;background:${esc(e.color)}"></u></div></div>${e.tasks.map(t => `<button class="task ${isDone(t.id) ? 'on' : ''}" data-ck="${ref(t.id)}"><em></em><span>${esc(t.text)}</span>${t.tag ? `<small>${esc(t.tag)}</small>` : ''}</button>`).join('')}</div>`; };
  const grp = (list, k, color) => { const g = {}; list.forEach(t => (g[t.engine] = g[t.engine] || []).push(t)); return Object.entries(g).map(([e, ts]) => eng({ title: e, color, tasks: ts.map(t => ({ id: t.id, text: t.title })) }, id => OPS.completions[k + '-' + id], id => 'P:' + k + '-' + id)).join(''); };
  if (opsEdit) return `<div class="card"><div class="ckh"><h2 style="margin:0">Daily checklist · edit</h2><button class="btn" style="${sbtn}" data-act="opsedit">Done</button></div>
  ${OPS.dailyEngines.map((e, ei) => `<div class="eng"><div class="eh"><i style="background:${esc(e.color)}"></i><b style="color:${esc(e.color)}">${esc(e.title)}</b></div>${e.tasks.map((t, ti) => `<div class="erow"><input style="${inp}" data-ot="d:${ei}:${ti}" value="${esc(t.text)}"><button class="x" data-od="d:${ei}:${ti}" aria-label="Delete">×</button></div>`).join('')}<button class="slot" style="width:100%" data-oa="d:${ei}">+ Add task</button></div>`).join('')}
  <div class="eng"><div class="eh"><i style="background:#5DBF9A"></i><b style="color:#5DBF9A">Weekly · every Saturday</b></div>${OPS.weeklyTasks.map((t, i) => `<div class="erow"><input style="${inp}" data-ot="w:${i}" value="${esc(t.title)}"><button class="x" data-od="w:${i}" aria-label="Delete">×</button></div>`).join('')}<button class="slot" style="width:100%" data-oa="w">+ Add weekly task</button></div>
  <div class="eng"><div class="eh"><i style="background:#9B8FE0"></i><b style="color:#9B8FE0">Monthly · every 30th</b></div>${OPS.monthlyTasks.map((t, i) => `<div class="erow"><input style="${inp}" data-ot="m:${i}" value="${esc(t.title)}"><button class="x" data-od="m:${i}" aria-label="Delete">×</button></div>`).join('')}<button class="slot" style="width:100%" data-oa="m">+ Add monthly task</button></div></div>`;
  return `<div class="card"><div class="ckh"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div><div class="grow"><div style="font-weight:700;font-size:17px">${done} / ${total} tasks done</div><div class="m" style="color:var(--mute);font-size:13.5px">${['Keep pushing — let\'s go', 'Building the habit', 'More than halfway', 'Almost there', 'Perfect day'][pct === 100 ? 4 : pct >= 75 ? 3 : pct >= 50 ? 2 : pct >= 25 ? 1 : 0]}</div></div><span class="pill a">🔥 ${streak} day${streak !== 1 ? 's' : ''}</span><button class="btn soft" style="${sbtn}" data-act="opsedit">Edit</button></div>
  <div class="strip">${[0, 1, 2, 3, 4, 5, 6].map(i => { const x = new Date(mon); x.setDate(mon.getDate() + i); return `<button class="${iso(x) === key ? 'on' : ''}" data-od2="${iso(x)}">${DN[x.getDay()]}<b>${x.getDate()}</b>${isSat(x) ? '<i>W</i>' : is30(x) ? '<i>M</i>' : ''}</button>`; }).join('')}</div>
  ${OPS.dailyEngines.map(e => eng(e, id => comp[id], id => 'D:' + key + ':' + id)).join('')}
  ${isSat(d) ? '<div class="pdiv">Weekly tasks</div>' + grp(OPS.weeklyTasks, W, '#5DBF9A') : ''}${is30(d) ? '<div class="pdiv">Monthly tasks</div>' + grp(OPS.monthlyTasks, M, '#9B8FE0') : ''}
  ${!isSat(d) && !is30(d) ? '<div class="m" style="color:var(--mute);font-size:13px;margin-top:10px">Weekly tasks show on Saturdays (W), monthly on the 30th (M).</div>' : ''}</div>`;
}

function quote() {
  const qp = $('#qp'); if (!qp) return; const p = prices[qp.value], b = +$('#qb').value || 0, f = +$('#qf').value || 0, h = +$('#qh').value || 0;
  const price = p[0] + p[1] * b + p[2] * f + p[3] * h; const deep = qp.value === 'Deep Reset'; const hrs = Math.round(((deep ? 2.2 : 1.4) + .25 * b + .3 * f + .15 * h) * 2) / 2; const prof = price - costs.cleaners * costs.rate * hrs - costs.supplies;
  $('#qprice').textContent = '$' + price; $('#qhrs').textContent = hrs + ' hrs'; const el = $('#qprof'); el.textContent = '$' + Math.round(prof); el.style.color = prof >= 120 ? 'var(--sage)' : 'var(--amber)';
  return { plan: qp.value, b, f, h, price };
}

// ---------- render + events ----------
let cur = 'today';
const show = () => { let k = location.hash.slice(1); if (!V[k]) k = 'today'; cur = k; view.innerHTML = V[k](); if (k === 'bookings') quote(); for (const b of nav.querySelectorAll('button[data-t]')) b.dataset.t === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); };
const rerender = () => { show(); if (HX && drawerEl.innerHTML && $('#drawer [data-htab2]')) { HX.c = cust(HX.c.id); renderHome(); } };
async function reload(msg) { GC = {}; try { await loadAll(); } catch (e) { toast(e.message, true); } rerender(); if (msg) toast(msg); }
nav.addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) { location.hash = b.dataset.t; window.scrollTo(0, 0); } });
$('#signout').onclick = async () => { await db.auth.signOut(); location.reload(); };
$('#refresh').onclick = () => reload('Data refreshed');

async function compress(file) {
  const img = await createImageBitmap(file); const s = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button,[data-visit],a'); if (!t || !(view.contains(t) || drawerEl.contains(t))) return; const d = t.dataset;
  if (d.t2) { closeDrawer(); location.hash = d.t2; return; }
  if (d.carready) { SV('car-ready', new Date().toISOString()); show(); toast('Car marked ready ✓'); return; }
  if (d.gcal) { t.disabled = true; t.textContent = 'Syncing…'; try { const { data, error } = await db.functions.invoke('gcal-sync', { body: { all: true } }); let b = data; if (error) { try { b = await error.context.json(); } catch { b = { error: error.message }; } }
      if (b && b.skipped) toast('Google Calendar is not connected yet. Finish the Google setup first.', true); else if (b && b.ok) { GC = {}; show(); toast(`Google Calendar updated · ${b.visits} visits, ${b.todos || 0} to-dos`); } else toast('Calendar sync: ' + ((b && (b.error || (b.errors || [])[0])) || 'failed'), true);
    } finally { if (t.isConnected) { t.disabled = false; t.textContent = 'Resync calendar'; } } return; }
  if (t.dataset.planned !== undefined) { toast('Planned from the Zenbooker recurring booking' + (d.planned ? ' (' + d.planned + ')' : '') + '. It becomes a real visit when Zenbooker creates the job.'); return; }
  if (d.home && !d.copy) { e.preventDefault(); openHome(d.home, d.htab || 'details'); return; }
  if (d.htab2) { HX.tab = d.htab2; if (d.htab2 === 'messages') return openHome(HX.c.id, 'messages'); renderHome(); return; }
  if (d.visit) { openVisit(d.visit); return; }
  if (d.newvisit) { newVisit(d.newvisit, d.cid); return; }
  if (d.newtodo) { drawer('New to-do', todoForm({ event_date: d.newtodo })); return; }
  if (d.todo) { openTodo(d.todo); return; }
  if (d.tododone) { if (await act(() => q(db.from('hub_events').update({ done: true }).eq('id', d.tododone)), 'Done ✓')) reload(); return; }
  if (d.deltodo) { if (!confirmTwice(t)) return; if (await act(() => q(db.from('hub_events').delete().eq('id', d.deltodo)), 'To-do deleted')) { closeDrawer(); reload(); } return; }
  if (d.newhome) { drawer('New client', `<form id="newhome">${fieldsHTML([['first_name', 'First name'], ['last_name', 'Last name'], ['phone', 'Phone', 'tel'], ['email', 'Email', 'email'], ['address', 'Address'], ['home_name', 'Home name (optional)'], ['price', 'Price per visit ($)', 'number'], ['cadence_days', 'Every how many days (7, 14, 28)', 'number'], ['default_window', 'Arrival window'], ['first_visit_date', 'First visit date', 'date']], { cadence_days: 28, default_window: '9:00 to 9:30 AM' })}<div class="dfoot"><button class="btn">Create client</button></div></form>`); return; }
  if (d.newmember || d.member) { const m = d.member ? D.team.find(x => x.id === d.member) : { name: '', phone: '', color: '#2f7bec', active: true }; drawer(d.member ? 'Edit cleaner' : 'New cleaner', `<form id="memberform" data-id="${d.member || ''}">${fieldsHTML(MF, m)}<div class="dfoot">${d.member ? `<button type="button" class="btn soft danger" data-delmember="${d.member}">Delete</button>` : ''}<button class="btn">Save</button></div></form>`); return; }
  if (d.delmember) { if (!confirmTwice(t)) return; if (await act(() => q(db.from('team_members').delete().eq('id', d.delmember)), 'Cleaner removed')) { closeDrawer(); reload(); } return; }
  if (d.vstep) { const [id, s] = d.vstep.split(':'); if (s === 'finish') { if (!confirmTwice(t, 'Tap again to finish')) return; const v = D.visits.find(x => x.id === id); if (await act(() => q(db.rpc('admin_finish_visit', { p_visit_id: id, p_area_ids: v.priorities || [] })), 'Visit finished · next visit created')) reload(); return; }
    const patch = { status: s }; patch[s + '_at'] = new Date().toISOString(); if (await act(() => q(db.from('visits').update(patch).eq('id', id)), s === 'on_the_way' ? 'Customer sees: on the way' : 'Customer sees: arrived')) reload(); return; }
  if (d.finish) { if (!confirmTwice(t, 'Tap again to finish')) return; const f = $('#visitform'); const pri = [...f.querySelectorAll('[data-vpri]:checked')].map(x => x.dataset.vpri); if (await act(() => q(db.rpc('admin_finish_visit', { p_visit_id: d.finish, p_area_ids: pri })), 'Visit finished · next visit created')) { closeDrawer(); reload(); } return; }
  if (d.delvisit) { if (!confirmTwice(t)) return; if (await act(() => q(db.from('visits').delete().eq('id', d.delvisit)), 'Visit deleted')) { closeDrawer(); reload(); } return; }
  if (d.tu) { const [id, s] = d.tu.split(':'); if (await act(() => q(db.from('touchups').update({ status: s }).eq('id', id)), 'Updated')) reload(); return; }
  if (d.req) { const [id, s] = d.req.split(':'); if (await act(() => q(db.from('requests').update({ status: s, resolved_at: new Date().toISOString() }).eq('id', id)), s === 'done' ? 'Marked done' : 'Declined')) reload(); return; }
  if (d.copy) { try { await navigator.clipboard.writeText(d.copy); toast('Link copied'); } catch { toast('Select the link and copy it', true); } return; }
  if (d.newlink) { if (!confirmTwice(t, 'Tap again: old link stops working')) return; if (await act(() => q(db.rpc('admin_new_link', { p_customer_id: d.newlink })), 'New link ready')) reload(); return; }
  if (d.linkon) { const [id, on] = d.linkon.split(':'); if (await act(() => q(db.from('customers').update({ link_active: on === '1' }).eq('id', id)), on === '1' ? 'Link turned on' : 'Link turned off')) reload(); return; }
  if (d.addarea) { if (await act(() => q(db.from('care_areas').insert({ customer_id: d.addarea, name: 'New area', icon: '✨', interval_days: 60, sort: D.areas.filter(a => a.customer_id === d.addarea).length + 1 })))) reload(); return; }
  if (d.delarea) { if (!confirmTwice(t, '×?')) return; if (await act(() => q(db.from('care_areas').delete().eq('id', d.delarea)), 'Removed')) reload(); return; }
  const sub = [['addks', 'key_spots', { icon: '📍', name: 'New spot', sort: 99 }, 'spots'], ['addsf', 'surfaces', { room: '', name: 'New surface', sort: 99 }, 'surfaces'], ['addnt', 'team_notes', { note: 'New note' }, 'notes']];
  for (const [k, tbl, def, key] of sub) if (d[k]) { const r = await act(() => q(db.from(tbl).insert(Object.assign({ customer_id: d[k] }, def)))); if (r) openHome(HX.c.id, 'info'); return; }
  for (const [k, tbl] of [['delks', 'key_spots'], ['delsf', 'surfaces'], ['delnt', 'team_notes']]) if (d[k]) { if (!confirmTwice(t, '×?')) return; if (await act(() => q(db.from(tbl).delete().eq('id', d[k])), 'Removed')) openHome(HX.c.id, 'info'); return; }
  if (d.mo) { const m = pdate(monthStart); monthStart = d.mo === '0' ? TODAY().slice(0, 8) + '01' : iso(new Date(m.getFullYear(), m.getMonth() + +d.mo, 1)); show(); return; }
  if (d.dayadd) { drawer(fmtDay(d.dayadd) + ' · ' + pdate(d.dayadd).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), `<div style="display:grid;gap:10px"><button class="btn" data-newvisit="${d.dayadd}">+ Add visit</button><button class="btn soft" data-newtodo="${d.dayadd}">+ Add to-do</button></div>`); return; }
  if (d.hf) { homeFilter = d.hf; show(); return; }
  if (d.avail) { const [id, i] = d.avail.split(':'); const a = avail[id] || [1, 1, 1, 1, 1, 1, 0]; a[+i] = a[+i] ? 0 : 1; avail[id] = a; saveAll(); show(); return; }
  if (d.gw) { gWeek = d.gw === '0' ? null : iso(addDays(pdate(gWeek || wkStart(new Date())), +d.gw)); show(); return; }
  if (d.g) { const [k, v] = d.g.split(':'); const w = gWeek || wkStart(new Date()); const o = growth.weeks[w] = growth.weeks[w] || {}; o[k] = Math.max(0, (+o[k] || 0) + +v); saveAll(); show(); return; }
  if (d.gst) { const w = gWeek || wkStart(new Date()); const o = growth.weeks[w] = growth.weeks[w] || {}; o.stories = o.stories || {}; o.stories[d.gst] ? delete o.stories[d.gst] : o.stories[d.gst] = 1; saveAll(); show(); return; }
  if (d.act === 'goals') { editGoals = !editGoals; if (!editGoals) { saveAll(); toast('Goals saved'); } show(); return; }
  if (d.pipe) { const [k, v] = d.pipe.split(':'); const m = monthKey(TODAY()); const pm = pipe[m] || { leads: 0, quoted: 0, booked: 0, members: 0, goal: 3 }; pm[k] = Math.max(0, (pm[k] || 0) + (+v)); pipe[m] = pm; saveAll(); show(); return; }
  if (d.copyquote) { const r = quote(); const txt = `Hi! For your ${r.b}-bedroom, ${r.f}${r.h ? '.5' : ''}-bath home, the Alora ${r.plan} deep clean is $${r.price} per visit. It's always a full deep clean, and you'll get your own home app to track every visit. Want me to save you a spot?`; try { await navigator.clipboard.writeText(txt); toast('Quote copied'); } catch { toast('Could not copy', true); } return; }
  if (d.kt) { kitTab = d.kt; editKit = false; show(); return; }
  if (d.kitreset) { if (kitTab === 'caddy') delete kitCk['caddy|__all']; (kit[kitTab] || []).forEach(n => delete kitCk[kitTab + '|' + n]); saveAll(); show(); toast('Unchecked'); return; }
  if (d.act === 'kitedit') { editKit = !editKit; if (!editKit) { kit[kitTab] = (kit[kitTab] || []).map(s => s.trim()).filter(Boolean); saveAll(); toast('List saved'); } show(); return; }
  if (d.kdel) { kit[kitTab].splice(+d.kdel, 1); saveAll(); show(); return; }
  if (d.re) { reorder.has(d.re) ? reorder.delete(d.re) : reorder.add(d.re); saveAll(); show(); toast(reorder.has(d.re) ? d.re + ' added to the supply run' : d.re + ' removed'); return; }
  if (d.st || d.par) { const [n, v] = (d.st || d.par).split(':').map(Number); const k = d.st ? 1 : 2; inv[n][k] = Math.max(0, inv[n][k] + v); saveAll(); show(); return; }
  if (d.delinv) { const n = +d.delinv; reorder.delete(inv[n][0]); inv.splice(n, 1); saveAll(); show(); return; }
  if (d.deleq) { equip.splice(+d.deleq, 1); saveAll(); show(); return; }
  if (d.act === 'ladder') { editLadder = !editLadder; if (!editLadder) { ladder = ladder.filter(r => r[0].trim() || r[1].trim()); saveAll(); toast('Ladder saved'); } show(); return; }
  if (d.act === 'addrung') { ladder.push(['', '']); show(); return; }
  if (d.act === 'equip') { editEquip = !editEquip; if (!editEquip) { equip = equip.filter(r => r[0].trim()); saveAll(); toast('Equipment saved'); } show(); return; }
  if (d.act === 'addeq') { equip.push(['', '', 'OK']); show(); return; }
  if (d.ck) { if (d.ck[0] === 'D') { const [, k, id] = d.ck.split(':'); (OPS.completions[k] = OPS.completions[k] || {})[id] = !OPS.completions[k][id]; } else { const k = d.ck.slice(2); OPS.completions[k] = !OPS.completions[k]; } saveOps(); show(); return; }
  if (d.od2) { opsDay = pdate(d.od2); show(); return; }
  if (d.act === 'opsedit') { opsEdit = !opsEdit; saveOps(); show(); return; }
  if (d.od) { const p = d.od.split(':'); if (p[0] === 'd') OPS.dailyEngines[+p[1]].tasks.splice(+p[2], 1); else (p[0] === 'w' ? OPS.weeklyTasks : OPS.monthlyTasks).splice(+p[1], 1); saveOps(); show(); return; }
  if (d.oa) { const p = d.oa.split(':'); if (p[0] === 'd') OPS.dailyEngines[+p[1]].tasks.push({ id: 't' + Date.now(), text: 'New task' }); else (p[0] === 'w' ? OPS.weeklyTasks : OPS.monthlyTasks).push({ id: p[0] + Date.now(), engine: p[0] === 'w' ? 'Weekly' : 'Monthly', title: 'New task' }); saveOps(); show(); return; }
});
function confirmTwice(btn, label = 'Tap again to confirm') { if (btn.dataset.armed) return true; btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = label; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; } }, 3000); return false; }

document.addEventListener('submit', async e => {
  const f = e.target; if (!(view.contains(f) || drawerEl.contains(f))) return; e.preventDefault(); const btn = f.querySelector('button:not([type=button])'); if (btn) btn.disabled = true;
  try {
    if (f.id === 'homeform') { const o = readFields(f, CF); if (!o.first_name) { toast('First name is required', true); return; } o.updated_at = new Date().toISOString(); if (await act(() => q(db.from('customers').update(o).eq('id', HX.c.id)), 'Saved · the customer sees it in their app')) reload(); }
    if (f.id === 'newhome') { const o = readFields(f, [['first_name'], ['last_name'], ['phone'], ['email'], ['address'], ['home_name'], ['price', '', 'number'], ['cadence_days', '', 'number'], ['default_window'], ['first_visit_date']]); if (!o.first_name) { toast('First name is required', true); return; } let id; if (await act(async () => { id = await q(db.rpc('admin_create_customer', { p_data: o })); }, 'Client created')) { await loadAll(); show(); openHome(id, 'link'); } }
    if (f.id === 'visitform') { const o = readFields(f, VF()); o.team_ids = [...f.querySelectorAll('[data-vcrew]:checked')].map(x => x.dataset.vcrew); const pr = f.querySelectorAll('[data-vpri]'); if (pr.length) o.priorities = [...f.querySelectorAll('[data-vpri]:checked')].map(x => x.dataset.vpri); if (!o.scheduled_date) { toast('Pick a date', true); return; }
      const id = f.dataset.id; if (await act(() => q(id ? db.from('visits').update(o).eq('id', id) : db.from('visits').insert(o)), id ? 'Visit saved' : 'Visit added')) { closeDrawer(); reload(); } }
    if (f.id === 'todoform') { const fd = new FormData(f); const o = { title: String(fd.get('title') || '').trim(), event_date: fd.get('event_date'), start_time: String(fd.get('start_time') || '').trim() || null, duration_min: +fd.get('duration_min') || 60, notes: String(fd.get('notes') || '').trim() || null, done: !!fd.get('done') }; if (!o.title || !o.event_date) { toast('Add what and when', true); return; } const id = f.dataset.id; if (await act(() => q(id ? db.from('hub_events').update(o).eq('id', id) : db.from('hub_events').insert(o)), id ? 'Saved · Google Calendar updated' : 'Added · also in Google Calendar')) { closeDrawer(); reload(); } }
    if (f.id === 'memberform') { const o = readFields(f, MF); if (!o.name) { toast('Name is required', true); return; } const id = f.dataset.id; if (await act(() => q(id ? db.from('team_members').update(o).eq('id', id) : db.from('team_members').insert(o)), 'Saved')) { closeDrawer(); reload(); } }
    if (f.id === 'msgform') { const body = $('#msgbody').value.trim(); if (!body) return; if (await act(() => q(db.from('messages').insert({ customer_id: HX.c.id, sender: 'alora', body })), 'Sent')) { await loadAll(); openHome(HX.c.id, 'messages'); show(); } }
    if (f.id === 'setform') { const o = readFields(f, [['company_name'], ['support_phone'], ['google_review_url'], ['referral_offer'], ['referral_url']]); o.default_checklist = $('#defck').value.split('\n').map(s => s.trim()).filter(Boolean); o.updated_at = new Date().toISOString(); if (await act(() => q(db.from('app_settings').update(o).eq('id', 1)), 'Settings saved')) reload(); }
    if (f.id === 'costform') { const o = readFields(f, [['rate', '', 'number'], ['hours', '', 'number'], ['cleaners', '', 'number'], ['supplies', '', 'number'], ['fixed', '', 'number'], ['revGoal', '', 'number']]); for (const k in o) if (o[k] != null) costs[k] = o[k]; saveAll(); show(); toast('Saved'); }
    if (f.id === 'addkit') { const n = String(new FormData(f).get('n') || '').trim(); if (n) { (kit[kitTab] = kit[kitTab] || []).push(n); saveAll(); show(); toast('Item added'); } }
    if (f.id === 'addinv') { const fd = new FormData(f); inv.push([fd.get('n'), +fd.get('h') || 0, +fd.get('p') || 1, +fd.get('c') || 0]); saveAll(); show(); toast('Item added'); }
  } finally { if (btn && btn.isConnected) btn.disabled = false; }
});

const debounced = {};
const saveLater = (key, fn) => { clearTimeout(debounced[key]); debounced[key] = setTimeout(fn, 700); };
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset; if (!(view.contains(t) || drawerEl.contains(t))) return;
  if (d.kck !== undefined && t.dataset.kck) { const k = t.dataset.kck; if (t.checked) kitCk[k] = 1; else delete kitCk[k]; saveAll(); show(); return; }
  if (d.gads) { const w = gWeek || wkStart(new Date()); const o = growth.weeks[w] = growth.weeks[w] || {}; o.ads = Math.max(0, +t.value || 0); saveAll(); show(); return; }
  if (d.goal) { growth.goals[d.goal] = Math.max(0, +t.value || 0); saveAll(); return; }
  if (t.id === 'sday') { supplyDay = t.value; saveAll(); show(); toast('Supply run moved to ' + fmtDay(supplyDay)); return; }
  if (d.eq) { const [i, k] = d.eq.split(':').map(Number); equip[i][k] = t.value; return; }
  if (d.hire) { hireCk[d.hire] = t.checked; saveAll(); return; }
  if (d.crew) { const [cid, mid] = d.crew.split(':'); await act(() => q(t.checked ? db.from('customer_team').insert({ customer_id: cid, member_id: mid }) : db.from('customer_team').delete().eq('customer_id', cid).eq('member_id', mid)), 'Crew updated'); D.ct = await q(db.from('customer_team').select('*')); return; }
  if (d.ar && d.ar.endsWith(':active')) { const id = d.ar.split(':')[0]; await act(() => q(db.from('care_areas').update({ active: t.checked }).eq('id', id)), 'Saved'); const a = D.areas.find(x => x.id === id); if (a) a.active = t.checked; return; }
  if (d.nt && d.nt.endsWith(':resolved')) { await act(() => q(db.from('team_notes').update({ resolved: t.checked }).eq('id', d.nt.split(':')[0])), 'Saved'); return; }
  if (d.upload) { const files = [...t.files]; if (!files.length) return; const v = D.visits.find(x => x.id === d.upload); toast('Uploading ' + files.length + '…'); let ok = 0;
    for (const file of files) { if (await act(async () => { const blob = await compress(file); const path = `${v.customer_id}/${v.id}/${crypto.randomUUID()}.jpg`; const up = await db.storage.from('alora-media').upload(path, blob, { contentType: 'image/jpeg' }); if (up.error) throw up.error; const url = db.storage.from('alora-media').getPublicUrl(path).data.publicUrl; await q(db.from('visit_photos').insert({ visit_id: v.id, customer_id: v.customer_id, url, path, sort: Date.now() % 2000000000 })); })) ok++; }
    if (ok) toast(ok + ' photo' + (ok > 1 ? 's' : '') + ' added'); await loadAll(); openVisit(v.id); show(); return; }
});
document.addEventListener('input', e => {
  if (e.target.dataset.kn !== undefined) { kit[kitTab][+e.target.dataset.kn] = e.target.value; return; }
  const t = e.target, d = t.dataset; if (!(view.contains(t) || drawerEl.contains(t))) return;
  if (t.id === 'q') { $('#homeGrid').innerHTML = homeTiles(t.value.toLowerCase()); return; }
  if (/^q[pbfh]$/.test(t.id)) { quote(); return; }
  if (d.ot) { const p = d.ot.split(':'); if (p[0] === 'd') OPS.dailyEngines[+p[1]].tasks[+p[2]].text = t.value; else (p[0] === 'w' ? OPS.weeklyTasks : OPS.monthlyTasks)[+p[1]].title = t.value; saveOps(); return; }
  if (d.lad) { const [i, k] = d.lad.split(':').map(Number); ladder[i][k] = t.value; return; }
  if (d.eq) { const [i, k] = d.eq.split(':').map(Number); equip[i][k] = t.value; return; }
  if (d.price) { const [k, i] = d.price.split(':'); prices[k][+i] = Number(t.value) || 0; saveLater('price', saveAll); return; }
  for (const [attr, tbl, list] of [['ar', 'care_areas', 'areas'], ['ks', 'key_spots', 'spots'], ['sf', 'surfaces', 'surfaces'], ['nt', 'team_notes', 'notes']]) if (d[attr]) { const [id, k] = d[attr].split(':'); if (k === 'active' || k === 'resolved') return; let val = t.value; if (k === 'interval_days') val = val === '' ? null : Number(val);
    saveLater(attr + id + k, () => act(() => q(db.from(tbl).update({ [k]: val }).eq('id', id)), 'Saved')); const arr = list === 'areas' ? D.areas : HX && HX[list]; const o = arr && arr.find(x => x.id === id); if (o) o[k] = val; return; }
});

addEventListener('hashchange', show);
view.innerHTML = '<div class="sub" style="padding:40px">Loading your homes and visits…</div>';
loadAll().then(show).catch(e => { toast(e.message || 'Could not load data', true); show(); });
// pull the latest Zenbooker calendar feed in the background (also runs every 30 min on the server)
db.functions.invoke('zenbooker-feed', { body: {} }).then(({ data }) => { if (data && data.ok && (data.visits_created || data.visits_updated || data.visits_cancelled)) reload(`Zenbooker: ${data.visits_created} new, ${data.visits_updated} moved, ${data.visits_cancelled} canceled`); }).catch(() => {});
}
