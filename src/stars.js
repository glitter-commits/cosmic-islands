// Written in the Stars, folded into Personality Islands as the Reading panel.
// Brings in Ruby's two Written in the Stars pages: the 2D wheel, plain-words placements, the Sky now
// transit list, Today (Moon phase, number of the day), Traditions (Vedic, numerology, Chinese year,
// Maya day sign, tarot birth card), Where they agree, Practice, Ask and the FAQ.
//
// Every planet position comes from Personality Islands itself (window.__PIcore, set by the bundle
// before the 3D renderer starts, so this also works when WebGL fails). This file only adds what the
// bundle doesn't have: the mean North Node, Placidus and Whole Sign cusps for the panel, the Lahiri
// sidereal zodiac, and the non-astrological traditions. The 3D islands keep their own houses.

const core = window.__PIcore;
const $id = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = x => ((x % 360) + 360) % 360;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const sin = x => Math.sin(x * D2R), cos = x => Math.cos(x * D2R), tan = x => Math.tan(x * D2R);
const asin = x => Math.asin(x) * R2D, atan2 = (y, x) => Math.atan2(y, x) * R2D;
const VS = '\uFE0E';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};

// ------------------------------------------------------------------ words
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const SG = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const RASHI = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const EL = ['fire', 'earth', 'air', 'water'];
const elOf = si => EL[si % 4];
const signOf = lon => Math.floor(norm(lon) / 30);
const ECOL = { fire: 'var(--el-fire)', earth: 'var(--el-earth)', air: 'var(--el-air)', water: 'var(--el-water)' };
const cap = s => s[0].toUpperCase() + s.slice(1);
const fmt = lon => { const x = norm(lon), s = Math.floor(x / 30), d = x - s * 30, deg = Math.floor(d), min = Math.floor((d - deg) * 60); return { sign: SIGNS[s], si: s, deg, min, text: `${deg}°${String(min).padStart(2, '0')}′ ${SIGNS[s]}` }; };

const PL = {
  sun: { n: 'Sun', g: '☉', k: 'identity and vitality', t: 'The light of the day' },
  moon: { n: 'Moon', g: '☽', k: 'feelings and needs', t: 'Today’s mood' },
  mercury: { n: 'Mercury', g: '☿', k: 'thinking and talking', t: 'Talk and thought' },
  venus: { n: 'Venus', g: '♀', k: 'love, taste and values', t: 'The pull of pleasure' },
  mars: { n: 'Mars', g: '♂', k: 'drive and courage', t: 'A push of energy' },
  jupiter: { n: 'Jupiter', g: '♃', k: 'growth and luck', t: 'A widening chance' },
  saturn: { n: 'Saturn', g: '♄', k: 'structure, limits and lessons', t: 'A test of patience' },
  uranus: { n: 'Uranus', g: '♅', k: 'change and freedom', t: 'A jolt of the new' },
  neptune: { n: 'Neptune', g: '♆', k: 'dreams, intuition and blur', t: 'A haze of longing' },
  pluto: { n: 'Pluto', g: '♇', k: 'deep change and power', t: 'A deep undertow' },
  node: { n: 'North Node', g: '☊', k: 'the direction you grow toward' },
  asc: { n: 'Ascendant', g: 'AC', k: 'how you meet the world' },
  mc: { n: 'Midheaven', g: 'MC', k: 'career and reputation' },
};
// what each point is, phrased to follow "your"
const YOUR = { sun: 'sense of self', moon: 'feelings', mercury: 'thinking', venus: 'love and values', mars: 'drive', jupiter: 'growth', saturn: 'structures', uranus: 'need for change', neptune: 'dreams', pluto: 'power to transform', node: 'direction of growth', asc: 'first impression', mc: 'public path' };
const an = n => (n === 8 || n === 11 || n === 18 ? 'an' : 'a');
const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const EPH = { sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto' };
const SK = ['bold and direct', 'steady and sensual', 'curious and quick', 'protective and feeling', 'warm and expressive', 'precise and helpful', 'fair and relational', 'intense and private', 'free and searching', 'ambitious and patient', 'original and independent', 'dreamy and compassionate'];
const SIGNTXT = ['starts things and leads with courage', 'builds slowly and values what lasts', 'stays curious and links ideas and people', 'protects, feels deeply and makes a home', 'creates, shines and leads from the heart', 'refines, serves and notices detail', 'balances, relates and seeks what is fair', 'goes deep and transforms what it touches', 'explores and looks for meaning', 'climbs, structures and takes responsibility', 'invents and thinks for the group', 'imagines, empathises and dissolves borders'];
const HS = ['self and body', 'money and self-worth', 'talk, siblings and local life', 'home and family', 'creativity, romance and play', 'daily work and health habits', 'partners and close one-to-ones', 'shared resources, intimacy and change', 'travel, study and beliefs', 'career and public life', 'friends, groups and hopes', 'rest, solitude and what is hidden'];
const VERB = { conjunction: 'turns up the volume on', sextile: 'opens a door for', square: 'puts pressure on', trine: 'smooths the way for', opposition: 'holds up a mirror to' };
const LEADVERB = { conjunction: 'lights up', sextile: 'opens a door for', trine: 'flows easily into', square: 'presses against', opposition: 'pulls across from' };
const HARD = new Set(['square', 'opposition']);
const kindOf = n => n === 'conjunction' ? 'conj' : HARD.has(n) ? 'hard' : 'soft';
const aspCol = n => n === 'conjunction' ? 'var(--rd-conj)' : HARD.has(n) ? 'var(--rd-hard)' : 'var(--rd-soft)';
const ASPECTS = [{ name: 'conjunction', angle: 0, sym: '☌' }, { name: 'sextile', angle: 60, sym: '⚹' }, { name: 'square', angle: 90, sym: '□' }, { name: 'trine', angle: 120, sym: '△' }, { name: 'opposition', angle: 180, sym: '☍' }];

const NAK = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
const NAKLORD = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const NAKTXT = ['the swift healer', 'bearer of life’s weight', 'the cutting flame', 'growth and beauty', 'the searcher', 'storm and renewal', 'the return of the light', 'nourishment', 'coiled insight', 'ancestors and the throne', 'rest and pleasure', 'loyal partnership', 'skilled hands', 'the brilliant craft', 'the independent wind', 'the single goal', 'devoted friendship', 'the elder’s power', 'getting to the root', 'unbeaten conviction', 'lasting victory', 'listening and learning', 'rhythm and wealth', 'the hundred healers', 'fierce idealism', 'deep calm', 'safe passage home'];
const NUMTXT = { 1: 'independence and beginnings', 2: 'partnership and sensitivity', 3: 'expression and joy', 4: 'foundations and steady work', 5: 'freedom and change', 6: 'care and responsibility', 7: 'study and the inner life', 8: 'power and results', 9: 'compassion and completion', 11: 'intuition and inspiration', 22: 'the master builder', 33: 'the master teacher' };
const DAYTXT = { 1: 'a day to start something', 2: 'a day to cooperate and be patient', 3: 'a day to create and reach out', 4: 'a day for one solid hour of real work', 5: 'a day to break the routine', 6: 'a day to tend home and people', 7: 'a day to rest and reflect', 8: 'a day for money and decisions', 9: 'a day to finish and let go' };
const NUMEL = { 1: 'fire', 2: 'water', 3: 'air', 4: 'earth', 5: 'air', 6: 'water', 7: 'water', 8: 'earth', 9: 'fire', 11: 'air', 22: 'earth', 33: 'water' };
const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const STEMS = ['Wood', 'Wood', 'Fire', 'Fire', 'Earth', 'Earth', 'Metal', 'Metal', 'Water', 'Water'];
const ANTXT = { Rat: 'resourceful and quick', Ox: 'patient and strong', Tiger: 'brave and restless', Rabbit: 'gentle and careful', Dragon: 'bold and magnetic', Snake: 'wise and private', Horse: 'free and energetic', Goat: 'creative and kind', Monkey: 'clever and playful', Rooster: 'precise and proud', Dog: 'loyal and fair', Pig: 'generous and sincere' };
const CNEL = { Fire: 'fire', Earth: 'earth', Water: 'water', Metal: 'earth', Wood: 'air' };
const TZ = ['Imix', 'Ik’', 'Ak’bal', 'K’an', 'Chikchan', 'Kimi', 'Manik’', 'Lamat', 'Muluk', 'Ok', 'Chuwen', 'Eb', 'Ben', 'Ix', 'Men', 'Kib', 'Kaban', 'Etz’nab', 'Kawak', 'Ajaw'];
const TZTXT = ['the primal source', 'breath and spirit', 'night and the inner house', 'the seed and abundance', 'the serpent’s life force', 'release and transformation', 'the hand that heals', 'star and harmony', 'water and offering', 'the loyal heart', 'the weaver of play', 'the road of life', 'the reed and the home', 'the jaguar’s earth magic', 'the eagle’s vision', 'the elder’s wisdom', 'earth’s movement and thought', 'the flint mirror of truth', 'storm and renewal', 'the sun and wholeness'];
const TZEL = { red: 'fire', white: 'air', blue: 'water', yellow: 'earth' };
const CARDS = ['The Fool', 'The Magician', 'The High Priestess', 'The Empress', 'The Emperor', 'The Hierophant', 'The Lovers', 'The Chariot', 'Strength', 'The Hermit', 'Wheel of Fortune', 'Justice', 'The Hanged Man', 'Death', 'Temperance', 'The Devil', 'The Tower', 'The Star', 'The Moon', 'The Sun', 'Judgement', 'The World'];
const CARDEL = ['air', 'air', 'water', 'earth', 'fire', 'earth', 'air', 'water', 'fire', 'earth', 'fire', 'air', 'water', 'water', 'fire', 'earth', 'fire', 'air', 'water', 'fire', 'fire', 'earth'];
const CARDTXT = ['a leap of faith', 'will made real', 'inner knowing', 'abundance', 'structure and authority', 'tradition and teaching', 'choice and union', 'drive and direction', 'gentle courage', 'solitude and wisdom', 'cycles and chance', 'truth and balance', 'surrender and a new view', 'endings that free you', 'patience and blending', 'attachment and desire', 'sudden breakthrough', 'hope and renewal', 'dreams and uncertainty', 'joy and clarity', 'an awakening call', 'completion'];

// ------------------------------------------------------------------ maths the bundle doesn't have
const jdOf = ms => ms / 86400000 + 2440587.5;
// Mean lunar node (Meeus 22), longitude of date. ΔT of about a minute moves it by under a thousandth of a degree.
function meanNode(ms) { const T = (jdOf(ms) + 69 / 86400 - 2451545) / 36525; return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T ** 3 / 467441); }
// Lahiri (Chitrapaksha) ayanamsa, linear approximation good to about 1′ over 1900–2100.
const ayanamsa = ms => 23.85306 + (50.2788 / 3600) * ((jdOf(ms) - 2451545) / 365.25);
const raToLon = (ra, eps) => norm(atan2(sin(ra), cos(ra) * cos(eps)));
// Placidus: trisect the diurnal and nocturnal semi-arcs, iterating on each cusp's declination.
function placidus(ramc, lat, eps, asc, mc) {
  if (Math.abs(lat) >= 66) return null;
  const cusp = (f, above) => {
    let ra = ramc + (above ? f * 90 : 180 - f * 90);
    for (let i = 0; i < 50; i++) {
      const dec = asin(sin(eps) * sin(raToLon(ra, eps))), x = tan(lat) * tan(dec);
      if (Math.abs(x) >= 1) return null;
      const ad = asin(x), nra = above ? ramc + f * (90 + ad) : ramc + 180 - f * (90 - ad);
      if (Math.abs(nra - ra) < 1e-8) { ra = nra; break; }
      ra = nra;
    }
    return raToLon(ra, eps);
  };
  const c11 = cusp(1 / 3, true), c12 = cusp(2 / 3, true), c2 = cusp(2 / 3, false), c3 = cusp(1 / 3, false);
  if ([c11, c12, c2, c3].some(v => v === null)) return null;
  return [asc, c2, c3, norm(mc + 180), norm(c11 + 180), norm(c12 + 180), norm(asc + 180), norm(c2 + 180), norm(c3 + 180), mc, c11, c12];
}
const wholeSign = asc => Array.from({ length: 12 }, (_, i) => norm(Math.floor(norm(asc) / 30) * 30 + i * 30));
const equalHouses = asc => Array.from({ length: 12 }, (_, i) => norm(asc + i * 30));
function houseOf(lon, cusps) {
  for (let i = 0; i < 12; i++) { const a = cusps[i], b = cusps[(i + 1) % 12]; if (norm(lon - a) < norm(b - a)) return i + 1; }
  return 1;
}
function aspectBetween(a, b, orbMax) {
  const sep = Math.abs(norm(a - b + 180) - 180);
  for (const asp of ASPECTS) {
    const orb = Math.abs(sep - asp.angle), lim = typeof orbMax === 'function' ? orbMax(asp) : orbMax;
    if (orb <= lim) return { ...asp, orb };
  }
  return null;
}
// numerology (Pythagorean), Chinese year, Maya Tzolk'in, tarot birth card
const reduce = (n, keep) => { while (n > 9 && !(keep && (n === 11 || n === 22 || n === 33))) n = String(n).split('').reduce((a, c) => a + +c, 0); return n; };
const letterVal = c => { const i = c.charCodeAt(0) - 65; return i >= 0 && i < 26 ? (i % 9) + 1 : 0; };
const isV = c => 'AEIOU'.includes(c);
const nameSum = (name, keep = () => true) => name.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '').split('').filter(keep).reduce((a, c) => a + letterVal(c), 0);
function numerology(y, m, d, name) {
  const ok = name && /[a-z]/i.test(name);
  return {
    lifePath: reduce(reduce(m, true) + reduce(d, true) + reduce(y, true), true),
    expression: ok ? reduce(nameSum(name), true) : null,
    soulUrge: ok ? reduce(nameSum(name, isV), true) : null,
    personality: ok ? reduce(nameSum(name, c => !isV(c)), true) : null,
    birthday: reduce(d, true),
  };
}
function personalDay(bm, bd, ty, tm, td) { const py = reduce(reduce(bd) + reduce(bm) + reduce(ty)), pm = reduce(py + tm); return { year: py, month: pm, day: reduce(pm + td) }; }
function chinese(y, m, sunLon) {
  const cy = m <= 2 && sunLon >= 270 && sunLon < 315 ? y - 1 : y, k = ((cy - 4) % 60 + 60) % 60;
  return { year: cy, animal: ANIMALS[k % 12], element: STEMS[k % 10], yin: k % 2 === 1 };
}
function jdn(y, m, d) { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; }
function tzolkin(y, m, d) { const n = jdn(y, m, d) - 584283, i = ((n + 19) % 20 + 20) % 20; return { number: ((n + 3) % 13 + 13) % 13 + 1, index: i, name: TZ[i], colour: ['red', 'white', 'blue', 'yellow'][i % 4] }; }
function birthCard(y, m, d) {
  let n = String(y + m + d).split('').reduce((a, c) => a + +c, 0);
  while (n > 22) n = String(n).split('').reduce((a, c) => a + +c, 0);
  const i = n === 22 ? 0 : n; return { number: n, index: i, name: CARDS[i], element: CARDEL[i] };
}
const moonPhaseName = el => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][[6, 84, 96, 174, 186, 264, 276, 354, 360].findIndex(b => el < b) % 8];

// ------------------------------------------------------------------ the chart, read from Personality Islands
const HOUSE_LABEL = { equal: 'Equal', placidus: 'Placidus', whole: 'Whole Sign' };
let system = store.get('pi.reading.houses', 'equal');
if (!HOUSE_LABEL[system]) system = 'equal';

function sky(ms) {
  const out = {};
  for (const k of BODIES) {
    const l = core.ephem(EPH[k], ms), l2 = core.ephem(EPH[k], ms + 43200000), l1 = core.ephem(EPH[k], ms - 43200000);
    const speed = norm(l2 - l1 + 180) - 180;
    out[k] = { lon: l, speed, retro: k !== 'sun' && k !== 'moon' && speed < 0 };
  }
  out.node = { lon: meanNode(ms), speed: -0.053, retro: false };
  return out;
}

function readChart() {
  const W = core.chart;
  if (!W || !Array.isArray(W.bodies)) return null;
  const quiet = !!(window.__PI ? window.__PI.quiet : W.quiet) || !!W.quiet;
  const birth = W.birth || null, utc = typeof W.utc === 'number' ? W.utc : null;
  const pts = {};
  for (const b of W.bodies) if (PL[b.id]) pts[b.id] = { lon: norm(b.lon), retro: !!b.retro };
  if (utc != null) pts.node = { lon: meanNode(utc), retro: false };
  const asc = W.asc && typeof W.asc.lon === 'number' ? norm(W.asc.lon) : null;
  const mc = typeof W.mc === 'number' ? norm(W.mc) : null;
  const where = String(W.where || '');
  const canCompute = utc != null && birth && typeof birth.lat === 'number' && typeof birth.lon === 'number';
  const houses = {};
  if (asc != null) {
    houses.equal = /Equal/i.test(where) && W.cusps?.length === 12 ? W.cusps.map(norm) : equalHouses(asc);
    houses.whole = wholeSign(asc);
    if (/Placidus/i.test(where) && W.cusps?.length === 12) houses.placidus = W.cusps.map(norm);
    else if (canCompute && mc != null) houses.placidus = placidus(core.ramc(utc, birth.lon), birth.lat, core.eps(utc), asc, mc);
    if (!houses.placidus) delete houses.placidus;
  }
  let dmy = null;
  if (birth && /^\d{4}-\d{2}-\d{2}$/.test(birth.date || '')) { const [y, m, d] = birth.date.split('-').map(Number); dmy = { y, m, d }; }
  const mode = core.mode;
  return { W, name: W.name || 'This chart', when: W.when || '', where, quiet, birth, utc, pts, asc, mc, houses, dmy, mode, sample: !birth };
}

function cuspsFor(R) { return R.houses[system] || R.houses.equal || null; }
function pointsOf(R, cusps) {
  const out = [];
  for (const k of [...BODIES, 'node']) if (R.pts[k]) out.push({ key: k, lon: R.pts[k].lon, retro: R.pts[k].retro, house: cusps ? houseOf(R.pts[k].lon, cusps) : null });
  if (R.asc != null) out.push({ key: 'asc', lon: R.asc, house: 1 });
  if (R.mc != null) out.push({ key: 'mc', lon: R.mc, house: cusps ? houseOf(R.mc, cusps) : 10 });
  return out;
}
function natalOrb(a, b) {
  return asp => { const lum = a === 'sun' || a === 'moon' || b === 'sun' || b === 'moon', base = asp.name === 'sextile' ? 5 : asp.name === 'conjunction' || asp.name === 'opposition' ? 8 : 7; return lum ? base : base - 2; };
}
function natalAspects(R) {
  const pts = pointsOf(R, null).filter(p => p.key !== 'node'), out = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    if (pts[i].key === 'asc' && pts[j].key === 'mc') continue;
    const a = aspectBetween(pts[i].lon, pts[j].lon, natalOrb(pts[i].key, pts[j].key));
    if (a) out.push({ a: pts[i], b: pts[j], ...a });
  }
  return out.sort((x, y) => x.orb - y.orb);
}

// ------------------------------------------------------------------ wheel
function wheelSVG(R, cusps) {
  const cx = 200, cy = 200, asc = R.asc ?? 0, f = n => n.toFixed(1);
  const ang = lon => (180 + lon - asc) * D2R;
  const P = (lon, r) => [cx + r * Math.cos(ang(lon)), cy - r * Math.sin(ang(lon))];
  let s = '';
  for (let i = 0; i < 12; i++) {
    const a0 = i * 30, a1 = a0 + 30, [x0, y0] = P(a0, 192), [x1, y1] = P(a1, 192), [x2, y2] = P(a1, 162), [x3, y3] = P(a0, 162);
    s += `<path d="M${f(x0)} ${f(y0)} A192 192 0 0 0 ${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A162 162 0 0 1 ${f(x3)} ${f(y3)}Z" fill="${ECOL[elOf(i)]}" opacity=".88" stroke="#07040f" stroke-width="1.5"/>`;
    const [tx, ty] = P(a0 + 15, 177);
    s += `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" dominant-baseline="central" font-size="17" fill="#120a22">${SG[i]}${VS}</text>`;
  }
  s += '<circle cx="200" cy="200" r="162" fill="rgba(14,8,28,.92)" stroke="rgba(214,204,246,.3)"/><circle cx="200" cy="200" r="104" fill="none" stroke="rgba(214,204,246,.2)"/><circle cx="200" cy="200" r="88" fill="#07040f" stroke="rgba(214,204,246,.25)"/>';
  for (let d = 0; d < 360; d += 5) { const [a, b] = P(d, 162), [e, g] = P(d, d % 10 ? 158 : 155); s += `<line x1="${f(a)}" y1="${f(b)}" x2="${f(e)}" y2="${f(g)}" stroke="#a79fc4" stroke-width=".6"/>`; }
  if (cusps) cusps.forEach((h, i) => {
    const axis = i % 3 === 0, [a, b] = P(h, axis ? 192 : 162), [e, g] = P(h, 88);
    s += `<line x1="${f(a)}" y1="${f(b)}" x2="${f(e)}" y2="${f(g)}" stroke="${axis ? '#efeaf8' : 'rgba(214,204,246,.28)'}" stroke-width="${axis ? 1.6 : 1}"/>`;
    const [nx, ny] = P(h + norm(cusps[(i + 1) % 12] - h) / 2, 96);
    s += `<text x="${f(nx)}" y="${f(ny)}" text-anchor="middle" dominant-baseline="central" font-size="9" fill="#a79fc4">${i + 1}</text>`;
  });
  for (const x of natalAspects(R)) {
    if (x.name === 'conjunction') continue;
    const [a, b] = P(x.a.lon, 86), [e, g] = P(x.b.lon, 86);
    s += `<line x1="${f(a)}" y1="${f(b)}" x2="${f(e)}" y2="${f(g)}" stroke="${aspCol(x.name)}" stroke-width="${x.orb < 2 ? 1.6 : 1}" opacity=".75"/>`;
  }
  const pts = [...BODIES, 'node'].filter(k => R.pts[k]).map(k => ({ k, lon: R.pts[k].lon, d: R.pts[k].lon, r: R.pts[k].retro })).sort((a, b) => a.lon - b.lon);
  for (let it = 0; it < 40; it++) for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], gap = norm(b.d - a.d);
    if (gap < 9) { const push = (9 - gap) / 2; a.d = norm(a.d - push); b.d = norm(b.d + push); }
  }
  for (const p of pts) {
    const [a, b] = P(p.lon, 162), [e, g] = P(p.lon, 154), [gx, gy] = P(p.d, 134), [rx, ry] = P(p.d, 116), col = ECOL[elOf(signOf(p.lon))];
    s += `<line x1="${f(a)}" y1="${f(b)}" x2="${f(e)}" y2="${f(g)}" stroke="${col}" stroke-width="2"/>`;
    s += `<text x="${f(gx)}" y="${f(gy)}" text-anchor="middle" dominant-baseline="central" font-size="18" fill="#efeaf8">${PL[p.k].g}${VS}</text>`;
    s += `<text x="${f(rx)}" y="${f(ry)}" text-anchor="middle" dominant-baseline="central" font-size="9" fill="${col}">${Math.floor(p.lon % 30)}°${p.r ? 'ʀ' : ''}</text>`;
  }
  if (R.asc != null) { const [ax, ay] = P(R.asc, 198); s += `<text x="${f(ax - 2)}" y="${f(ay)}" text-anchor="end" dominant-baseline="central" font-size="10" font-weight="600" fill="#efeaf8">AC</text>`; }
  if (R.mc != null) { const [mx, my] = P(R.mc, 198); s += `<text x="${f(mx)}" y="${f(my - 4)}" text-anchor="middle" font-size="10" font-weight="600" fill="#efeaf8">MC</text>`; }
  return s;
}
function moonSVG(el) {
  const k = cos(el), r = 50, rx = Math.abs(k) * r, waxing = el < 180;
  const lit = `M60 10 A50 50 0 0 ${waxing ? 1 : 0} 60 110 A${rx.toFixed(1)} 50 0 0 ${(k > 0) === waxing ? 0 : 1} 60 10Z`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" fill="#1a1030" stroke="rgba(214,204,246,.3)"/><path d="${lit}" fill="#efeaf8"/></svg>`;
}

// ------------------------------------------------------------------ panel
const TABS = [['today', 'Today'], ['chart', 'Chart'], ['traditions', 'Traditions'], ['agree', 'Where they agree'], ['practice', 'Practice'], ['ask', 'Ask'], ['about', 'About']];
let tab = store.get('pi.reading.tab', 'today');
if (!TABS.some(t => t[0] === tab)) tab = 'today';
let R = null, lastFocus = null, transitList = [];

const panel = document.createElement('aside');
panel.id = 'reading';
panel.className = 'panel';
panel.hidden = true;
panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-labelledby', 'rdTitle');
panel.innerHTML = `
  <div class="rd-head">
    <div><p class="eyebrow">Written in the Stars</p><h2 id="rdTitle">Reading</h2><p class="sub" id="rdSub"></p></div>
    <button class="rd-close" id="rdClose" type="button" aria-label="Close the reading"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg></button>
  </div>
  <div class="rd-tabs" role="tablist" aria-label="Reading sections">${TABS.map(([k, l]) => `<button type="button" role="tab" id="rdTab-${k}" aria-controls="rdPanel-${k}" aria-selected="false" tabindex="-1">${l}</button>`).join('')}</div>
  <div class="rd-body" id="rdBody">${TABS.map(([k]) => `<section role="tabpanel" id="rdPanel-${k}" aria-labelledby="rdTab-${k}" tabindex="0" hidden></section>`).join('')}</div>`;
document.body.appendChild(panel);

function setTab(k, focus) {
  tab = k; store.set('pi.reading.tab', k);
  for (const [t] of TABS) {
    const b = $id('rdTab-' + t), on = t === k;
    b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    $id('rdPanel-' + t).hidden = !on;
  }
  $id('rdBody').scrollTop = 0;
  if (focus) $id('rdTab-' + k).focus();
  renderTab();
}
panel.querySelector('.rd-tabs').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) setTab(b.id.slice(6)); });
panel.querySelector('.rd-tabs').addEventListener('keydown', e => {
  const i = TABS.findIndex(t => t[0] === tab);
  const j = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1;
  if (j >= 0) { e.preventDefault(); setTab(TABS[j][0], true); }
});
// keep typing in the panel from reaching the 3D scene's shortcuts
panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); close(); } e.stopPropagation(); });
panel.addEventListener('keyup', e => e.stopPropagation());
$id('rdClose').addEventListener('click', () => close());

function open(which) {
  R = readChart();
  if (!R) { window.__PI?.toast?.('The chart is still loading.'); return; }
  lastFocus = document.activeElement;
  panel.hidden = false;
  document.querySelectorAll('.rd-toggle').forEach(b => b.setAttribute('aria-expanded', 'true'));
  renderHead();
  setTab(which || tab);
  $id('rdTab-' + tab).focus();
}
function close() {
  if (panel.hidden) return;
  panel.hidden = true;
  stopSit(false);
  document.querySelectorAll('.rd-toggle').forEach(b => b.setAttribute('aria-expanded', 'false'));
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}
const toggle = () => (panel.hidden ? open() : close());
window.__PIreading = { open, close, toggle };

function refresh() {
  if (panel.hidden) return;
  const next = readChart(); if (!next) return;
  R = next; renderHead(); renderTab();
}

function renderHead() {
  const modeWord = { transits: ' · natal chart under transits', synastry: ' · first chart of the pair', prog: '', return: '' }[R.mode] || '';
  $id('rdTitle').textContent = `${R.name}${/s$/.test(R.name) ? '’' : '’s'} reading`;
  const bits = [];
  if (R.quiet) bits.push('Birth details hidden');
  else if (R.when) bits.push(R.when);
  if (!R.quiet && R.birth?.place) bits.push(R.birth.place);
  $id('rdSub').textContent = bits.join(' · ') + modeWord;
}

function renderTab() {
  if (!R) return;
  ({ today: renderToday, chart: renderChartTab, traditions: renderTrads, agree: renderAgree, practice: renderPractice, ask: renderAsk, about: renderAbout })[tab]();
}

const needDate = what => `<p class="note">${R.quiet ? `Hidden while “Hide my details” is on, because ${what} would give away the birth date.` : `This is a sample chart with no birth date. Build your own chart from the chart menu to see ${what}.`}</p>`;
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- Today: the day's reading, the Moon, the number of the day and the Sky now list
let skyDate = localDay();
function transitsFor(ms) {
  const now = sky(ms), next = sky(ms + 86400000), natal = pointsOf(R, cuspsFor(R)), out = [];
  for (const k of BODIES) for (const n of natal) {
    const a = aspectBetween(now[k].lon, n.lon, k === 'moon' ? 2 : 3); if (!a) continue;
    const orb2 = Math.abs(Math.abs(norm(next[k].lon - n.lon + 180) - 180) - a.angle), applying = orb2 < a.orb, rate = Math.abs(orb2 - a.orb);
    out.push({ t: k, n, ...a, applying, days: applying && rate > 0 ? a.orb / rate : null, retro: now[k].retro });
  }
  return { now, list: out.sort((p, q) => p.orb - q.orb) };
}
function renderToday() {
  const el = $id('rdPanel-today');
  const isToday = skyDate === localDay();
  const [y, m, d] = skyDate.split('-').map(Number);
  const when = isToday ? new Date() : new Date(y, m - 1, d, 12);
  const ms = when.getTime();
  const { now, list } = transitsFor(ms);
  transitList = list;
  const elong = norm(now.moon.lon - now.sun.lon), lit = (1 - cos(elong)) / 2, mz = fmt(now.moon.lon);
  const young = elong < 90 ? 'young ' : elong > 270 ? 'old ' : '';
  const top = list.find(x => x.t !== 'moon' || x.orb <= 1.2) || null;
  const pd = R.dmy && !R.quiet ? personalDay(R.dmy.m, R.dmy.d, y, m, d) : null;
  const lead = top ? `${PL[top.t].t} ${LEADVERB[top.name]} your ${YOUR[top.n.key]}` : 'A quiet sky over this chart';
  const dayLabel = when.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: isToday ? undefined : 'numeric' });
  el.innerHTML = `
    <div class="rd-today">
      <div class="rd-lead"><div class="lbl">${esc(dayLabel)}</div>
        <p class="big">${esc(lead)}${pd ? `, on ${an(pd.day)} ${pd.day} day` : ''} under a ${young}${mz.sign} Moon${pd ? `: ${DAYTXT[pd.day]}` : ''}.</p>
        ${top ? `<span class="pill"><span class="g">${PL[top.t].g}${VS}</span> ${PL[top.t].n} ${top.name} your ${PL[top.n.key].n}${top.orb < .5 ? ', exact' : ''}</span>` : ''}
        ${pd ? `<span class="pill">${cap(an(pd.day))} ${pd.day} day</span>` : ''}<span class="pill"><span class="dot" style="background:${ECOL[elOf(mz.si)]}"></span>Moon in ${mz.sign}</span>
      </div>
      <div class="rd-card rd-moon">${moonSVG(elong)}<h3>${moonPhaseName(elong)}</h3><div class="muted">${Math.round(lit * 100)}% lit · in ${mz.sign}</div><div class="small">The Moon ${SIGNTXT[mz.si]}. It changes sign every two to three days.</div></div>
    </div>
    <div class="rd-card" style="margin-top:14px">
      <h3>Number of the day</h3>
      ${pd ? `<div class="rd-numday"><div class="n">${pd.day}</div><div><b>Personal day ${pd.day}</b>: ${DAYTXT[pd.day]}.<br><span class="muted">Inside a personal year ${pd.year} (${NUMTXT[pd.year]}) and month ${pd.month}.</span></div></div><p class="small">Worked out from the birth day and month plus the date above, each reduced to a single digit.</p>` : needDate('the number of the day')}
    </div>
    <div style="margin-top:18px">
      <div class="rd-skyhead"><div><h3 style="margin:0">Sky now</h3><p class="small" style="margin:2px 0 0">Where the planets are on the date you pick, and which points of the chart they touch (within 3°, the Moon within 2°).</p></div>
        <label class="f">Date<input type="date" id="rdSkyDate" value="${skyDate}" min="1800-01-01" max="2200-12-31"></label></div>
      <div class="chips" style="margin:8px 0 12px">${[...BODIES, 'node'].map(k => { const z = fmt(now[k].lon); return `<span class="chip"><span class="g">${PL[k].g}${VS}</span> <span style="color:${ECOL[elOf(z.si)]}">${z.deg}° ${z.sign}</span>${now[k].retro ? ' <b style="color:var(--rd-hard)">R</b>' : ''}</span>`; }).join('')}</div>
      <div class="rd-tlist">${list.length ? list.map(x => {
        const nh = x.n.house ? ` Area: ${HS[x.n.house - 1]}.` : '';
        const w = x.applying ? (x.days != null && x.days < 60 ? `building · exact in ~${x.days < 1 ? 'under a day' : Math.round(x.days) + ' days'}` : 'building') : 'easing off';
        return `<div class="rd-t ${kindOf(x.name)}"><div class="sym">${PL[x.t].g}${VS}${x.sym}${PL[x.n.key].g}${VS}</div>
          <div><b>${PL[x.t].n}${x.retro ? ' (retrograde)' : ''} ${x.name} natal ${PL[x.n.key].n}</b><p>${PL[x.t].n} (${PL[x.t].k}) ${VERB[x.name]} your ${YOUR[x.n.key]}.${nh}</p></div>
          <div class="orb">${x.orb.toFixed(1)}°<br>${w}</div></div>`;
      }).join('') : '<p class="small">Nothing within orb on this date: a quiet sky for this chart.</p>'}</div>
    </div>`;
  $id('rdSkyDate').addEventListener('change', e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { skyDate = e.target.value; renderToday(); $id('rdSkyDate').focus(); } });
}

// ---------- Chart: wheel, house switch, placements, elements, aspects
function sentence(k, lon, house) {
  const z = fmt(lon), sk = SK[z.si];
  let t = `${cap(PL[k].k)}, expressed in ${/^[aeiou]/.test(sk) ? 'an' : 'a'} ${sk} way`;
  if (house) t += `, centred on ${HS[house - 1]}`;
  return t + '.';
}
function renderChartTab() {
  const el = $id('rdPanel-chart'), cusps = cuspsFor(R), used = R.houses[system] ? system : 'equal';
  const pts = pointsOf(R, cusps);
  const notes = [];
  if (!cusps) notes.push('This chart has no Ascendant, so houses are left out.');
  else notes.push(`${HOUSE_LABEL[used]} houses in this panel · the 3D islands use ${/Placidus/i.test(R.where) ? 'Placidus' : 'Equal'} houses · tropical zodiac.`);
  if (system === 'placidus' && !R.houses.placidus) notes.push(R.birth && Math.abs(R.birth.lat) >= 66 ? 'Placidus can’t be drawn this close to the poles, so Equal houses are shown.' : 'Placidus needs a birth time and place, so Equal houses are shown.');
  if (!R.pts.node) notes.push('The North Node needs a birth date, so it is left out of this sample.');
  const w = { sun: 2, moon: 2, asc: 2 }, tally = [0, 0, 0, 0];
  for (const p of pts) if (p.key !== 'node' && p.key !== 'mc') tally[signOf(p.lon) % 4] += w[p.key] || 1;
  const tot = tally.reduce((a, b) => a + b, 0) || 1;
  const asp = natalAspects(R);
  el.innerHTML = `
    <div class="rd-chart">
      <div>
        <svg class="rd-wheel" viewBox="-14 -14 428 428" role="img" aria-label="Chart wheel for ${esc(R.name)}">${wheelSVG(R, cusps)}</svg>
        <div class="rd-keyrow"><span><i style="background:var(--el-fire)"></i>Fire</span><span><i style="background:var(--el-earth)"></i>Earth</span><span><i style="background:var(--el-air)"></i>Air</span><span><i style="background:var(--el-water)"></i>Water</span><span><span style="color:var(--rd-hard)">hard</span> / <span style="color:var(--rd-soft)">soft</span> aspects</span></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between">
        <div class="rd-seg" role="group" aria-label="House system for this panel">${Object.keys(HOUSE_LABEL).map(k => `<button type="button" data-sys="${k}" aria-pressed="${k === system}"${R.houses[k] ? '' : ' disabled title="Needs a birth time and place"'}>${HOUSE_LABEL[k]}</button>`).join('')}</div>
        <p class="small" style="margin:0;flex:1 1 260px">${esc(notes.join(' '))}</p>
      </div>
      <div class="rd-card"><h3>Placements</h3>
        <table><thead><tr><th>Planet</th><th>Position</th><th>House</th></tr></thead><tbody>${pts.map(p => {
          const z = fmt(p.lon);
          return `<tr><td><span class="gl">${PL[p.key].g}${VS}</span> ${PL[p.key].n}${p.retro ? '<span class="R" title="Retrograde">R</span>' : ''}</td>
            <td><b style="color:${ECOL[elOf(z.si)]};font-weight:600"><span class="g">${SG[z.si]}${VS}</span> ${z.sign}</b> ${z.deg}°${String(z.min).padStart(2, '0')}′<p>${esc(sentence(p.key, p.lon, cusps ? p.house : null))}</p></td>
            <td>${cusps ? p.house : '—'}</td></tr>`;
        }).join('')}</tbody></table></div>
      <div class="rd-grid">
        <div class="rd-card"><h3>Elements</h3>${EL.map((e, i) => `<div class="bar"><b>${cap(e)}</b><div class="t"><i style="width:${Math.max(4, tally[i] / tot * 100)}%;background:${ECOL[e]}"></i></div><span>${tally[i]}</span></div>`).join('')}<p class="small" style="margin:0">Sun, Moon and Ascendant count double.</p></div>
        <div class="rd-card"><h3>Aspects</h3><p class="small">How the planets talk to each other. Tighter orbs are stronger.</p>
          <div class="chips">${asp.slice(0, 24).map(x => `<span class="chip" title="${x.name}, orb ${x.orb.toFixed(1)}°"><span style="color:${aspCol(x.name)}">${x.sym}</span> ${PL[x.a.key].n} ${x.name} ${PL[x.b.key].n} <span class="small">${x.orb.toFixed(1)}°</span></span>`).join('') || '<span class="small">No major aspects.</span>'}</div></div>
      </div>
    </div>`;
  el.querySelector('.rd-seg').addEventListener('click', e => {
    const b = e.target.closest('button[data-sys]'); if (!b || b.disabled) return;
    system = b.dataset.sys; store.set('pi.reading.houses', system); renderChartTab();
    el.querySelector(`.rd-seg button[data-sys="${system}"]`).focus();
  });
}

// ---------- Traditions and Where they agree
const nameKey = () => `${R.name}|${R.birth?.date || ''}`;
const birthNames = store.get('pi.reading.names', {});
function traditions() {
  if (!R.dmy || R.quiet) return null;
  const { y, m, d } = R.dmy, ay = ayanamsa(R.utc), sid = k => norm(R.pts[k].lon - ay);
  const moonSid = sid('moon'), nakI = Math.floor(moonSid / (360 / 27));
  return {
    ay, sid, sidAsc: R.asc != null ? norm(R.asc - ay) : null,
    nak: { i: nakI, name: NAK[nakI], pada: Math.floor((moonSid % (360 / 27)) / (360 / 108)) + 1, lord: NAKLORD[nakI % 9] },
    num: numerology(y, m, d, birthNames[nameKey()] || ''),
    cn: chinese(y, m, R.pts.sun.lon), tz: tzolkin(y, m, d), card: birthCard(y, m, d),
  };
}
const trad = (title, el, key, lines, note) => `<article class="rd-card trad"><h3><span class="dot" style="background:${ECOL[el]}"></span>${title}</h3><div class="k">${key}</div>${note ? `<p class="small" style="margin:0">${note}</p>` : ''}<dl>${lines.map(l => `<dt>${l[0]}</dt><dd>${l[1]}</dd>`).join('')}</dl></article>`;
function renderTrads() {
  const el = $id('rdPanel-traditions'), T = traditions();
  const sun = signOf(R.pts.sun.lon), moon = signOf(R.pts.moon.lon), asc = R.asc != null ? signOf(R.asc) : null;
  let h = '<p class="small" style="margin-top:0">One chart, read through several traditions at once. For reflection, not prediction.</p><div class="rd-grid">';
  h += trad('Western astrology', elOf(sun), `${SIGNS[sun]} Sun`, [['Sun', `${SIGNS[sun]}: ${SIGNTXT[sun]}`], ['Moon', `${SIGNS[moon]}: ${SIGNTXT[moon]}`], ['Rising', asc == null ? 'Needs a birth time' : `${SIGNS[asc]}: ${SIGNTXT[asc]}`]], 'Tropical zodiac, tied to the seasons.');
  if (T) {
    const vr = k => { const s = signOf(T.sid(k)); return `${RASHI[s]} (${SIGNS[s]})`; }, n = T.num;
    const num = v => v ? `${v}: ${NUMTXT[v]}` : '—';
    h += trad('Vedic astrology (Jyotish)', elOf(signOf(T.sid('moon'))), `Moon in ${T.nak.name}`, [['Lagna', T.sidAsc == null ? 'Needs a birth time' : `${RASHI[signOf(T.sidAsc)]} (${SIGNS[signOf(T.sidAsc)]})`], ['Moon sign', vr('moon')], ['Nakshatra', `${T.nak.name}, pada ${T.nak.pada}: ${NAKTXT[T.nak.i]}. Ruled by ${T.nak.lord}`], ['Sun', vr('sun')]], `Sidereal zodiac, tied to the stars (Lahiri, ${T.ay.toFixed(2)}° behind tropical).`);
    h += trad('Numerology', NUMEL[n.lifePath], `Life path ${n.lifePath}`, [['Life path', num(n.lifePath)], ['Expression', n.expression ? num(n.expression) : 'Needs the full birth name below'], ['Soul urge', num(n.soulUrge)], ['Personality', num(n.personality)], ['Birthday', num(n.birthday)]], 'Pythagorean letter values; Y counted as a consonant.');
    h += trad('Chinese zodiac', CNEL[T.cn.element], `${T.cn.element} ${T.cn.animal}`, [['Animal', `${T.cn.animal}: ${ANTXT[T.cn.animal]}`], ['Element', `${T.cn.element}, ${T.cn.yin ? 'yin' : 'yang'}`], ['Year', `${T.cn.year} solar year`]], 'Year begins at Lichun, around 4 February.');
    h += trad('Maya day count (Tzolk’in)', TZEL[T.tz.colour], `${T.tz.number} ${T.tz.name}`, [['Day sign', `${T.tz.name}: ${TZTXT[T.tz.index]}`], ['Tone', `${T.tz.number} of 13`], ['Colour', T.tz.colour]], 'The 260-day sacred calendar, using the standard (GMT) correlation.');
    h += trad('Tarot birth card', T.card.element, T.card.name, [['Number', T.card.number], ['Meaning', CARDTXT[T.card.index]]], 'Day + month + year, added up and reduced to 22 or less.');
  }
  h += '</div>';
  if (!T) h += needDate('the Vedic, numerology, Chinese, Maya and tarot readings');
  else h += `<div class="rd-card" style="margin-top:14px"><label class="f">Full birth name, for numerology<input id="rdBirthName" autocomplete="off" value="${esc(birthNames[nameKey()] || '')}" placeholder="As on the birth certificate, in English letters"></label><p class="small" style="margin:6px 0 0">Kept on this device only, and never put in a chart link.</p></div>`;
  el.innerHTML = h;
  const inp = $id('rdBirthName');
  if (inp) inp.addEventListener('change', () => { birthNames[nameKey()] = inp.value.trim().slice(0, 120); store.set('pi.reading.names', birthNames); renderTrads(); $id('rdBirthName')?.focus(); });
}
function renderAgree() {
  const el = $id('rdPanel-agree'), T = traditions();
  if (!T) { el.innerHTML = needDate('how the traditions vote'); return; }
  const v = [], add = (src, what, e, how) => v.push({ src, what, e, how });
  const sname = lon => SIGNS[signOf(lon)];
  add('Western', `${sname(R.pts.sun.lon)} Sun`, elOf(signOf(R.pts.sun.lon)), 'sign element');
  add('Western', `${sname(R.pts.moon.lon)} Moon`, elOf(signOf(R.pts.moon.lon)), 'sign element');
  if (R.asc != null) add('Western', `${sname(R.asc)} rising`, elOf(signOf(R.asc)), 'sign element');
  add('Vedic', `${RASHI[signOf(T.sid('moon'))]} Moon`, elOf(signOf(T.sid('moon'))), 'sign element');
  if (T.sidAsc != null) add('Vedic', `${RASHI[signOf(T.sidAsc)]} lagna`, elOf(signOf(T.sidAsc)), 'sign element');
  add('Numerology', `Life path ${T.num.lifePath}`, NUMEL[T.num.lifePath], 'number temperament');
  add('Chinese', `${T.cn.element} ${T.cn.animal}`, CNEL[T.cn.element], T.cn.element === 'Wood' ? 'wood as wind (the trigram Xun)' : T.cn.element === 'Metal' ? 'metal as solid ground' : 'same element');
  add('Maya', `${T.tz.number} ${T.tz.name}`, TZEL[T.tz.colour], `${T.tz.colour} day sign`);
  add('Tarot', T.card.name, T.card.element, 'card’s astrological ruler');
  const cnt = { fire: 0, earth: 0, air: 0, water: 0 }; v.forEach(x => cnt[x.e]++);
  const order = EL.slice().sort((a, b) => cnt[b] - cnt[a]), top = order[0], total = v.length;
  const WORD = { fire: 'Fire: courage, drive and spark', earth: 'Earth: patience, craft and building', air: 'Air: ideas, words and connection', water: 'Water: feeling, intuition and care' };
  el.innerHTML = `<div class="rd-grid">
    <div class="rd-card"><h3>${cnt[top]} of ${total} traditions lean toward <span style="color:${ECOL[top]}">${top}</span></h3>
      <p class="muted">${WORD[top]}. ${cnt[order[1]] === cnt[top] ? `It shares first place with ${order[1]}, so both run strong.` : `Next comes ${order[1]}.`} The quietest is ${order[3]}${cnt[order[3]] === 0 ? ', with no votes at all: a place to grow' : ''}.</p>
      ${order.map(e => `<div class="bar"><b style="color:${ECOL[e]}">${cap(e)}</b><div class="t"><i style="width:${(cnt[e] / total * 100).toFixed(0)}%;background:${ECOL[e]}"></i></div><span>${cnt[e]}</span></div>`).join('')}
      <p class="small">How the traditions are sorted into elements is this page’s own mapping, listed beside each vote.</p></div>
    <div class="rd-card"><h3>Every vote</h3><ul class="votes">${v.map(x => `<li><span class="dot" style="background:${ECOL[x.e]}"></span><span><b>${x.src}</b>: ${esc(x.what)} <span class="muted">· ${x.e}, by ${x.how}</span></span></li>`).join('')}</ul></div>
  </div>`;
}

// ---------- Practice: today's intention, the kept-days run and a meditation timer
const pstore = () => { const p = store.get('pi.reading.practice', null); return p && typeof p === 'object' ? { kept: p.kept || {}, sits: p.sits || [], intents: p.intents || {} } : { kept: {}, sits: [], intents: {} }; };
let mins = 10, timer = null, endAt = 0, startedAt = 0, actx = null;
function renderPractice() {
  const el = $id('rdPanel-practice'), ps = pstore(), today = localDay(), now = new Date();
  const pd = R.dmy && !R.quiet ? personalDay(R.dmy.m, R.dmy.d, now.getFullYear(), now.getMonth() + 1, now.getDate()) : null;
  let streak = 0; const d0 = new Date(); if (!ps.kept[today]) d0.setDate(d0.getDate() - 1);
  while (ps.kept[localDay(d0)] && streak < 5000) { streak++; d0.setDate(d0.getDate() - 1); }
  const wk = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); wk.push(`<div>${d.toLocaleDateString(undefined, { weekday: 'narrow' })}<span class="${ps.kept[localDay(d)] ? 'k' : ''}"></span></div>`); }
  el.innerHTML = `<div class="rd-grid">
    <div class="rd-card"><h3>Today’s intention</h3>
      <p class="small">${pd ? `Suggested for ${an(pd.day)} ${pd.day} day: ${DAYTXT[pd.day].replace('a day ', '')}.` : 'One line for the day ahead.'}</p>
      <textarea id="rdIntent" aria-label="Today’s intention">${esc(ps.intents[today] || '')}</textarea>
      <div style="margin-top:10px"><button class="rd-btn main" type="button" id="rdKeep">${ps.kept[today] ? 'Kept ✓' : 'Keep today'}</button></div>
      <p class="muted">${ps.kept[today] ? `Today is kept. ${streak}-day run.` : streak ? `${streak}-day run so far. Keep today to add to it.` : 'Write one line, then keep the day.'}</p>
      <div class="week">${wk.join('')}</div>
      <p class="small" style="margin:0">Kept on this device only.</p></div>
    <div class="rd-card rd-timer"><h3>Sit</h3>
      <svg viewBox="0 0 210 210" aria-hidden="true"><circle cx="105" cy="105" r="92" fill="none" stroke="rgba(214,204,246,.18)" stroke-width="10"/><circle id="rdRing" cx="105" cy="105" r="92" fill="none" stroke="var(--rd-rose)" stroke-width="10" stroke-linecap="round" transform="rotate(-90 105 105)" stroke-dasharray="578" stroke-dashoffset="578"/><text id="rdClock" x="105" y="118" text-anchor="middle" fill="#efeaf8" font-size="40" font-family="Cormorant Garamond, Georgia, serif">10:00</text></svg>
      <div class="presets" role="group" aria-label="Length of the sit">${[5, 10, 20, 30].map(m => `<button type="button" data-m="${m}" aria-pressed="${m === mins}"${timer ? ' disabled' : ''}>${m} min</button>`).join('')}</div>
      <div style="display:flex;gap:8px"><button class="rd-btn main" type="button" id="rdSit"${timer ? ' hidden' : ''}>Begin</button><button class="rd-btn" type="button" id="rdStop"${timer ? '' : ' hidden'}>End early</button></div>
      <p class="small" style="margin:0">A soft bell sounds at the end.</p>
      <ul class="log">${ps.sits.slice(-30).reverse().map(s => `<li><span>${new Date(s.t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span><b>${s.m} min</b></li>`).join('') || '<li class="muted">Your sits will appear here.</li>'}</ul>
    </div></div>`;
  if (timer) tick(); else setClock(mins * 60, 0);
  $id('rdIntent').addEventListener('input', e => { const p = pstore(); p.intents[today] = e.target.value.slice(0, 500); store.set('pi.reading.practice', p); });
  $id('rdKeep').addEventListener('click', () => { const p = pstore(); p.kept[today] = !p.kept[today]; store.set('pi.reading.practice', p); renderPractice(); $id('rdKeep').focus(); });
  el.querySelector('.presets').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (!b || timer) return; mins = +b.dataset.m; renderPractice(); el.querySelector(`.presets button[data-m="${mins}"]`).focus(); });
  $id('rdSit').addEventListener('click', startSit);
  $id('rdStop').addEventListener('click', () => stopSit(false));
}
function setClock(sec, frac) {
  const c = $id('rdClock'), r = $id('rdRing'); if (!c || !r) return;
  c.textContent = Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
  r.setAttribute('stroke-dashoffset', (578 * (1 - frac)).toFixed(1));
}
function tick() { const left = Math.max(0, (endAt - Date.now()) / 1000); setClock(Math.ceil(left), 1 - left / (mins * 60)); if (left <= 0) stopSit(true); }
function startSit() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch (e) { actx = null; }
  startedAt = Date.now(); endAt = startedAt + mins * 60000; timer = setInterval(tick, 250);
  if (tab === 'practice' && !panel.hidden) { renderPractice(); $id('rdStop').focus(); }
}
function bell() {
  try {
    if (!actx) return;
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.frequency.value = 432; o.type = 'sine';
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 4);
    o.connect(g).connect(actx.destination); o.start(); o.stop(t + 4.1);
  } catch (e) {}
}
function stopSit(done) {
  if (!timer) return;
  clearInterval(timer); timer = null;
  const m = Math.round((Date.now() - startedAt) / 60000);
  if (m >= 1) { const p = pstore(); p.sits.push({ t: Date.now(), m }); p.sits = p.sits.slice(-200); store.set('pi.reading.practice', p); }
  if (done) bell();
  if (tab === 'practice' && !panel.hidden) { renderPractice(); $id('rdSit')?.focus(); }
}

// ---------- Ask: questions to Claude with only the context that's ticked (works when opened on claude.ai)
const STARTERS = ['What are my biggest strengths?', 'How do I work best?', 'What is today’s sky asking of me?', 'What helps me recharge?'];
const SYSTEM = 'You are the reading voice of "Written in the Stars" inside Personality Islands, a warm, grounded astrology companion. Speak plainly to someone who may not know astrology. Use only the chart data given; never invent placements. Treat astrology as a lens for reflection and timing, never as certainty: no medical, legal or financial instructions, no predictions of illness, death or disaster. Be specific to the placements, name the ones you draw on, and finish with one practical suggestion. Keep answers under 220 words, no headings, Australian spelling.';
let sample = null, busy = null, history = [], askLog = [], askState = 'Connecting…';
if (window.claude && window.claude.use) window.claude.use('sample').then(s => { sample = s; askState = s ? '' : 'Asking works when this page is opened on claude.ai.'; if (tab === 'ask' && !panel.hidden) renderAsk(); }).catch(() => { askState = 'Asking is not available in this view.'; });
else askState = 'Asking works when this page is opened on claude.ai. Everything else in the reading works here.';
function askContext(useChart, useSky) {
  const parts = [], cusps = cuspsFor(R);
  if (useChart) {
    parts.push(`MAIN CHART — ${R.name}${R.quiet ? ' (birth details hidden)' : R.when ? ', ' + R.when : ''}. ${cusps ? HOUSE_LABEL[R.houses[system] ? system : 'equal'] + ' houses.' : 'No houses.'}`);
    parts.push(pointsOf(R, cusps).map(p => `${PL[p.key].n}: ${fmt(p.lon).text}${cusps && p.house ? ', house ' + p.house : ''}${p.retro ? ', retrograde' : ''}`).join('\n'));
    parts.push('Aspects: ' + natalAspects(R).slice(0, 18).map(x => `${PL[x.a.key].n} ${x.name} ${PL[x.b.key].n} (${x.orb.toFixed(1)}°)`).join('; '));
  }
  if (useSky) {
    if (!transitList.length) transitList = transitsFor(Date.now()).list;
    parts.push(`TRANSITS on ${skyDate}: ` + (transitList.map(x => `transiting ${PL[x.t].n} ${x.name} natal ${PL[x.n.key].n} (${x.orb.toFixed(1)}°, ${x.applying ? 'applying' : 'separating'})`).join('; ') || 'none within orb'));
  }
  return parts.join('\n\n');
}
function renderAsk() {
  const el = $id('rdPanel-ask');
  el.innerHTML = `<p class="small" style="margin-top:0">Questions go to Claude with only the context you tick. Astrology here is a lens for reflection, not a forecast or professional advice.</p>
    <div class="rd-card rd-stack">
      <div class="chips"><label class="chk"><input type="checkbox" id="rdCtxChart" checked> This chart</label><label class="chk"><input type="checkbox" id="rdCtxSky" checked> Transits for the Sky now date</label></div>
      <div class="chips" id="rdStarters">${STARTERS.map(s => `<button class="chip" type="button">${esc(s)}</button>`).join('')}</div>
      <div class="rd-msgs" id="rdMsgs" aria-live="polite">${askLog.map(m => `<div class="m ${m.c}">${esc(m.t)}</div>`).join('')}</div>
      <form class="rd-askrow" id="rdAskForm"><textarea id="rdQ" placeholder="What does this chart say about how I work best?" aria-label="Your question"></textarea><button class="rd-btn main" type="submit" id="rdAskBtn"${busy ? ' disabled' : ''}>Ask</button></form>
      <p class="small" id="rdAskNote" style="margin:0">${esc(askState)}</p>
    </div>`;
  $id('rdStarters').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $id('rdQ').value = b.textContent; ask(); } });
  $id('rdAskForm').addEventListener('submit', e => { e.preventDefault(); ask(); });
  $id('rdQ').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } });
  const log = $id('rdMsgs'); log.scrollTop = log.scrollHeight;
}
function addMsg(c, t) { askLog.push({ c, t }); askLog = askLog.slice(-30); const d = document.createElement('div'); d.className = 'm ' + c; d.textContent = t; const log = $id('rdMsgs'); log?.appendChild(d); if (log) log.scrollTop = log.scrollHeight; return { d, i: askLog.length - 1 }; }
async function ask() {
  const q = $id('rdQ').value.trim(); if (!q || busy) return;
  if (!sample) { $id('rdAskNote').textContent = askState || 'Asking is not available in this view.'; return; }
  addMsg('u', q); $id('rdQ').value = '';
  const ctx = askContext($id('rdCtxChart').checked, $id('rdCtxSky').checked);
  const msgs = [...history, { role: 'user', content: `${SYSTEM}\n\n${ctx || 'No chart context was shared.'}\n\nQUESTION: ${q}` }];
  const out = addMsg('a', 'Reading the chart…');
  busy = new AbortController(); $id('rdAskBtn').disabled = true;
  const set = t => { askLog[out.i] = { c: 'a', t }; out.d.textContent = t; const log = $id('rdMsgs'); if (log) log.scrollTop = log.scrollHeight; };
  try {
    const r = await sample(msgs, { cache: false, signal: busy.signal, onText: ({ text }) => set(text) });
    set(r.text);
    history.push({ role: 'user', content: q }, { role: 'assistant', content: r.text }); history = history.slice(-8);
  } catch (err) {
    set(err && err.code === 'rate_limited' ? 'Too many questions at once. Try again in a minute.' : err && err.code === 'not_granted' ? 'Asking was not allowed, so nothing was sent.' : 'That question could not be answered just now.');
  } finally { busy = null; const b = $id('rdAskBtn'); if (b) b.disabled = false; }
}

// ---------- About: how the numbers are made and the questions people ask
const FAQ = [
  ['How accurate is it?', 'Planet positions come from the astronomy-engine library, the same calculation that places the 3D islands, and are good to well under an arcminute from 1800 to 2200. The mean North Node and the Lahiri offset used for Vedic signs are simpler formulas, good to about an arcminute.'],
  ['Why can the houses in this panel differ from the islands?', 'The 3D islands are arranged in Equal houses, 30° each from the Ascendant. In this panel you can also read the chart in Placidus, which divides the sky by time, or Whole Sign, which gives each sign one full house. Switching here never moves the islands.'],
  ['Placidus or Whole Sign?', 'Placidus is the most common modern system. Whole Sign is the oldest. Equal sits between them. None is wrong; many people read more than one.'],
  ['What if I don’t know the birth time?', 'The Ascendant, Midheaven and houses depend on it, and the Moon can move about 6° in a day. Everything else stays reliable.'],
  ['Why is the North Node “mean”?', 'This panel uses the mean lunar node, the smoothed average point. The “true” node wobbles up to about 1.5° either side of it.'],
  ['What does R mean?', 'Retrograde: from Earth the planet appears to move backwards. In a birth chart it is read as that planet’s energy turning inward.'],
  ['Why do Western and Vedic signs differ?', 'Western astrology ties the signs to the seasons; Vedic astrology ties them to the stars. The two have drifted about 24° apart, so a planet often sits one sign earlier in the Vedic chart.'],
  ['Where is my data kept?', 'Charts, the full birth name for numerology, intentions and sits stay in this browser. When you press Ask, only the boxes you tick are sent to Claude to answer that question.'],
  ['What does “Hide my details” do here?', 'It hides the birth date, time and place, and the readings that would give the birth date away (numerology, the Chinese year, the Maya day and the tarot card).'],
];
function renderAbout() {
  $id('rdPanel-about').innerHTML = `
    <h3>How the numbers are made</h3>
    <div class="rd-grid">
      <div class="rd-card"><b>Real positions</b><p class="muted" style="margin:4px 0 0">The planets come from Personality Islands’ own ephemeris, so the reading and the islands always agree.</p></div>
      <div class="rd-card"><b>Your house system</b><p class="muted" style="margin:4px 0 0">Equal, Placidus or Whole Sign for this panel, from the same Ascendant and Midheaven as the islands.</p></div>
      <div class="rd-card"><b>Private by default</b><p class="muted" style="margin:4px 0 0">Everything is worked out in your browser. Nothing leaves it unless you press Ask, and then only what you tick.</p></div>
    </div>
    <h3 style="margin-top:18px">Questions</h3>
    <div class="faq">${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    <p class="small">Tropical zodiac for the Western chart · Lahiri ayanamsa for Vedic · Written in the Stars, now part of Personality Islands.</p>`;
}

// ------------------------------------------------------------------ ways in
const BOOK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z"/><path d="M12 6.5V19"/></svg>';
function addEntryPoints() {
  const tour = $id('tourBtn');
  if (tour && !$id('readingOpen')) {
    const b = document.createElement('button');
    b.id = 'readingOpen'; b.className = 'syn-btn plain rd-open-btn rd-toggle'; b.type = 'button';
    b.setAttribute('aria-controls', 'reading'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = BOOK + '<span>Read this chart</span>'; b.addEventListener('click', toggle);
    tour.insertAdjacentElement('afterend', b);
  }
}

if (core) {
  addEntryPoints();
  // the chart can change under the panel (new chart, transits, progressions): keep the reading in step
  const nameEl = $id('chartName');
  if (nameEl) new MutationObserver(() => refresh()).observe(nameEl, { childList: true, characterData: true, subtree: true });
  addEventListener('hashchange', () => setTimeout(refresh, 50));
  addEventListener('pi:ready', refresh);
  // WebGL fallback: the bundle still shows its message; this adds a way into the 2D reading.
  const fatal = $id('fatal');
  const offerFallback = () => {
    if (!fatal || fatal.hidden || fatal.querySelector('.rd-fallback')) return;
    const p = document.createElement('div'); p.className = 'rd-fallback';
    p.innerHTML = '<button type="button">Read the chart in 2D instead</button>';
    p.querySelector('button').addEventListener('click', () => { panel.classList.add('rd-solo'); open('chart'); });
    (fatal.querySelector('p') || fatal).appendChild(p);
  };
  offerFallback();
  if (fatal) new MutationObserver(offerFallback).observe(fatal, { attributes: true, attributeFilter: ['hidden'] });
}
