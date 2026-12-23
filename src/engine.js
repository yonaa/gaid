/* ---------- engine: turns chosen places into days that can really be done, and checks them ---------- */
const BY = Object.fromEntries([...PLACES, ...FOOD, ...STAY].map(p => [p.id, p])), IX = Object.fromEntries(MX.ids.map((k, i) => [k, i]));
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MINAT = { sejarah: 'Sejarah', budaya: 'Budaya', alam: 'Alam', pantai: 'Pantai', kuliner: 'Kuliner', seni: 'Seni', keluarga: 'Keluarga', belanja: 'Belanja' };
const jam = m => { m = Math.round(m); return String(Math.floor(m / 60) % 24).padStart(2, '0') + '.' + String(m % 60).padStart(2, '0'); };
const lama = m => { m = Math.round(m); const h = Math.floor(m / 60), s = m % 60; return h ? `${h} jam${s ? ' ' + s + ' mnt' : ''}` : `${s} mnt`; };
const dt = (iso, n = 0) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)); };
const iso = d => d.toISOString().slice(0, 10), wd = d => d.getUTCDay(), tgl = d => `${HARI[wd(d)]}, ${d.getUTCDate()} ${BLN[d.getUTCMonth()]}`;
/* sun times from the NOAA formula, Yogyakarta, UTC+7. Good to about two minutes. */
const LAT = -7.8, LON = 110.37, R = Math.PI / 180;
const sun = d => {
  const n = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1 + .5);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const de = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const noon = 720 - 4 * LON - eq + 420, ha = z => 4 / R * Math.acos((Math.cos(z * R) - Math.sin(LAT * R) * Math.sin(de)) / (Math.cos(LAT * R) * Math.cos(de)));
  const asr = 90 - Math.atan(1 / (1 + Math.tan(Math.abs(LAT * R - de)))) / R, s = ha(90.833);
  return { rise: noon - s, set: noon + s, subuh: noon - ha(110) + 2, dzuhur: noon + 3, asar: noon + ha(asr) + 2, maghrib: noon + s + 2, isya: noon + ha(108) + 2 };
};
/* drive time: OpenStreetMap free-flow minutes x a traffic guess, plus parking and walking in */
const MODE = { mobil: { n: 'Mobil sewa', f: 1, pk: 10, day: 350, km: 1.1 }, motor: { n: 'Motor sewa', f: .9, pk: 5, day: 90, km: .35 }, taksi: { n: 'Taksi online', f: 1, pk: 6, day: 0, km: 5 } };
const macet = (t, w) => { const wk = w === 0 || w === 6; return t < 390 ? 1 : t < 540 ? (wk ? 1.15 : 1.35) : t < 930 ? (wk ? 1.3 : 1.2) : t < 1140 ? (wk ? 1.5 : 1.45) : 1.15; };
const go = (a, b, t, w, mode) => a === b ? 0 : Math.max(5, Math.round((MX.min[IX[a]][IX[b]] * MODE[mode].f * macet(t, w) + MODE[mode].pk) / 5) * 5);
const km = (a, b) => MX.km[IX[a]][IX[b]];
const PACE = { santai: { n: 'Santai', x: 1.1, end: 1140, max: 3 }, sedang: { n: 'Sedang', x: 1, end: 1230, max: 4 }, padat: { n: 'Padat', x: .85, end: 1290, max: 6 } };
const stay = (T, p) => p.t === 'f' ? p.du : Math.round(Math.max(p.dm, p.du * PACE[T.pace].x * (T.kids && p.t === 'p' ? 1.05 : 1)) / 5) * 5;
const best = (p, S) => p.best === 'sunset' ? [S.set - 75, S.set + 5] : p.best === 'sunrise' ? [S.rise - 40, S.rise + 60] : p.best || null;
const open = (p, w) => p.h ? p.h[w] : [0, 1440], day = (T, i) => dt(T.date, i);
/* one day, item by item. it = {id, du?, at?} ; from = where and when to start */
/* a day starts at eight, or in time for the sunrise when that comes first; the person can set another time */
const first = (T, i, items, S, w) => { const p = items[0] && BY[items[0].id]; return p?.best === 'sunrise' ? Math.floor((S.rise - 35 - go(T.stay, p.id, 270, w, T.mode)) / 15) * 15 : 480; };
const sim = (T, i, items, from, gap) => {
  const d = day(T, i), w = wd(d), S = sun(d), hotel = T.stay; const t0 = from?.t ?? T.start[i] ?? first(T, i, items, S, w); let at = from?.at || hotel, t = t0, dist = 0, drive = 0, ate = !gap; const L = [];
  for (const it of items) {
    if (!ate && t >= 640) { t += 75; ate = true; } // room for lunch while the order is still being worked out
    const p = BY[it.id], dur = it.du || stay(T, p), leg = go(at, p.id, t, w, T.mode), arr = t + leg, h = open(p, w); let s = Math.max(arr, it.at || 0); const E = [];
    if (h && s < h[0]) s = h[0];
    /* worth waiting for: a sunset, or a place that only comes alive in the evening */
    const want = p.best === 'sunset' ? S.set - dur + 10 : p.best?.[0] > 900 ? p.best[0] : 0; if (want && !from && !it.at && s < want && want - s <= 210 && (!h || want + dur <= h[1] + 5)) s = Math.round(want / 5) * 5;
    const e = s + dur;
    if (!h) E.push(['x', `Tutup hari ${HARI[w]}`]);
    else if (s >= h[1]) E.push(['x', `Sudah tutup saat tiba. Tutup pukul ${jam(h[1])}`]);
    else if (e > h[1] + 5) E.push([h[1] - s < p.dm ? 'x' : 'w', `Hanya ada ${lama(h[1] - s)} sebelum tutup pukul ${jam(h[1])}`]);
    const b = best(p, S); if (p.t === 'p' && b && h && (e < b[0] || s > b[1])) E.push(['i', p.best === 'sunset' ? `Matahari terbenam pukul ${jam(S.set)}` : p.best === 'sunrise' ? `Matahari terbit pukul ${jam(S.rise)}` : `Paling nyaman pukul ${jam(b[0])} sampai ${jam(b[1])}`]);
    if (p.out === 2 && s < 780 && e > 690 && p.k !== 'Pantai' && p.t === 'p') E.push(['i', 'Terbuka saat siang terik. Bawa topi dan air']);
    if (T.kids && p.kid === 1) E.push(['w', 'Kurang cocok untuk anak kecil']);
    if (p.book) E.push(['i', 'Perlu pesan sebelum datang']);
    L.push({ it, p, leg, arr, wait: s - arr, s, e, E, km: km(at, p.id) }); dist += km(at, p.id); drive += leg; at = p.id; t = e;
  }
  const back = L.length ? go(at, hotel, t, w, T.mode) : 0; if (L.length) { dist += km(at, hotel); drive += back; }
  return { d, w, S, L, back, end: t + back, start: t0, dist, drive, G: [] };
};
const meal = (r, a, b) => r.L.some(x => x.p.t === 'f' && x.s >= a && x.s <= b);
const check = (T, r) => {
  const G = [], end = PACE[T.pace].end; if (!r.L.length) return G;
  const n = r.L.filter(x => x.p.t === 'p').length;
  if (r.end > end + 30) G.push(['w', `Hari berakhir pukul ${jam(r.end)}, lebih malam dari tempo ${PACE[T.pace].n.toLowerCase()}`]);
  if (n > PACE[T.pace].max) G.push(['w', `${n} tempat dalam sehari. Tempo ${PACE[T.pace].n.toLowerCase()} biasanya ${PACE[T.pace].max}`]);
  if (r.drive > 240) G.push(['w', `${lama(r.drive)} di jalan`]);
  if (r.start < 720 && r.end > 840 && !meal(r, 630, 890)) G.push(['w', 'Belum ada waktu makan siang']);
  return G;
};
const full = (T, i, items, from) => { const r = sim(T, i, items || T.days[i], from); r.G = check(T, r); return r; };
const bad = r => r.L.reduce((s, x) => s + x.E.filter(e => e[0] === 'x').length, 0), soft = r => r.L.reduce((s, x) => s + x.E.filter(e => e[0] === 'w').length, 0) + r.G.length;
/* lower is better: broken visits cost most, then overtime, driving, waiting and poor timing */
const cost = (T, i, ids, gap = true) => {
  if (!ids.length) return 0; const P = PACE[T.pace], r = sim(T, i, ids.map(id => typeof id === 'string' ? { id } : id), null, gap); let c = r.drive * 1.4 + Math.max(0, r.drive - 170) * 3 + bad(r) * 900, n = 0;
  for (const x of r.L) { c += x.wait * .6; if (x.p.t === 'p') n++; for (const e of x.E) c += e[0] === 'w' ? 60 : /terbit/.test(e[1]) ? 400 : /terbenam/.test(e[1]) ? 230 : /nyaman/.test(e[1]) ? (x.p.best[0] > 900 ? 160 : 40) : /terik/.test(e[1]) ? 15 : 0; }
  return c + Math.max(0, r.end + (gap ? 60 : 0) - P.end) * 5 + Math.max(0, n - P.max) * 220;
};
/* meals: the open place with the smallest detour near noon and near seven, not repeated in the trip */
const addMeals = (T, i, items, used) => {
  let L = items.filter(x => BY[x.id].t !== 'f'); if (!L.length) return L;
  for (const [a, b, mid] of [[650, 890, 720], [1050, 1290, 1110]]) {
    let win = null; const base = cost(T, i, L, false), r0 = sim(T, i, L); if (mid > 1000 && r0.end < 1000 && T.pace === 'santai') continue;
    for (const f of FOOD) for (let k = 0; k <= L.length; k++) {
      const N = [...L.slice(0, k), { id: f.id }, ...L.slice(k)], r = sim(T, i, N), x = r.L[k]; if (x.s < a || x.s > b || x.E.some(e => e[0] === 'x')) continue;
      const c = cost(T, i, N, false) - base + Math.abs(x.s - mid) * .5 + (used.has(f.id) ? 150 : 0); if (!win || c < win.c) win = { c, N, f };
    }
    if (win && win.c < 650) { L = win.N; used.add(win.f.id); }
  }
  return L;
};
/* share places over the days: best insertion from many starting orders, then moves and swaps; the cheapest plan wins */
const solve = (T, order) => {
  const n = T.n, D = Array.from({ length: n }, () => []), C = Array(n).fill(0), set = (i, N) => { D[i] = N; C[i] = cost(T, i, N); };
  const slot = id => { let w = null; for (let i = 0; i < n; i++) for (let k = 0; k <= D[i].length; k++) { const N = [...D[i].slice(0, k), id, ...D[i].slice(k)], c = cost(T, i, N) - C[i]; if (!w || c < w.c - .01) w = { c, i, N }; } return w; };
  for (const id of order) { const w = slot(id); set(w.i, w.N); }
  for (let round = 0; round < 8; round++) {
    let up = false;
    for (const id of order) { const i = D.findIndex(d => d.includes(id)), old = D[i], was = C[i]; set(i, old.filter(x => x !== id)); const w = slot(id); if (w.c < was - C[i] - 1) { set(w.i, w.N); up = true; } else { D[i] = old; C[i] = was; } }
    for (let a = 0; a < order.length; a++) for (let b = a + 1; b < order.length; b++) { const i = D.findIndex(d => d.includes(order[a])), j = D.findIndex(d => d.includes(order[b])); if (i === j) continue; const sw = d => d.map(x => x === order[a] ? order[b] : x === order[b] ? order[a] : x), A = sw(D[i]), B = sw(D[j]), ca = cost(T, i, A), cb = cost(T, j, B); if (ca + cb < C[i] + C[j] - 1) { D[i] = A; D[j] = B; C[i] = ca; C[j] = cb; up = true; } }
    if (!up) break;
  }
  return { D, C, c: C.reduce((a, b) => a + b, 0) };
};
const build = T => {
  const n = T.n, out = []; T.start = Array(n).fill(null); let ids = [...T.pick], seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, by = f => [...ids].sort((a, b) => f(b) - f(a));
  const plan = () => { const O = [by(id => (typeof BY[id].best === 'string') * 999 + BY[id].du), by(id => MX.min[IX[T.stay]][IX[id]])]; for (let k = 0; k < 14; k++) O.push(ids.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])); return O.map(o => solve(T, o)).reduce((a, b) => b.c < a.c ? b : a); };
  let W = plan();
  /* while some day still breaks, leave out the place that costs most, say why, and plan again */
  for (let g = 0; g < 20 && ids.length; g++) {
    const P = PACE[T.pace]; let i = -1, x = null;
    for (let k = 0; k < n && i < 0; k++) { const r = sim(T, k, W.D[k].map(id => ({ id })), null, true); x = r.L.find(x => x.E.some(e => e[0] === 'x')); if (x || r.end + 60 > P.end + 45 || r.L.length > P.max) i = k; }
    if (i < 0) break;
    const v = x && !open(x.p, wd(day(T, i))) ? x.p.id : W.D[i].map(id => [id, W.C[i] - cost(T, i, W.D[i].filter(q => q !== id))]).sort((a, b) => b[1] - a[1])[0][0];
    const shut = [...Array(n).keys()].every(k => !open(BY[v], wd(day(T, k)))); out.push({ id: v, why: shut ? 'Tutup di semua tanggal perjalananmu' : `Tidak muat dengan tempo ${P.n.toLowerCase()}` }); ids = ids.filter(q => q !== v); W = plan();
  }
  const used = new Set(); T.days = W.D.map((d, i) => addMeals(T, i, d.map(id => ({ id })), used)); T.out = out; return T;
};
/* ---------- choosing places ---------- */
const score = (T, p) => {
  let s = 0; const why = [], hit = p.mi.filter(m => T.like.includes(m)); s += hit.length * 3; if (hit.length) why.push(`Cocok dengan minatmu: ${hit.map(m => MINAT[m].toLowerCase()).join(' dan ')}`);
  const m = go(T.stay, p.id, 600, 1, T.mode); s += m < 30 ? 2.5 : m < 50 ? 1 : m > 85 ? -2 : 0; why.push(`${lama(m)} dari ${BY[T.stay].n}`);
  if (T.kids) { s += p.kid === 3 ? 3 : p.kid === 1 ? -4 : 0; if (p.kid === 3) why.push('Ramah anak'); if (p.kid === 1) why.push('Kurang cocok untuk anak kecil'); }
  const shut = [...Array(T.n).keys()].filter(i => !open(p, wd(day(T, i)))); if (shut.length) { s -= shut.length === T.n ? 9 : 1; why.push(shut.length === T.n ? 'Tutup di semua tanggalmu' : `Tutup hari ${shut.map(i => HARI[wd(day(T, i))]).join(' dan ')}`); }
  s += ({ borobudur: 2.5, prambanan: 2.5, kraton: 2, tamansari: 1.5, malioboro: 1.5 })[p.id] || 0; return { s, why, shut: shut.length === T.n };
};
const suggest = T => { const L = PLACES.map(p => ({ p, ...score(T, p) })).sort((a, b) => b.s - a.s), n = {}; return L.map(x => { n[x.p.k] = (n[x.p.k] || 0) + 1; return { ...x, s: x.s - (n[x.p.k] - 1) * .8 }; }).sort((a, b) => b.s - a.s); };
const room = T => { const cap = T.n * (PACE[T.pace].end - 480 - 190), use = T.pick.reduce((s, id) => s + stay(T, BY[id]) + 40, 0); return { cap, use, r: use / cap }; };
/* ---------- money, in thousand rupiah ---------- */
const money = T => {
  const A = T.adults, K = T.kids, o = { Penginapan: 0, Tiket: 0, Makan: 0, Transportasi: 0 }, m = MODE[T.mode], cars = T.mode === 'motor' ? Math.ceil((A + K) / 2) : Math.ceil((A + K) / 6);
  o.Penginapan = BY[T.stay].pr * Math.max(0, T.n - 1) * Math.ceil((A + K) / (BY[T.stay].k === 'Vila' ? 4 : 2.99));
  T.days.forEach((d, i) => { const r = sim(T, i, d); let meals = 0; for (const x of r.L) { const c = x.p.pr[0] * A + x.p.pr[1] * K; if (x.p.t === 'f') { o.Makan += c; meals++; } else o.Tiket += c; } o.Makan += Math.max(0, 2 - meals) * (35 * A + 21 * K); if (r.L.length) o.Transportasi += (m.day + r.dist * m.km) * cars; });
  for (const k in o) o[k] = Math.round(o[k]); const sum = Object.values(o).reduce((a, b) => a + b, 0); return { o, sum, per: Math.round(sum / Math.max(1, A + K)) };
};
/* ---------- on the day: late or raining ---------- */
const near = (T, p, i, used, ok) => PLACES.filter(q => q.id !== p.id && !used.has(q.id) && ok(q) && open(q, wd(day(T, i)))).map(q => ({ q, m: go(p.id, q.id, 780, wd(day(T, i)), T.mode) })).filter(x => x.m <= 45).sort((a, b) => a.m - b.m);
const replan = (T, i, now, done, kind) => {
  const from = { at: done ? T.days[i][done - 1].id : T.stay, t: now }, Q = T.days[i].slice(done), O = [], used = new Set(T.days.flat().map(x => x.id)), add = (t, why, items, moved) => { if (O.some(o => JSON.stringify(o.items) === JSON.stringify(items))) return; const r = full(T, i, items, from); O.push({ t, why, items, moved, r, x: bad(r), w: soft(r) }); };
  if (kind === 'hujan') {
    const N = [], sw = []; for (const it of Q) { const p = BY[it.id]; if (p.out < 2) { N.push(it); continue; } const c = near(T, p, i, used, q => q.out === 0).find(c => { const r = sim(T, i, [...N, { id: c.q.id }], from); return !r.L.at(-1).E.some(e => e[0] === 'x'); }); if (c) { used.add(c.q.id); N.push({ id: c.q.id }); sw.push(`${p.n} diganti ${c.q.n}`); } else sw.push(`${p.n} dilewati`); }
    if (sw.length) add('Pindah ke tempat beratap', sw.join('. '), N);
    const inn = Q.filter(x => BY[x.id].out < 2), ou = Q.filter(x => BY[x.id].out === 2); if (inn.length && ou.length) add('Dahulukan tempat beratap', 'Tempat terbuka dikunjungi belakangan', [...inn, ...ou]);
  } else {
    add('Persingkat kunjungan', 'Semua tempat tetap, waktunya dikurangi sampai batas minimal', Q.map(x => ({ id: x.id, du: BY[x.id].dm })));
    const drop = Q.filter(x => BY[x.id].t === 'p').map(v => { const N = Q.filter(x => x !== v).map(({ at, ...x }) => x); return { v, N, c: cost(T, i, N, false) + bad(sim(T, i, N, from)) * 900 + soft(full(T, i, N, from)) * 90 + BY[v.id].du * .5 }; }).sort((a, b) => a.c - b.c);
    for (const { v, N } of drop.slice(0, 2)) { let mv = null; for (let k = i + 1; k < T.n; k++) for (let q = 0; q <= T.days[k].length; q++) { const M = [...T.days[k].slice(0, q), { id: v.id }, ...T.days[k].slice(q)], r = full(T, k, M); if (!bad(r) && soft(r) <= soft(full(T, k)) && (!mv || r.drive < mv.r.drive)) mv = { k, M, r }; } add(mv ? `Pindahkan ${BY[v.id].n}` : `Lewati ${BY[v.id].n}`, mv ? `Masuk ke ${tgl(day(T, mv.k))}, dan jadwal hari itu tetap aman` : 'Tidak ada hari lain yang muat', N, mv && { k: mv.k, items: mv.M }); }
  }
  O.sort((a, b) => a.x - b.x || a.w - b.w); add('Biarkan apa adanya', 'Jadwal tidak diubah', Q); return O;
};
if (typeof module !== 'undefined') module.exports = { PLACES, FOOD, STAY, BY, build, full, sim, money, replan, suggest, room, sun, jam, dt, wd, bad, soft, open, day, go, iso, tgl };
