// The page: draws whatever the match says and turns taps into moves.
import { CARDS as C, FLAVOUR, SCHOOLS, MOTIVES, POS, HEROES, SYM, FIT } from './cards.js';
import { card, fam, fams, canBlock, costs, canPay, power, sideOf, total, spellPower, deckProblems, forRival, heroPower, findType, ifSet, canSet, RUNES_MIN, limitOf, extras, PRIZES, RITUALS, HAND, DRAW, BOOST, PAIR } from './engine.js';
import { STARTERS, starter, mixed, upToDate } from './decks.js';
import { Match, VERSION } from './match.js';
import { pair, practice, findTable, newCode, cleanCode } from './pipes.js';
import { secret } from './rand.js';
import { LEVELS } from './rules.js';
import { Lesson, LESSONS, TIPS } from './lessons.js';
import { CAST, person, PLACES, heroIn, castOf, colour } from './cast.js';
import { SCENES, frame } from './story.js';
import { BUILD } from './build.js';
import { play, heardIn, setSound } from './sound.js';
import { recorder } from './record.js';
import { motion, before, after, shake, banner } from './motion.js';
import { aim } from './aim.js';
import { finale } from './finale.js';

const $ = (s, r = document) => r.querySelector(s), app = $('#app'), sheet = $('#sheet');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rich = (s) => esc(s).replace(/\*(.+?)\*/g, '<b>$1</b>');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('grudge.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { v === null ? localStorage.removeItem('grudge.' + k) : localStorage.setItem('grudge.' + k, JSON.stringify(v)); } catch { /* private window: it just won't be remembered */ } } };
const rec = recorder({ store, facts: () => ({ hard: st.kind === 'bot' ? st.hard : undefined, touch: matchMedia('(hover: none)').matches, wide: innerWidth >= 1000 }) });
const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
const an = (w) => `${/^[AEIOU]/.test(w) ? 'an' : 'a'} ${w}`;
const and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1));

const st = { view: 'home', name: store.get('name', ''), deckId: store.get('deck', 's1'), mine: store.get('decks', []).map((d) => ({ ...d, deck: upToDate(d.deck) })), match: null, bot: null, code: '', key: '', kind: '', u: {}, un: -1, note: '', status: '', peek: null, table: undefined, busy: '', edit: null, filter: 'All', level: 'fundamental', hard: store.get('hard', 'Easy'), up: '', seen: 0, over: false, call: null };
const decks = () => [...STARTERS, ...st.mine];
const deckNow = () => decks().find((d) => d.id === st.deckId) || STARTERS[0];

const canFill = () => !!document.documentElement.requestFullscreen && matchMedia('(hover: none)').matches && !matchMedia('(display-mode: standalone)').matches;

// ---------- pieces
// A painted symbol: a school, a motive, a kind of familiar, or one of the cost and token symbols.
const sy = (k, cls = '') => `<i class="sy ${cls}" style="background-position:${SYM[k.toLowerCase()]}" aria-hidden="true"></i>`;
// A card's painting, cut to a small square. Anything that isn't a card is a symbol.
const ic = (n, cls = '') => (POS[n] ? `<i class="ic ${cls}" style="background-position:${POS[n]}" aria-hidden="true"></i>` : sy(n, 'ic2 ' + cls));
const slug = (n) => n.toLowerCase().replace(/’/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const btn = (label, act, o = {}) => `<button class="b ${o.cls || ''}" data-a="${esc(act)}" data-k="${esc(o.k || act)}" ${o.off ? 'aria-disabled="true"' : ''} ${o.on !== undefined ? `aria-pressed="${!!o.on}"` : ''} ${o.card ? `data-card="${esc(o.card)}"` : ''}>${label}</button>`;
// What each school is good at, in one line.
const ABOUT = { Kindling: 'Boost your side and hit first', Oathbinding: 'Keep them here with favours', Alchemy: 'Draw cards and weaken theirs', Leeching: 'Drain their favours and reserve', Tethering: 'Move everybody, theirs too', Hoarding: 'Grow a huge reserve, then use it', Dreamwalking: 'Put theirs to sleep', Naming: 'Mix kinds and find your cards', Signwork: 'Set wards and dare them to try' };
const pips = (n, cls = '') => `<span class="pip ${cls}">${n}</span>`;
// The frame goes by type and the light behind the drawing by school, the same as the printed cards.
const FRAME = { hex: '#2C8A57', ward: '#BC3A84', charm: '#2A6FBE', rune: '#6B4699', familiar: '#BF6D2A' }, BOX = { hex: '#EAF5EC', ward: '#FAE9F2', charm: '#E8F1FB', rune: '#F0EAF8', familiar: '#FBEBD6' };
const tone = (n) => (C[n].t === 'hero' ? colour(C[n].school)[0] : FRAME[C[n].t]);
const skin = (n) => { const c = C[n], s = SCHOOLS[c.school] || ['#4B5468', '#B9C4D8']; return `--f:${tone(n)};--x:${BOX[c.t] || '#F4EFE2'};--s:${s[0]};--l:${s[1]}`; };
const orb = (s) => sy(s || 'generic', 'orb');
const kindWord = (t) => t[0].toUpperCase() + t.slice(1);
const typeLine = (c) => (c.t === 'familiar' ? `${c.kind} familiar` : c.t === 'rune' ? 'Summoning rune' : kindWord(c.t)) + (c.t === 'rune' ? '' : `, ${c.school || 'generic'}`);
const plain = (c) => (c.t === 'hex' || c.t === 'ward' ? `Adds ${c.power} Power to your side of the clash.` : c.t === 'charm' ? `Its familiar has +${c.power} Power.` : c.t === 'familiar' ? 'No abilities. It just fights.' : '');      // a card with no words of its own still says what it's for
const textOf = (n) => rich(C[n].text || plain(C[n]));
// Costs, the same as the printed cards. A pale fan of cards is paid from your hand, a dark pile from your reserve, and a free card says 0.
const pay = (k, w) => `<b class="pay p-${w}"><span>${k}</span></b>`, coin = (k) => `<b class="sy cn1" style="background-position:${SYM.number}">${k}</b>`;
// k is always [cards from your hand, cards from your reserve]. A card can cost both.
const costSay = ([h, r]) => (h && r ? `${plural(h, 'card')} from your hand and ${r} from your reserve` : h ? `${plural(h, 'card')} from your hand` : r ? `${plural(r, 'card')} from your reserve` : 'nothing');
const price = (n, k = C[n].cost) => `<span class="see" role="img" aria-label="${k[0] + k[1] ? `Costs ${costSay(k)}` : 'Free'}">${(k[0] ? pay(k[0], 'hand') : '') + (k[1] ? pay(k[1], 'reserve') : '') || coin(0)}</span>`;
// The box behind the cost on the big card, wide enough for one symbol or two. In the printed card's points (180 across).
const costBox = (n) => { const c = C[n], w = BOXW(c.cost), x = 168.4 - w, d = `M${x + 1.6} 31.600H168.400V43.600H${x + 5}Z`, m = (i) => Math.round((parseInt(FRAME[c.t].slice(1 + 2 * i, 3 + 2 * i), 16) * 0.8 + [10, 6, 8][i] * 0.2) * 0.64);
  return `<svg class="cb" viewBox="0 0 180 46" aria-hidden="true"><path d="${d}" fill="rgb(${[0, 1, 2].map(m)})" stroke="#070506" stroke-width="2.6" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#D9BC7E" stroke-width=".9" stroke-linejoin="round"/></svg>`; };
const BOXW = ([h, r]) => (h || r ? 10 + 20 * (!!h + !!r) : 24);
const most = (k) => (k === 1 ? '1 copy' : `${k} copies`);
const mug = (hero, cls = '') => `<span class="mug ${cls}" style="--s:${colour(C[hero].school)[0]};--l:${colour(C[hero].school)[1]}">${person(castOf(hero), 'calm', true)}</span>`;
const powText = (c) => (c.t === 'charm' ? (c.power < 0 ? '−' : '+') + Math.abs(c.power) : c.power);

function face(n) {                               // the whole card, big
  const c = C[n];
  const school = c.school, titled = c.t === 'hero', kind = [c.t === 'familiar' ? c.kind : c.t === 'rune' ? 'Summoning rune' : kindWord(c.t), ...(c.t === 'hero' ? [school || 'Generic'] : []), ...(c.t === 'familiar' ? [...(/\*With backup/.test(c.text) ? ['Backup'] : []), ...(/\*Guard/.test(c.text) ? ['Guard'] : [])] : [])].join(' / ');
  const frame = `${c.t}-${(school || 'generic').toLowerCase()}`, L = (c.text || '').length, size = L > 150 ? 's' : L > 92 ? 'm' : '';
  return `<div class="face is-${c.t} ${size}"><div class="fi" style="background-image:url(look/frame/${frame}.webp),url(look/art/${slug(n)}.webp)"><h3 style="${FIT[n] ? `--fit:${FIT[n]}` : ''}"><span>${esc(n)}</span></h3>${titled ? '' : `${costBox(n)}<div class="cc" style="--bw:${BOXW(c.cost)}">${price(n)}</div>`}
    <div class="bx"><p class="ty">[${kind}]</p><p class="tx">${textOf(n)}</p></div>
    ${FLAVOUR[n] ? `<p class="fv">${esc(FLAVOUR[n])}</p>` : ''}${c.power !== undefined ? `<p class="pw"><b>${powText(c)}</b></p>` : ''}${titled ? '' : `<p class="lim">${most(c.limit)} max</p>`}</div></div>`;
}
const row = (n, act, o = {}) => btn(`${ic(n)}<span><b>${esc(n)}</b><small>${o.sub ?? textOf(n)}</small></span>${o.end ?? ''}`, act, { ...o, cls: 'row ' + (o.cls || ''), card: n });

// ---------- names in the log
function tell(l) {
  const m = st.match, you = l.p === m.seat, nm = l.p === null ? '' : m.g.S.p[l.p].name, other = m.g.S.p[1 - (l.p ?? 0)].name;
  const w = { '{P}': you ? 'You' : nm, '{P’s}': you ? 'Your' : nm + '’s', '{their}': you ? 'your' : 'their', '{theirs}': you ? other + '’s' : 'your', '{go}': you ? 'go' : 'goes', '{they}': you ? 'you' : 'they', '{have}': you ? 'have' : 'has', '{get}': you ? 'get' : 'gets' };
  return l.t.replace(/\{.+?\}/g, (k) => w[k] ?? k).replace(/(: )Your/, '$1your').replace(/(: )You\b/, '$1you');
}

// ---------- the table
const phase = () => {
  const m = st.match, g = m.g, d = g?.d; if (!d) return 'none';
  if (st.setup || d.who !== m.seat || m.talking || m.asking || m.asked || alarm() || d.type === 'top') return 'wait'; if (d.k !== 'ritual' && d.k !== 'act') return d.k; return st.u.mode || d.k;
};
// When the rival attacks, everything stops until you've seen it.
const attacks = (S) => S.log.filter((l) => / attacked for /.test(l.t)).length;
const alarm = () => { const m = st.match, S = m.g.S, d = m.g.d; return st.kind !== 'lesson' && !!S.clash && S.clash.by !== m.seat && d?.who === m.seat && st.warned !== attacks(S); };
function alarmBox() {
  if (!alarm()) return ''; const m = st.match, S = m.g.S, c = S.clash, rv = esc(S.p[1 - m.seat].name);
  return `<div class="alarm" role="alertdialog" aria-label="You’re being attacked"><b>${rv} is attacking you</b><p>${esc(and(c.atk.map((i) => fam(S, i).n)))}, ${total(S, 1 - m.seat)} Power. The prize is ${c.sin}.</p><p>If you lose this clash, you lose a life and ${rv} gets the prize.</p>${btn(m.g.d.k === 'block' ? 'Choose who blocks' : 'Defend', 'heed', { cls: 'main big' })}</div>`;
}
// Paying. need: what the card costs. owe: what's still to pay. The cards you've tapped sit in u.pay, and the ones for a boost in u.up.
const buying = () => { const S = st.match.g.S, p = st.match.seat, u = st.u, id = u.mode === 'use' ? u.f : ['flip', 'wear'].includes(u.mode) ? S.p[p].wards[u.h] : ['cast', 'charm'].includes(u.mode) ? u.c : undefined; return id === undefined || (['charm', 'wear'].includes(u.mode) && u.f === undefined) ? '' : S.name[id]; };
const need = () => (buying() ? costs(st.match.g.S, st.match.seat, buying()) : [0, 0]);
const owe = () => { const q = st.match.g.S.p[st.match.seat], [h, r] = need(), k = (st.u.pay || []).filter((i) => q.hand.includes(i)).length; return [h - k, r - (st.u.pay.length - k)]; };
const paid = () => owe().every((n) => !n);
// Two runes of a kind: you may pay 2 more reserve cards to boost what you're summoning.
const canBoost = () => { const m = st.match, q = m.g.S.p[m.seat], u = st.u; return u.mode === 'use' && u.f !== undefined && q.circ.filter((c) => c.k === q.circ[u.i].k).length > 1 && q.gr.length - need()[1] >= PAIR; };
const half = () => st.u.up?.length % PAIR > 0;      // started paying for a boost, and not finished
const okGo = () => paid() && !half();
const myWards = () => st.match.g.S.p[st.match.seat].wards;

function lit(f) {                                // can this familiar be tapped for something right now?
  const S = st.match.g.S, p = st.match.seat, d = st.match.g.d, u = st.u;
  switch (phase()) {
    case 'pick': return d.type === 'fam' && d.from.includes(f.id);
    case 'block': return d.from.includes(f.id);
    case 'clash': return f.own === p && f.up;
    case 'charm': return u.c !== undefined && f.charm === null && (f.own === p) !== forRival(S.name[u.c]);
    case 'wear': return wearers(S.name[S.p[p].wards[u.h]]).includes(f);
    case 'ritual': return f.own === p && f.up;
    default: return false;
  }
}
const chosen = (f) => { const u = st.u, h = phase(); return h === 'pick' ? u.v?.includes(f.id) : ['charm', 'wear'].includes(h) ? u.f === f.id : ['clash', 'block'].includes(h) ? u.fs?.includes(f.id) : false; };

// What the numbers on a familiar mean, when you point at them.
const powSay = (f, n) => { const S = st.match.g.S, cl = S.clash, side = cl && sideOf(S, f.own).includes(f) ? sideOf(S, f.own) : [f], p = power(S, f, side, !!cl && cl.by !== f.own); return `${n} Power. This is how strong it is in a clash.${p.why.length ? ` Its card says ${p.base}${p.why.map(([v, w]) => `, ${v > 0 ? '+' : '−'}${Math.abs(v)} ${w}`).join('')}.` : ''}`; };
const favSay = (f) => (f.bind.length ? `${plural(f.bind.length, 'favour')}, face down under it. One comes off at the end of each round and goes to ${f.own === st.match.seat ? 'your' : 'your rival’s'} reserve, so it stays for ${plural(f.bind.length, 'more round')}.` : 'It has no favours, so it leaves at the end of this round.');
function unit(f) {
  const S = st.match.g.S, cl = S.clash, inn = cl && [...cl.atk, ...cl.def].includes(f.id), side = inn ? sideOf(S, f.own) : phase() === 'clash' && st.u.fs?.includes(f.id) ? st.u.fs.map((i) => fam(S, i)) : phase() === 'block' && st.u.fs?.includes(f.id) ? st.u.fs.map((i) => fam(S, i)) : [f];
  const n = power(S, f, side, inn ? cl.by !== f.own : phase() === 'block' ? true : side.length > 1 || (phase() === 'clash' && side[0] === f && st.u.fs?.includes(f.id)) ? false : null).n, l = lit(f), on = chosen(f);
  return `<button class="unit tc ${f.up ? '' : 'rest'} ${inn ? 'in' : ''} ${l ? 'lit' : ''} ${on ? 'on' : ''} ${cl && !inn ? 'out' : ''}" style="${skin(f.n)}" data-a="fam:${f.id}" data-k="fam${f.id}" data-m="u:${f.id}" data-up="${+f.up}" data-tok="${f.tok}" data-b="${f.bind.length}" data-card="${esc(f.n)}" data-fam="${f.id}" ${l ? `aria-pressed="${!!on}"` : ''} aria-label="${esc(f.n)}, Power ${n}, ${f.up ? 'standing' : 'resting'}, ${plural(f.bind.length, 'favour')}${f.tok ? (f.tok > 0 ? ', boosted' : ', weakened') : ''}${f.charm !== null ? ', wearing ' + f.charmName : ''}">
    <b>${orb(C[f.n].school)}<span>${esc(f.n)}</span></b><span class="art">${ic(f.n)}${price(f.n)}${f.up ? f.bind.length ? '' : '<em class="band">Leaves this round</em>' : `<em class="band">Resting${canBlock(f) ? ', can block' : ''}</em>`}</span><span class="tag">${C[f.n].kind}<strong class="pow" data-say="${esc(powSay(f, n))}">${n}</strong></span>${f.bind.length ? `<span class="bk" data-say="${esc(favSay(f))}">${f.bind.length}</span>` : ''}
    <span class="tags">${f.tok ? `<em class="${f.tok > 0 ? 'spark' : 'damp'}">${sy(f.tok > 0 ? 'boosted' : 'weakened')}<span>${f.tok > 0 ? 'Boosted' : 'Weakened'}</span></em>` : ''}${f.charm !== null ? `<em class="charm">${esc(f.charmName)}</em>` : ''}</span></button>`;
}
// Zones have no fixed spots and no limit: cards sit side by side, then close up as the zone fills.
const zone = (cls, tab, l, empty) => `<div class="zone ${cls} ${l.length > 3 ? 'tight' : ''}" style="--n:${l.length}"><b class="tab">${tab}</b><div class="in">${l.join('') || `<p class="dim">${empty}</p>`}</div></div>`;
const crowd = (p) => (fams(st.match.g.S, p).length > 4 ? 'crowd' : '');      // on a phone, five or more familiars stand in two rows
// Hexes, wards and charms, set face down. You can see your own, and any your rival's cards have shown you.
function wardRow(p) {
  const m = st.match, S = m.g.S, q = S.p[p], mine = p === m.seat, h = phase(), d = m.g.d, l = q.wards.flatMap((w, i) => (w === null ? [] : [i])); if (mine && setting()) l.push(-1);
  return zone('wards', 'Set cards', l.map((i) => {
    if (i < 0) return '<button class="slot none lit" data-a="ward:-1" data-k="w-1" aria-label="Set the card face down in your Set cards zone"><span>Set face down</span></button>';
    const seen = mine || q.wseen[i], n = seen ? S.name[q.wards[i]] : '', can = h === 'pick' && d.type === (mine ? 'myward' : 'theirward') && d.from.includes(i) && (!d.ok || d.ok(i)), flip = mine && ['act', 'cast', 'flip', 'wear'].includes(h) && canUse(i), tap = can || flip;
    return `<${tap ? 'button' : 'div'} class="slot ${tap ? 'lit' : ''} ${mine && ['flip', 'wear'].includes(h) && st.u.h === i ? 'on' : ''}" ${seen ? `style="--t:${FRAME[C[n].t]}"` : ''} data-m="w:${p}:${i}" ${tap ? `data-a="${can ? 'ward' : 'flip'}:${i}" data-k="${mine ? '' : 'r'}w${i}"` : 'tabindex="0"'} ${seen ? `data-card="${esc(n)}"` : 'data-say="A card your rival set face down. It could be a hex, a ward or a charm."'} aria-label="${seen ? esc(n) + ', ' : ''}a set card, face down"><i>${seen ? ic(n) : ''}</i><span>${flip ? '<b>Use</b>' : can ? '<b>This one</b>' : ''}${seen ? `${esc(n)}${flip || can ? '' : `<small>${kindWord(C[n].t)}</small>`}` : 'Set card'}</span></${tap ? 'button' : 'div'}>`;
  }), mine ? 'Set hexes, wards and charms here, face down.' : 'No set cards');
}
// Runes, in the order they were played. Two of a kind lie together. Whatever kinds the cards have, this shows them.
function circleRow(p) {
  const m = st.match, q = m.g.S.p[p], mine = p === m.seat, h = phase(), d = m.g.d;
  return zone('runes', 'Runes', [...new Set(q.circ.map((c) => c.k))].map((k) => {
    const l = q.circ.filter((c) => c.k === k), up = l.filter((c) => c.up).length, can = mine && up && (h === 'ritual' || (h === 'use' && st.u.i === undefined)), want = h === 'pick' && d.type === (mine ? 'mycircle' : 'theircircle') ? d.from.find((i) => q.circ[i].k === k) : undefined;
    const txt = up === l.length ? (l.length > 1 ? `${l.length} ready` : 'Ready') : up ? `${up} of ${l.length} ready` : 'Used', tap = can || want !== undefined;
    return `<${tap ? 'button' : 'div'} data-m="o:${p}:${k}" data-n="${l.length}" data-up="${up}" class="circle ${up ? '' : 'used'} ${tap ? 'lit' : ''} ${l.length > 1 ? 'pair' : ''}" style="--r:${l.length}" ${tap ? `data-a="${can ? `circle:${k}` : `pick:${want}`}" data-k="${mine ? '' : 'r'}c${k}"` : 'tabindex="0"'} data-card="${k} Rune" aria-label="${plural(l.length, k + ' Rune')}, ${txt}${l.length > 1 ? `. You can pay ${PAIR} reserve cards to boost a ${k} as you summon it` : ''}"><span class="rs">${l.map((c) => `<i class="${c.up ? '' : 'down'}">${ic(k + ' Rune')}</i>`).join('')}</span><span class="rt"><b>${k}${l.length > 1 ? '<em>Can boost</em>' : ''}</b><small>${txt}</small></span></${tap ? 'button' : 'div'}>`;
  }).concat(mine && h === 'chalk' && st.u.c !== undefined ? '<button class="slot none lit" data-a="go" data-k="c-1" aria-label="Play the rune in your rune zone"><span>Play rune</span></button>' : []), mine ? 'Runes go here. Each one summons a familiar every round.' : 'No runes yet');
}
const heroChip = (q) => { const c = C[q.hero], once = c.text.startsWith('*Once a round'); return `<button class="hero1 ${once && q.hu ? 'spent' : ''}" data-a="hero:${esc(q.hero)}" data-k="hero${esc(q.hero)}" data-card="${esc(q.hero)}" aria-label="${esc(q.hero)}, ${c.school || 'no school'}. ${esc(c.text.replace(/\*/g, ''))}">${mug(q.hero)}<span><b>${esc(q.hero)}</b><small>${once && q.hu ? 'Used this round' : c.school || 'No school'}</small></span></button>`; };
const twins = () => { const [a, b] = st.match.g.S.p; return a.hero === b.hero; };      // both players picked the same hero
const heart = (p) => { const S = st.match.g.S, q = S.p[p], mine = p === st.match.seat; return `<div class="prizes" data-say="${mine ? 'Your' : esc(q.name) + '’s'} lives: ${q.prize.length} left. ${mine ? 'You lose' : 'They lose'} one each time ${mine ? 'you lose' : 'they lose'} a clash." tabindex="0" data-m="z:${p}:prize" data-n="${q.prize.length}" role="img" aria-label="${plural(q.prize.length, 'life', 'lives')} left">${Array.from({ length: PRIZES }, (_, i) => `<i class="${i < q.prize.length ? 'has' : ''}"></i>`).join('')}</div><p class="pl">${plural(q.prize.length, 'life', 'lives')} left</p>`; };
// One column for the state of play. From the middle out to each player: who goes first, actions, lives.
function who(p) {
  const S = st.match.g.S, q = S.p[p], mine = p === st.match.seat, name = mine ? 'You' : esc(q.name) + (twins() ? ' (rival)' : '');
  const l = [`<h2>${name}</h2>`, `<div class="lives">${heart(p)}</div>`,
    ritTokens(p), `<span class="first ${S.first === p ? '' : 'off'}" ${S.first === p ? `data-say="${mine ? 'You go' : esc(q.name) + ' goes'} first this round. It changes every round." tabindex="0"` : 'aria-hidden="true"'}>First</span>`];
  return `<div class="who ${mine ? 'me' : 'rv'}">${(mine ? l.reverse() : l).join('')}</div>`;
}
const minis = (S, l) => `<span class="minis" aria-hidden="true">${l.slice(-16).map((i) => ic(S.name[i])).join('')}</span>`;
// The row nearest each player: spell deck and reserve.
function base(p) {
  const S = st.match.g.S, q = S.p[p], mine = p === st.match.seat;
  const res = `<button class="pile rsv ${q.gr.length ? '' : 'none'} " data-m="z:${p}:gr" data-n="${q.gr.length}" data-a="pile:${p}:gr" data-k="${mine ? 'plgr' : 'rgr'}" ${q.gr.length ? '' : 'aria-disabled="true"'}><span class="lb"><b>${pay(q.gr.length, 'reserve')}Reserve</b><small>${!q.gr.length ? 'Empty' : mine ? 'Pays for cards' : 'Face up'}</small></span>${minis(S, q.gr)}</button>`;
  if (!mine) return `<div class="base rv"><b class="nm phone">${esc(q.name)}${twins() ? ' (rival)' : ''}</b><span class="rn phone">Round ${S.day}</span><div class="fan" data-say="${esc(q.name)} has ${plural(q.hand.length, 'card')} in hand. You can’t see them." tabindex="0" data-m="z:${p}:hand" data-n="${q.hand.length}" role="img" aria-label="${plural(q.hand.length, 'card')} in hand">${Array.from({ length: Math.min(12, q.hand.length) }, () => '<i></i>').join('')}<b>${q.hand.length}</b></div>${res}<button class="pile dis phone" data-a="pile:${p}:disc" data-k="rdi2" data-m="z:${p}:disc" data-n="${q.disc.length}"><b>Discard</b></button><div class="pile deck" data-say="${esc(q.name)}’s spell deck, face down." data-m="z:${p}:deck" data-n="${q.deck.length}"><b>Spell deck</b><small>${plural(q.deck.length, 'card')}</small></div></div>`;
  return `<div class="base me"><div class="pile deck" data-k="pldeck" data-say="Your spell deck, face down. You draw ${DRAW} cards from it at the start of each round." data-m="z:${p}:deck" data-n="${q.deck.length}"><b><span class="wide">Spell deck</span><span class="phone">Deck</span></b><small>${plural(q.deck.length, 'card')}</small></div>${res}</div>`;
}
// Beside each half of the arena: the familiar deck, then the discard pile.
function kept(p) {
  const q = st.match.g.S.p[p], mine = p === st.match.seat;
  return `<div class="kept ${mine ? 'me' : 'rv'}">${mine ? pile(p, 'fdeck', '<span class="wide">Familiar deck</span><span class="phone">Familiars</span>', q.fdeck.length, plural(q.fdeck.length, 'card')) : `<div class="pile fam" data-say="Familiars left in ${esc(q.name)}’s familiar deck." data-m="z:${p}:fdeck" data-n="${q.fdeck.length}"><b>Familiar deck</b><small>${plural(q.fdeck.length, 'card')}</small></div>`}${mine ? pile(p, 'disc', 'Discard', q.disc.length, plural(q.disc.length, 'card')) : pile(p, 'disc', 'Discard', q.disc.length, plural(q.disc.length, 'card')).replace('data-k="pldisc"', 'data-k="rdi"')}</div>`;
}
const goal = () => '<p class="goal">Run your rival out of lives to win</p>';
function sins() {
  const S = st.match.g.S, h = phase();
  const piles = `<div class="mdk"><span data-say="The motive deck. Each of you brought one of every motive. When a round ends, new ones come out until all five are here again." tabindex="0"><b>${S.mdeck.length}</b> in the deck</span><span data-say="${S.mdisc.length ? `Used: ${esc(usedSins(S))}. ` : ''}These get shuffled back in when the motive deck runs out." tabindex="0"><b>${S.mdisc.length}</b> used</span></div>`;
  return `<div class="sins">${Object.keys(MOTIVES).map((s) => {
    const x = S.sins[s], can = x.up && (h === 'clash' || (h === 'ritual' && fams(S, st.match.seat).some((f) => f.up))), hot = S.clash?.sin === s;
    return `<button class="sin ${x.up ? '' : 'down'} ${x.n > 1 ? 'dub' : ''} ${can ? 'lit' : ''} ${(h === 'clash' && st.u.sin === s) || hot ? 'on' : ''}" data-m="s:${s}" data-n="${x.n}" data-a="sin:${s}" data-k="s${s}" ${can ? '' : 'aria-disabled="true"'} aria-pressed="${st.u.sin === s || hot}" aria-label="${s}, ${x.up ? x.n > 1 ? `boosted, so you also draw ${BOOST}` : 'one card' : 'used this round'}. ${esc(MOTIVES[s])}"><span>${ic(s)}<b>${s}</b></span><small>${hot ? 'Fighting for this' : x.up ? esc(shortSin[s]) : 'Used this round'}</small>${x.n > 1 ? `<em class="dbl"><var class="wide">Boosted: </var>+${BOOST} card</em>` : ''}</button>`;
  }).join('')}</div>${S.clash ? '' : piles}`;
}
const usedSins = (S) => Object.keys(MOTIVES).map((k) => [k, S.mdisc.filter((x) => x === k).length]).filter((x) => x[1]).map(([k, n]) => (n > 1 ? `${k} twice` : k)).join(', ');
const shortSin = { Revenge: 'Boost yours or weaken theirs', Love: 'Draw 3 cards', Money: 'Draw 2, then take 2 from your reserve', Jealousy: 'Put a favour on yours, or remove one of theirs', Fear: 'Stand yours up, or rest theirs' };

const canCast = (id) => { const S = st.match.g.S, p = st.match.seat, q = S.p[p]; return card(S, id).t === 'hex' && !S.clash?.shut[p] && canPay(S, p, S.name[id], id); };
const wearers = (n) => { const S = st.match.g.S, p = st.match.seat; return sideOf(S, forRival(n) ? 1 - p : p).filter((f) => f.charm === null); };
// Can the card you set in spot h be used in this clash right now?
const canUse = (h) => {
  const S = st.match.g.S, p = st.match.seat, q = S.p[p], n = S.name[q.wards[h]], t = C[n].t; if (!S.clash) return false;
  return canPay(S, p, n) && (t === 'charm' ? wearers(n).length > 0 : t === 'ward' ? S.clash.by !== p : !S.clash.shut[p]);
};
// A card picked from your hand that could go face down next
const setting = () => { const h = phase(), u = st.u; return u.c !== undefined && (h === 'ward' || (h === 'charm' && u.f === undefined)); };
const fits = (n) => { const S = st.match.g.S, p = st.match.seat; return S.f.some((f) => f.charm === null && (f.own === p) !== forRival(n)); };      // is there anybody this charm could go on?
// Does tapping this card in your hand pay for something, or put it under a familiar?
const handPays = (id) => { const u = st.u; return !!buying() && id !== u.c && (u.pay.includes(id) || owe()[0] > 0 || u.mode === 'use'); };
function hand() {
  const m = st.match, S = m.g.S, q = S.p[m.seat], h = phase(), u = st.u;
  const order = S.clash ? { hex: 0, ward: 1, charm: 2, rune: 3 } : { rune: 0, charm: 1, ward: 2, hex: 3 }, l = q.hand.slice().sort((a, b) => order[card(S, a).t] - order[card(S, b).t] || S.name[a].localeCompare(S.name[b]));
  return l.map((id) => {
    const n = S.name[id], c = C[n], paying = handPays(id);
    const can = paying || (['act', 'cast', 'flip', 'wear'].includes(h) && canCast(id)) || h === 'ritual' || (['chalk', 'ward', 'charm'].includes(h) && (u.c === undefined ? (h === 'ward' ? canSet(n) : c.t === { chalk: 'rune', charm: 'charm' }[h]) : c.t === C[S.name[u.c]].t)) || (h === 'pick' && ((m.g.d.type === 'ward' && canSet(n)) || m.g.d.type === 'hand'));
    const tag = u.pay?.includes(id) ? 'Paying' : u.bind?.includes(id) ? 'Favour' : u.c === id ? 'This one' : u.v?.includes(id) ? 'This one' : '';
    const k = c.t === 'rune' ? null : costs(S, m.seat, n);
    const pw = S.clash && c.t === 'hex' ? spellPower(S, m.seat, n) : powText(c);
    return cardBtn(n, { cls: `${can ? 'lit' : ''} ${tag ? 'on' : ''}`, at: `data-m="c:${id}" data-a="hand:${id}" data-k="hd${id}"`, k, tag, pw });
  }).join('');
}

// Nothing on a card is ever cut off: the words get smaller and the picture shorter until they fit, and if they still can't, the words go and the card says how to read it.
const FITS = new Map();
function fit(root) {
  const names = [...root.querySelectorAll('.card>b,.tc>b')].filter((b) => b.offsetWidth), long = names.filter((b) => { const s = b.lastElementChild; return b.scrollWidth > b.clientWidth + 1 || s.scrollWidth > s.clientWidth + 1 || s.offsetHeight > b.clientHeight + 2; }); long.forEach((b) => b.classList.add('nn')); long.filter((b) => b.scrollWidth > b.clientWidth + 1 || b.lastElementChild.scrollWidth > b.lastElementChild.clientWidth + 1).forEach((b) => b.classList.add('n2'));      // long names get a narrower letter
  const l = [...root.querySelectorAll('.card .tx')].filter((e) => e.offsetWidth).map((e) => ({ e, c: e.parentNode, key: `${e.parentNode.dataset.card}|${e.parentNode.offsetWidth}|${e.parentNode.offsetHeight}` }));
  for (const { e, c, key } of l) { if (FITS.has(key)) { if (FITS.get(key)) c.classList.add('f' + FITS.get(key)); continue; } let i = 0; while (i < 5 && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) { if (i) c.classList.remove('f' + i); i++; c.classList.add('f' + i); } if (document.fonts?.status !== 'loading') FITS.set(key, i); }
}
// A card at table size: the same in your hand, your familiar deck and your reserve.
function cardBtn(n, o) {
  const c = C[n]; return `<button class="card ${o.cls || ''}" style="${skin(n)}" ${o.at} data-card="${esc(n)}" aria-label="${esc(n)}, ${typeLine(c)}${!o.k ? '' : o.k[0] + o.k[1] ? `, costs ${costSay(o.k)}` : ', free'}. ${esc((c.text || '').replace(/\*/g, ''))} ${o.why || ''}">
      <b>${orb(c.school)}<span>${esc(n)}</span></b><span class="art">${ic(n)}${price(n, o.k ?? [0, 0])}</span><span class="tx">${c.t === 'rune' ? `Summon one ${c.kind} a round.` : textOf(n)}</span><span class="tag">${o.tag || (c.t === 'rune' ? 'Rune' : c.t === 'familiar' ? c.kind : kindWord(c.t))}${c.power === undefined ? '' : `<strong>${o.pw ?? powText(c)}</strong>`}</span>${o.why ? `<em class="why">${o.why}</em>` : ''}${o.many > 1 ? `<em class="many">×${o.many}</em>` : ''}</button>`;
}
// A pile opened up on the table, so you choose from real cards: your familiar deck when you summon, your reserve when you pay with it.
function shelf() {
  const m = st.match, S = m.g.S, p = m.seat, q = S.p[p], u = st.u, h = phase(), box = (t, s, l, b = '', stay) => `<div class="shelf" role="group" aria-label="${t}"><div class="sh"><h3>${t}</h3><p>${s}</p>${st.kind === 'lesson' ? '' : `<span>${b}${stay ? '' : btn('Back', 'back', { k: 'shback' })}</span>`}</div><div class="sg" data-scroll="shelf">${l}</div></div>`;
  if (h === 'use' && u.i !== undefined && u.f === undefined) {
    const k = q.circ[u.i].k, has = (x) => q.circ.some((c) => c.k === x), l = q.fdeck.filter((i, x, a) => a.findIndex((j) => S.name[j] === S.name[i]) === x).map((i) => { const n = S.name[i], c = C[n], pay = costs(S, p, n); return { i, n, pay, many: q.fdeck.filter((j) => S.name[j] === n).length, why: c.kind !== k ? (has(c.kind) ? `Tap your ${c.kind} Rune instead` : `Needs a ${c.kind} Rune`) : pay[0] > q.hand.length ? `Needs ${plural(pay[0], 'card')} from your hand. You have ${q.hand.length}` : pay[1] > q.gr.length ? `Needs ${plural(pay[1], 'card')} from your reserve. You have ${q.gr.length}` : '' }; });
    const rank = (x) => (!x.why ? 0 : C[x.n].kind === k ? 1 : 2); l.sort((a, b) => rank(a) - rank(b) || a.n.localeCompare(b.n));
    return box('Choose from your familiar deck', l.some((x) => C[x.n].kind === k) ? `Your ${k} Rune summons one ${k} each round.` : `Every ${k} you have is already on the table.`, l.map((x) => cardBtn(x.n, { cls: x.why ? '' : 'lit', at: `data-a="summon:${x.i}" data-k="summon:${x.i}" ${x.why ? 'aria-disabled="true"' : ''}`, k: x.pay, why: x.why, many: x.many })).join(''));
  }
  const n = buying(), [, r] = need();
  if (n && owe()[0] <= 0 && (r || canBoost())) {      // one cost at a time: your hand first, then the reserve opens
    return box(r ? 'Pay from your reserve' : 'Boost it from your reserve?', shelfSay(n), q.gr.map((i) => { const tag = u.pay.includes(i) ? 'Paying' : u.up.includes(i) ? 'Boost' : ''; return cardBtn(S.name[i], { cls: `${owe()[1] || canBoost() || tag ? 'lit' : ''} ${tag ? 'on' : ''}`, at: `data-a="pay:${i}" data-k="pay:${i}" aria-pressed="${!!tag}"`, k: C[S.name[i]].t === 'rune' ? null : C[S.name[i]].cost, tag }); }).join(''), btn({ cast: 'Cast it', flip: 'Use it', wear: 'Use it', charm: 'Play it', use: 'Summon it' }[h], 'go', { k: 'shgo', cls: 'main', off: !okGo() })).replace('class="shelf"', 'class="shelf paying"');
  }
  if (h === 'pick') return pickShelf(m.g.d, box);

  return '';
}

// What to pay next. The hand part always comes first.
function oweSay(here) {
  const [h, r] = owe(), more = st.u.pay.length && need()[1] > r ? ' more' : '';
  return h > 0 ? `Tap ${plural(h, 'card')} in your hand.${r ? ` Then pay ${r} from your reserve.` : ''}` : r ? `Tap ${here ? `${r}${more} of these cards` : `${plural(r, `${more.trim()} card`.trim())} in your reserve`}.` : 'Paid.';
}
const boostSay = () => { const u = st.u; return u.up.length === PAIR ? `It arrives boosted, with 2 more Power.` : u.up.length ? `Tap ${PAIR - u.up.length} more to boost it.` : `You can also tap ${PAIR} ${need()[1] ? 'more ' : ''}reserve cards to boost it, for 2 more Power.`; };
const shelfSay = (n) => `${esc(n)} costs ${costSay(need())}. ${oweSay(true)}${canBoost() ? ' ' + boostSay() : ''}${st.u.mode === 'use' && okGo() ? ` ${st.u.bind.length ? `It has ${plural(st.u.bind.length, 'favour')}.` : 'Tap cards in your hand to put favours under it.'}` : ''}`;
const heroBonus = (p) => { const S = st.match.g.S; return heroPower(S, p, sideOf(S, p), sideOf(S, 1 - p)); };
// The clash, laid out between the two arenas: what each side has, and what it's played.
function strip() {
  const m = st.match, S = m.g.S, cl = S.clash, d = m.g.d, rv = esc(S.p[1 - m.seat].name);
  const side = (p) => `<div class="side ${p === m.seat ? 'me' : 'rv'}"><strong data-m="tot:${p}" data-n="${total(S, p)}" data-loud aria-label="${p === m.seat ? 'You' : rv}, ${total(S, p)} Power">${total(S, p)}</strong><div class="played">${cl.cards[p].map((c, i) => `<span class="mc" style="${skin(c.name)}" data-m="x:${p}:${i}" data-card="${esc(c.name)}" tabindex="0" role="img" aria-label="${esc(c.name)}, ${c.n} Power">${ic(c.name)}<b>${c.n < 0 ? '−' : '+'}${Math.abs(c.n)}</b></span>`).join('')}${heroBonus(p) ? `<span class="mc hm" style="${skin(S.p[p].hero)}" data-card="${esc(S.p[p].hero)}" tabindex="0" role="img" aria-label="${esc(S.p[p].hero)}, ${heroBonus(p)} Power">${mug(S.p[p].hero)}<b>+${heroBonus(p)}</b></span>` : ''}</div></div>`;
  const free = ['cast', 'flip'].includes(phase()) && need().every((n) => !n); return `<div class="strip ${free ? 'lit' : ''}" data-m="strip" ${free ? 'data-a="go" data-k="strip"' : ''}>${side(m.seat)}<div class="for"><span>${ic(cl.sin)}<b>${cl.sin}</b></span><small>${cl.by === m.seat ? 'You’re attacking' : 'You’re defending'}</small><small class="turn">${cl.step === 'declare' ? 'Starting' : cl.step === 'block' ? 'Choosing blockers' : cl.passes ? (d?.who === m.seat ? `${rv} passed` : 'You passed') : d?.who === m.seat ? 'Your go' : `${rv}’s go`}</small></div>${side(1 - m.seat)}</div>`;
}
const CARD_NAMES = new RegExp('(' + Object.keys(C).sort((a, b) => b.length - a.length).map((n) => esc(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])', 'gu');
const named = (t) => esc(t).replace(CARD_NAMES, (n) => `<span class="cn" data-card="${n}">${n}</span>`);

// ---------- the panel: what you can do, in words
const h2 = (t) => `<h2>${t}</h2>`;
function panel() {
  const m = st.match; if (st.kind !== 'lesson' || m.stuck) return moves();
  if (m.done) return btn('See what’s next', 'showover', { cls: 'main' });
  return `<ol class="parts">${m.L.parts.map((t, i) => `<li class="${i < m.part ? 'did' : i === m.part ? 'now' : ''}">${t}</li>`).join('')}</ol>` + (m.g.S.clash ? clashScore() : '');
}
// Words on the table, beside the thing they're about: every step of the short version, and first-time tips in the practice game after it.
let said = '';
const hello = (say, b) => { said = say; return `<div class="tip hello" role="status"><h2>${esc(st.match.step.hello)}</h2>${say.split('\n').map((t) => `<p>${rich(t)}</p>`).join('')}${b}</div>`; };      // the lesson opens on the table, with a welcome in the middle of it
const tipBox = (say, b) => { const same = said === say; said = say; return `<div class="tip ${same ? 'same' : ''}" role="status"><i></i><p>${rich(say.replaceAll('**', '*')).replace(/\{(hand|reserve)\}/g, (_, w) => pay(1, w))}</p>${b}</div>`; };      // {hand} and {reserve} draw the cost symbols
function tip() {
  const m = st.match; if (m.stuck) return '';
  if (st.kind === 'lesson') { const k = m.done ? '' : m.keys[0]; return m.done ? '' : (m.card ? `<div class="show">${face(m.card)}</div>` : '') + (m.step?.hello ? hello : tipBox)(m.say, m.talking ? btn(m.button, 'next', { cls: 'main' }) : k === 'pass' ? btn('Pass', 'pass', { cls: 'main' }) : k === 'go' ? btn({ chalk: 'Play it', use: 'Summon it', cast: 'Cast it', flip: 'Use it', charm: 'Play it', block: 'Block', clash: `Attack for ${st.u.sin}` }[phase()], 'go', { cls: 'main' }) : ''); }
  st.tip = null; if (st.kind !== 'bot' || m.over || !store.get('basics', false) || st.u.mode) return '';
  const S = m.g.S, h = phase(), seen = store.get('tips', []); if (st.tipped === S.n) return '';
  const know = stages(), t = TIPS.find((x) => x.on === h && !seen.includes(x.id) && !know.includes(x.taught) && (!x.if || x.if(S, m.seat, canCast))); if (!t) return '';
  st.tip = { id: t.id, n: S.n, at: t.at(S, m.seat) }; return tipBox(typeof t.say === 'function' ? t.say(S, m.seat) : t.say, btn('Got it', 'gotit'));
}
// Beside the thing, never on it: tries each side and keeps the one that covers least.
function placeTip() {
  const e = $('.tip', app); if (!e || e.classList.contains('hello')) return; const m = st.match, all = (s) => (s ? [...app.querySelectorAll(s)] : []).filter((x) => x.offsetWidth);
  const lit = all('.glow').filter((x) => !e.contains(x)), about = st.tip ? all(st.tip.at) : m.own ? all(m.at) : all(m.look), on = about.length ? about : lit.filter((x) => !x.closest('.panel')).length ? lit.filter((x) => !x.closest('.panel')) : lit;
  if (st.kind === 'lesson') [...(m.own ? [] : about), ...(m.u().f === undefined ? [] : all(m.step?.also)), ...(m.u().mode === 'cast' ? all(`[data-k="hd${m.u().c}"]`) : m.u().mode === 'flip' ? all(`[data-k="w${m.u().h}"]`) : [])].forEach((x) => x.classList.add('seen'));
  const box = (l) => l.map((x) => x.getBoundingClientRect()).reduce((a, r) => ({ l: Math.min(a.l, r.left), t: Math.min(a.t, r.top), r: Math.max(a.r, r.right), b: Math.max(a.b, r.bottom) }), { l: 1e5, t: 1e5, r: -1e5, b: -1e5 });
  const w = e.offsetWidth, h = e.offsetHeight, W = innerWidth, H = innerHeight, show = all('.show'), u = show.length ? { ...box(show), ay: (box([on[0]]).t + box([on[0]]).b) / 2, ax: (box([on[0]]).l + box([on[0]]).r) / 2 } : on.length ? box(on) : { l: W / 2, r: W / 2, t: H / 2, b: H / 2 }, cx = u.ax ?? (u.l + u.r) / 2, cy = u.ay ?? (u.t + u.b) / 2, gap = 16, keep = (v, n, max) => Math.max(8, Math.min(max - n - 8, v));
  const no = [...on, ...lit, ...(m.own ? m.keys.flatMap((k) => all(`[data-k="${CSS.escape(k)}"]`)).filter((x) => !e.contains(x)) : []), ...all('.show'), ...all('.seen'), ...all('.shelf .card'), ...(m.own ? all('.board .lit') : []), ...(st.kind === 'lesson' ? all('.strip') : [])].map((x) => { const q = x.getBoundingClientRect(), f = x.closest('.sg')?.getBoundingClientRect(); return f ? { left: q.left, right: q.right, top: Math.max(q.top, f.top), bottom: Math.min(q.bottom, f.bottom) } : q; }), pr = $('.panel', app).getBoundingClientRect(), over = (x, y, r) => Math.max(0, Math.min(x + w, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + h, r.bottom) - Math.max(y, r.top));
  const at = [['up', cx - w / 2, u.t - h - gap], ['down', cx - w / 2, u.b + gap], ['left', u.l - w - gap, cy - h / 2], ['right', u.r + gap, cy - h / 2], ...all('.shelf').map((x) => x.getBoundingClientRect()).flatMap((r) => [['down', cx - w / 2, r.bottom - h - 14], ['down', cx - w / 2, r.bottom + gap]]), ...(st.kind === 'lesson' ? [['plain', pr.left + (pr.width - w) / 2, pr.top + 42]] : [])].map(([s, x, y]) => { x = keep(x, w, W); y = keep(y, h, H); return { s, x, y, bad: no.reduce((a, r) => a + over(x, y, r), 0) * 10 + all('.unit,.hand .card').reduce((a, q) => a + over(x, y, q.getBoundingClientRect()), 0) + over(x, y, pr) * (st.kind === 'lesson' ? 0.1 : 1) }; }).sort((a, b) => a.bad - b.bad)[0];
  const n = $('i', e), side = at.s === 'left' || at.s === 'right'; e.className = `tip ${at.s} ${e.classList.contains('same') ? 'same' : ''}`; Object.assign(e.style, { left: at.x + 'px', top: at.y + 'px' });
  Object.assign(n.style, side ? { left: '', top: Math.max(14, Math.min(h - 14, cy - at.y)) + 'px' } : { top: '', left: Math.max(18, Math.min(w - 18, cx - at.x)) + 'px' });
}
addEventListener('resize', () => { if (st.view === 'table') placeTip(); });
app.addEventListener('animationend', (e) => { if (e.target.closest?.('.shelf')) placeTip(); });
let settle = 0;
function moves() {
  const m = st.match, g = m.g, S = g.S, p = m.seat, q = S.p[p], d = g.d, h = phase(), u = st.u, rv = esc(S.p[1 - p].name);
  if (m.asking && !m.stuck) return h2(`Asking ${rv}`) + `<p>You’ve asked to take back your last move. ${rv} gets to say yes or no.</p><p class="dots" aria-hidden="true"><i></i><i></i><i></i></p>`;
  if (m.asked && !m.stuck) { const l = m.since; return h2(`${rv} wants to undo`) + `<p>Say yes and all of this is taken back:</p><ul class="since">${l.slice(0, 4).map((x) => `<li>${named(tell(x))}</li>`).join('') || '<li>Their last choice</li>'}${l.length > 4 ? `<li>And ${plural(l.length - 4, 'more thing')} after that</li>` : ''}</ul><div class="acts">${btn('Yes, take it back', 'answer:yes')}${btn('No, play on', 'answer:no')}</div>`; }
  if (st.setup && !m.stuck) return setupPanel();
  if (m.stuck) return h2('The game stopped') + `<p>${esc(m.stuck)}</p>` + btn('Back to the start', 'home', { cls: 'main' });
  if (!d) return h2(S.win === p ? 'You won' : 'You lost') + btn('See how it ended', 'showover', { cls: 'main' });
  const back = btn('<span class="wide">Do something else</span><span class="phone">Back</span>', 'back'), res = S.result ? result() : '';
  if (alarm()) return h2(`${rv} is attacking you`) + btn(d.k === 'block' ? 'Choose who blocks' : 'Defend', 'heed', { k: 'heed2', cls: 'main' });
  if (h === 'redraw') return h2('You have no rune') + `<p>You need a rune to summon. You can show ${rv} this hand, shuffle it back into your spell deck and draw 6 new cards. You can only do this once.</p>` + btn('Draw 6 new cards', 'redraw:yes', { cls: 'main' }) + btn('Keep this hand', 'redraw:no');
  if (h === 'wait' && d.who === p) return h2('One moment');
  if (h === 'wait') return (S.clash ? clashScore() : res) + h2(S.clash ? { block: `${rv} is choosing blockers`, act: `${rv}’s go` }[d.k] || `${rv} is choosing` : d.k === 'pick' ? `${rv} is choosing` : d.k === 'redraw' ? `${rv} is looking at their hand` : `${rv}’s turn`) + `<p class="dim">${S.clash && d.k === 'act' ? 'They can cast a hex, use a set card or pass.' : ''}</p><p class="dots" aria-hidden="true"><i></i><i></i><i></i></p>`;
  if (h === 'ritual') {
    const fight = fams(S, p).some((f) => f.up) && Object.values(S.sins).some((s) => s.up);
    return h2(`Your turn. ${q.rit === 1 ? 'Last action' : `${q.rit} actions left`}.`) + didLast(S, p) + `<p>${hint(q, S, fight)}</p>` + btn('Pass<span class="wide"> (uses up an action)</span>', 'skip');
  }
  if (h === 'chalk') return h2('Play a rune') + (u.c === undefined ? '<p>Pick a rune from your hand.</p>' : `<p>${esc(S.name[u.c])}. It’s free, and you can use it right away.</p>${q.circ.some((c) => c.k === card(S, u.c).kind) ? `<p>You’ll have two of a kind, so you can pay ${PAIR} reserve cards to boost a ${card(S, u.c).kind} as you summon it.</p>` : ''}` + btn('Play it', 'go', { cls: 'main' })) + back;
  if (h === 'ward') return h2('Set a card') + (u.c === undefined ? '<p>Pick a hex, a ward or a charm from your hand.</p>' : setSay(S.name[u.c], rv)) + back;
  if (h === 'clash') {
    const s = u.fs.map((i) => fam(S, i)), def = fams(S, 1 - p).filter(canBlock), sum = s.reduce((a, f) => a + power(S, f, s, false).n, 0) + (s.length ? heroPower(S, p, s, []) : 0), dn = def.reduce((a, f) => a + power(S, f, def, true).n, 0) + heroPower(S, 1 - p, def, s);
    return h2(s.length ? `Attack with ${sum} Power` : 'Attack') + `<p>${!s.length ? (u.sin ? `You picked ${u.sin}. Now tap the familiars you’re attacking with.` : 'Tap the familiars you’re attacking with.') : !u.sin ? 'Now tap a motive. That’s your prize if you win.' : `If you win: ${esc(MOTIVES[u.sin])}${S.sins[u.sin].n > 1 ? ` It’s <b>boosted</b>, so you also draw ${BOOST} card.` : ''}`}</p><p class="dim foe">${def.length ? `${rv} can block with up to ${dn}, and can add cards.` : `${rv} can’t block, but can still add cards.`}</p>` + (s.length && u.sin ? btn(`Attack for ${u.sin}`, 'go', { cls: 'main' }) : '') + back;
  }

  if (h === 'use') return usePanel(back);
  if (h === 'charm') {
    if (u.c === undefined) return h2('Play a charm') + '<p>Pick a charm from your hand.</p>' + back;
    if (u.f === undefined) return h2(esc(S.name[u.c])) + `<p>Tap ${forRival(S.name[u.c]) ? 'a rival familiar' : 'one of your familiars'} to put it on. Or tap your <b>Set cards</b> zone to set it face down, and use it later in a clash.${ifSet(S.name[u.c]) ? ' It does more if you set it first.' : ''}</p>` + back;
    return h2(`${esc(S.name[u.c])} on ${esc(fam(S, u.f).n)}`) + payLine() + btn('Play it', 'go', { cls: 'main', off: !paid() }) + back;
  }
  if (h === 'wear') {
    const n = S.name[myWards()[u.h]], no = btn('Don’t', 'back');
    return clashScore() + (u.f === undefined ? h2(esc(n)) + `<p>${textOf(n)}</p><p>Tap ${forRival(n) ? 'a rival familiar' : 'one of your familiars'} in the clash to put it on.</p>` + no : h2(`${esc(n)} on ${esc(fam(S, u.f).n)}`) + payLine() + btn('Use it', 'go', { cls: 'main', off: !paid() }) + no);
  }
  // in a clash, or answering a card
  const score = S.clash ? clashScore() : res;
  if (h === 'block') return score + h2(`${rv} is attacking for ${total(S, 1 - p)}`) + `<p>Tap the familiars you want to block with, or don’t block. <span class="wide">A familiar that blocks can’t fight again until the next round.</span></p>` + btn(u.fs.length ? `Block with ${esc(and(u.fs.map((i) => fam(S, i).n)))}` : 'Don’t block', 'go', { cls: 'main' });
  if (h === 'act') {
    const shut = S.clash.shut[p], can = q.hand.some(canCast), some = q.hand.some((i) => card(S, i).t === 'hex'), w = q.wards.some((x, i) => x !== null && canUse(i));
    return score + h2('Add Power or pass') + `<p>${can || w ? `${can ? 'Tap a hex in your hand' : ''}${can && w ? ', or tap ' : w ? 'Tap ' : ''}${w ? 'one of your set cards to use it' : ''}. Or pass.` : shut ? `${rv} cast Shh, so you can’t cast any more hexes. You can only pass.` : some ? 'You can’t pay for any of your hexes, so you can only pass.' : 'You have nothing to use, so you can only pass.'} ${S.clash.passes ? `${rv} just passed. If you pass too, the clash ends and the higher Power wins.` : ''}</p>` + btn('Pass<kbd>Space</kbd>', 'pass', { cls: can || w ? '' : 'main' }) + (st.kind === 'lesson' || !(can || w) ? '' : btn('<span>Pass until this clash is over</span>', 'auto', { cls: 'quiet' }));
  }
  if (h === 'cast' || h === 'flip') { const n = h === 'cast' ? S.name[u.c] : S.name[myWards()[u.h]]; return score + h2(`${esc(n)}, for ${spellPower(S, p, n, u.pay.reduce((a, i) => a + (q.gr.includes(i) ? 1 : -1), 0), u.h)}`) + `<p>${textOf(n)}</p>` + payLine() + btn(h === 'cast' ? 'Cast it' : 'Use it', 'go', { cls: 'main', off: !paid() }) + btn('Don’t', 'back'); }
  return score + pickPanel(d);
}
// Before round 1, the table lays itself out the way you would by hand. A short label says what's being put down. Then there's a pause before anybody moves.
const SETUP = [['Your heroes', 900], ['Two decks each', 1100], [`${PRIZES} lives each`, 1500], ['Five motives', 1800], [`${HAND} cards each`, 1800]];
function setupPanel() {
  const S = st.match.g.S, p = st.match.seat, x = SETUP[st.setup - 1]; if (x) return h2(x[0]) + btn('Skip', 'skipsetup', { cls: 'quiet' });
  return h2(S.log[0]?.p === p ? 'You go first' : `${esc(S.p[1 - p].name)} goes first`);
}
// What your rival just did, in words, above what you can do now.
const didLast = (S, p) => { const i = S.log.findLastIndex((l) => l.p === p && !/coin flip/.test(l.t)), l = S.log.slice(i + 1).filter((x) => x.p === 1 - p && !/coin flip/.test(x.t)).slice(0, 2); return l.length && !S.result ? `<p class="theirs">${l.map((x) => named(tell(x))).join(' ')}</p>` : ''; };
function setTable(n) {
  clearTimeout(st.laying); const m = st.match; st.setup = n; st.placing = true; draw(); st.placing = false; if (n <= SETUP.length) motion.deal(n);
  st.laying = setTimeout(() => { if (st.match !== m || st.setup !== n) return; if (n <= SETUP.length) setTable(n + 1); else act.begin(); }, n > SETUP.length ? 1500 : SETUP[n - 1][1] * (motion.level === 'quick' ? 0.6 : 1));
}
const setSay = (n, rv) => `<p>Tap your <b>Set cards</b> zone to set ${esc(n)} face down, for free. ${rv} can’t see what it is. Pay its cost when you use it ${C[n].t === 'ward' ? 'to defend' : 'in a clash'}.${ifSet(n) ? ' It does more if you set it first.' : ''}</p>`;
function hint(q, S, fight) {
  const p = st.match.seat; if (!q.circ.length) return q.hand.some((i) => card(S, i).t === 'rune') ? 'Play a rune first. It lets you summon from your familiar deck.' : `You have no rune yet, so you can’t summon. You draw ${DRAW} more cards next round. ${q.hand.some((i) => canSet(S.name[i])) ? 'You can set a card face down, or pass.' : 'You can only pass.'}`;
  if (q.circ.some((c) => c.up) && !S.f.some((f) => f.own === p)) return 'You can summon a familiar now. Tap your rune.';
  return fight ? 'Tap a familiar to attack with it, or tap a card or a rune to use it.' : q.hand.length || q.circ.some((c) => c.up) ? 'Tap a card or a rune to use it, or pass.' : 'You have nothing left to use, so pass.';
}
const payLine = () => (need().every((n) => !n) ? '<p>It’s free.</p>' : `<p><b>${owe().some(Boolean) ? oweSay().replace('Tap', 'To pay, tap') : `Paid: ${costSay(need())}.`}</b></p>`);
function usePanel(back) {
  const m = st.match, S = m.g.S, p = m.seat, q = S.p[p], u = st.u;
  if (u.i === undefined) return h2('Summon which kind?') + '<p>Tap one of your runes.</p>' + back;
  const k = q.circ[u.i].k;
  if (u.f === undefined) return h2(`Summon a ${k}`) + `<p>Tap one of your ${k}s on the table. They come from your familiar deck.</p>` + back;
  const n = S.name[u.f];
  const done = okGo(), b = u.bind.length;
  return h2(`Summon ${esc(n)}`) + payLine() + (canBoost() && owe()[0] <= 0 ? `<p>${boostSay()}</p>` : '') + (done ? `<p><b>${b ? `It has ${plural(b, 'favour')}, so it stays for ${plural(b, 'more round')}.` : 'It leaves when this round ends.'}</b> ${q.hand.length > need()[0] + b ? `Tap ${b ? 'another' : 'a'} card to put it under ${esc(n)} as a <b>favour</b>. It stays one more round.` : ''}</p>` : '') + btn(done && !b && st.kind !== 'lesson' ? 'Summon it for this round only' : 'Summon it', 'go', { cls: 'main', off: !done }) + back;
}
const onTable = ['fam', 'myward', 'theirward', 'mycircle', 'theircircle', 'hand', 'ward'];
const pickGo = (d, k = 'go') => { const u = st.u; return d.max === 1 && d.min === 1 ? '' : btn(u.v.length || !d.max ? 'That’s it' : d.may ? 'Skip it' : `Pick ${d.min}`, 'go', { k, cls: 'main', off: u.v.length < d.min }); };
const pickWhy = (d) => (d.type === 'look' && !/set card/.test(d.text) ? `${esc(st.match.g.S.p[1 - st.match.seat].name)}’s hand` : esc(d.why));
const pickSay = (d) => `${d.type === 'look' ? `You’re looking because of ${esc(d.why)}. ` : ''}${esc(d.text)}`;
function pickPanel(d) {
  const l = d.type === 'kind' ? d.from.map((k) => btn(`${sy(k, 'ic2')}<span><b>${k}</b></span>`, 'pick:' + k, { cls: 'row' })) : d.type === 'top' ? [btn('Carry on', 'pick:0', { cls: 'main' })] : [];
  return h2(pickWhy(d)) + `<p>${pickSay(d)}</p>${l.length ? `<div class="rows ontable">${l.join('')}</div>` : ''}` + (d.type === 'kind' || d.type === 'top' ? '' : pickGo(d));
}
// The cards a question is about, when they aren't already on the table or in your hand.
function pickShelf(d, box) {
  const S = st.match.g.S, u = st.u; if (onTable.includes(d.type) || ['kind', 'top'].includes(d.type)) return '';
  const from = d.type === 'deck' ? d.from.filter((i, x, a) => card(S, i).t === findType(d) && a.findIndex((j) => S.name[j] === S.name[i]) === x).sort((a, b) => S.name[a].localeCompare(S.name[b])) : d.from;
  return box(pickWhy(d), pickSay(d), from.map((i) => { const n = S.name[i], off = d.type === 'look' && (!d.max || card(S, i).t !== 'hex'); return cardBtn(n, { cls: `${off ? 'plain' : 'lit'} ${u.v.includes(i) ? 'on' : ''}`, at: `data-a="pick:${i}" data-k="pick:${i}" ${off ? 'aria-disabled="true"' : `aria-pressed="${u.v.includes(i)}"`}`, k: C[n].t === 'rune' ? null : C[n].cost, tag: u.v.includes(i) ? 'This one' : '' }); }).join('') || '<p class="dim">Nothing fits.</p>', pickGo(d, 'shgo'), true);
}
function clashScore() {
  const S = st.match.g.S, cl = S.clash, me = st.match.seat;
  const col = (p, c) => { const s = sideOf(S, p); return `<div class="${c}"><b>${p === me ? 'You' : esc(S.p[p].name)}</b><strong>${total(S, p)}</strong>${s.map((f) => { const x = power(S, f, s, cl.by !== p); return `<small>${esc(f.n)} ${x.n}${x.n !== x.base ? ` (${x.base} printed)` : ''}</small>`; }).join('')}${cl.cards[p].map((h) => `<small>${esc(h.name)} +${h.n}</small>`).join('')}${heroBonus(p) ? `<small>${esc(S.p[p].hero)}’s ability +${heroBonus(p)}</small>` : ''}${s.length || cl.cards[p].length ? '' : '<small>Nobody</small>'}</div>`; };
  return `<div class="score" aria-label="The clash for ${cl.sin}">${col(me, 'me')}${col(1 - me, 'rv')}</div>`;
}
function result() {
  const S = st.match.g.S, r = S.result, me = r.by === st.match.seat, w = r.tie ? null : r.won === me;
  return `<p class="res ${w === null ? '' : w ? 'me' : 'rv'}">${r.tie ? `${r.sin} was a tie${r.A === r.D ? ` at ${r.A}` : ''}.` : `${w ? 'You' : esc(S.p[1 - st.match.seat].name)} won the ${r.sin} clash, ${Math.max(r.A, r.D)} to ${Math.min(r.A, r.D)}.`}</p>`;
}
const ritTokens = (p) => { const q = st.match.g.S.p[p], mine = p === st.match.seat; return `<div data-say="${mine ? 'You have' : esc(q.name) + ' has'} ${plural(q.rit, 'action')} left this round. You each get ${RITUALS}, one at a time." tabindex="0" class="rits ${mine ? 'me' : 'rv'}"><span>${Array.from({ length: RITUALS }, (_, i) => `<i class="${i < q.rit ? 'has' : ''}"></i>`).join('')}</span><small>${plural(q.rit, 'action')} left</small></div>`; };

const wide = matchMedia('(min-width:1000px)'); wide.addEventListener('change', () => st.view === 'table' && draw());
const onBoard = () => wide.matches && st.kind !== 'lesson';
const doBox = () => `<div class="do ${onBoard() ? 'ask' : ''} ${st.un + phase() !== st.panel ? 'fresh' : ''}" aria-live="polite" data-scroll="do">${panel()}${st.note ? `<p class="warn">${esc(st.note)}</p>` : ''}</div>`;
function tableView() {
  const m = st.match, S = m.g.S, p = m.seat, r = 1 - p, q = S.p[p];
  return `<div class="table ${onBoard() ? 'asks' : ''} ${twins() ? 'twins' : ''} ${st.setup ? 'setting ' + SETUP.map((_, i) => (i < st.setup ? 's' + (i + 1) : '')).join(' ') + (st.placing ? ' n' + st.setup : '') : ''} ${S.clash ? 'clashing' : ''} ${m.g.d ? (m.g.d.who === p ? 'mine' : 'theirs') : ''}"><h1 class="vh">Grudge, the table</h1>
  <aside class="rail">${who(r)}${goal()}${who(p)}</aside>
  <section class="board">
    ${base(r)}
    <div class="line rv" style="--a:${Math.max(3, S.p[r].circ.length + 1)}fr;--b:${Math.max(2, S.p[r].wards.filter((x) => x !== null).length)}fr">${circleRow(r)}${wardRow(r)}${heroChip(S.p[r])}</div>
    <div class="arena rv ${crowd(r)}" style="--c:${Math.ceil(fams(S, r).length / 2)}"><h3>${esc(S.p[r].name)}’s side of the arena${twins() ? ' (rival)' : ''}</h3>${fams(S, r).map((f) => unit(f)).join('')}</div>${kept(r)}
    <div class="mid ${S.clash ? 'fight' : ''}">${sins()}${S.clash ? strip() : ''}</div>
    <div class="arena me ${crowd(p)}" style="--c:${Math.ceil(fams(S, p).length / 2)}"><h3>Your side of the arena</h3>${fams(S, p).map((f) => unit(f)).join('')}</div>${kept(p)}
    <div class="line me" style="--a:${Math.max(3, q.circ.length + 1)}fr;--b:${Math.max(2, q.wards.filter((x) => x !== null).length)}fr">${heroChip(q)}${wardRow(p)}${circleRow(p)}</div>
    ${base(p)}
    <div class="hand" style="--n:${q.hand.length}" data-scroll="hand" data-m="z:${p}:hand">${hand() || '<p class="dim">Your hand is empty.</p>'}</div>
    ${onBoard() ? `<div class="corner">${doBox()}</div>` : ''}${shelf()}
  </section>
  <aside class="panel ${st.kind === 'lesson' ? '' : 'up'}"><div class="top"><span>Round ${S.day}</span><span><button class="b undo" data-a="undo" data-k="undo" ${canUndo() ? '' : 'aria-disabled="true"'}>↶ Undo</button><button class="b undo menub" data-a="menu" data-k="menu">Menu</button></span></div>
    ${st.status ? `<p class="warn">${esc(st.status)}</p>` : ''}
    ${onBoard() ? '' : doBox()}
    <div class="log" ${st.kind === 'lesson' ? 'hidden' : ''} data-scroll="log" tabindex="0" role="log" aria-label="What’s happened">${S.log.slice(-60).map((l, i, a) => `${!i || a[i - 1].day !== l.day ? `<h4>Round ${l.day || 1}</h4>` : ''}<p class="${l.p === null ? '' : l.p === p ? 'me' : 'rv'} ${S.log.length - a.length + i >= st.logged ? 'new' : ''}">${named(tell(l))}</p>`).join('')}</div></aside><div class="peek" hidden></div>${tip()}${alarmBox()}${m.card ? `<div class="show">${face(m.card)}</div>` : ''}</div>`;
}
const pile = (p, z, n, len, sub) => `<button data-m="z:${p}:${z}" data-n="${len}" class="pile ${len ? '' : 'none'}" data-a="pile:${p}:${z}" data-k="pl${z}" ${len ? '' : 'aria-disabled="true"'}><b>${n}</b><small>${esc(sub)}</small></button>`;

// ---------- other screens
const credit = '<p class="credit">Card drawings are built from icons at <a href="https://game-icons.net">game-icons.net</a>, used under CC BY 3.0.</p>';
const nameField = () => `<label class="fl">Your name<input id="name" maxlength="24" autocomplete="nickname" value="${esc(st.name)}" placeholder="What should they call you?"></label>`;
function deckPick() {
  return `<fieldset class="dp"><legend>Your deck</legend>${decks().map((d) => { const bad = deckProblems(d.deck).length; return btn(`${mug(d.deck.hero)}<span><b>${esc(d.name)}</b><small>${bad ? 'Not finished yet' : `${d.deck.hero}, ${C[d.deck.hero].school || 'no school'}`}${d.idea ? `<i class="idea">${esc(d.idea)}</i>` : ''}</small></span>`, 'deck:' + d.id, { on: d.id === deckNow().id, cls: 'dk', off: bad }); }).join('')}</fieldset>`;
}
// Said wherever a game can start. Nothing is recorded until it has been on the screen once (rec.told).
const notice = () => (rec.can ? `<p class="credit recs">${rec.wanted ? 'Games are recorded, without names, to help make Grudge better.' : 'Your games aren’t being recorded.'} <button class="link" data-a="records" data-k="records">${rec.wanted ? 'What’s recorded, and how to turn it off' : 'Turn recording on'}</button></p>` : '');
const recordSheet = () => `<h2>Recording games</h2><p>When you play here, Grudge keeps the cards, the moves, how long each one took and who won. Lessons and games against the computer count too. That shows which cards are too strong and where new players get stuck.</p><p>It doesn’t keep your name, your deck’s name or anything that says who you are. It notes whether you’re on a phone, and how many games you’ve played on this device. The recordings sit in a private database run by Google.</p><p>A game against a friend is only recorded if you both have this on when you start.</p><p><b>Recording is ${rec.wanted ? 'on' : 'off'}.</b></p><div class="bb">${btn(rec.wanted ? 'Turn it off' : 'Turn it on', 'record')}${btn('Close', 'close', { cls: 'main' })}</div>`;
// How to play: three levels, as a page of its own or on top of a game.
const fillRules = (h) => h.replace(/\{\{(.+?)\}\}/g, (_, n) => ic(n)).replace('<!--ball-->', pay(3, 'hand')).replace('<!--take-->', pay(2, 'reserve')).replace('<!--sins-->', `<ul class="pics">${Object.keys(MOTIVES).map((s) => `<li>${ic(s)}<span><b>${s}.</b> ${esc(MOTIVES[s])}</span></li>`).join('')}</ul>`).replace('<!--heroes-->', `<ul class="pics">${HEROES.map((h) => `<li>${mug(h)}<span><b>${esc(h)}, ${C[h].school || 'no school'}.</b> ${textOf(h)}</span></li>`).join('')}</ul>`);
function learn(inGame) {
  const i = Math.max(0, LEVELS.findIndex((l) => l.id === st.level)), l = LEVELS[i], next = LEVELS[i + 1];
  return `<div class="learn"><h1>How to play</h1><nav class="lv" aria-label="Levels">${LEVELS.map((x, n) => btn(`<span><b>${n + 1}. ${x.name}</b><small>${x.line}</small></span>`, 'level:' + x.id, { on: x === l })).join('')}</nav>
    ${inGame ? '' : `<div class="tryit"><p><b>Learn by playing</b><small>Short guided games. You can’t lose them.</small></p>${stageList()}</div>`}
    <div class="rules">${fillRules(l.html)}</div><div class="bb">${next ? btn(`Next: ${next.name}`, 'level:' + next.id, { k: 'nextlv' }) : ''}${inGame ? btn('Back to the game', 'close', { cls: 'main' }) : btn('Play the computer', 'practice') + btn('Back to the start', 'home')}</div></div>`;
}
// The stages of learning by playing. You can stop after any of them and come back.
const stages = () => store.get('stages', store.get('basics', false) ? ['fundamentals'] : []);
const nextStage = () => LESSONS.find((l) => !stages().includes(l.id));
function stageList() {
  const did = stages(), up = nextStage()?.id, row = (l) => btn(`<span><b>${l.level < 3 ? `${l.level}. ` : ''}${l.name}</b><small>${l.line}</small></span><em>${did.includes(l.id) ? 'Done' : l.id === up ? 'Next' : ''}</em>`, 'lesson:' + l.id, { k: 'stage:' + l.id, cls: `lsn ${l.id === up ? 'up' : ''}` });
  return `<div class="stages">${LESSONS.filter((l) => l.level < 3).map(row).join('')}<h3>3. Advanced <small>If you want more. Pick any.</small></h3>${LESSONS.filter((l) => l.level === 3).map(row).join('')}</div>`;
}
// ---------- the story, one line at a time
const saw = () => store.get('saw', 'Oathbinding');
function storyView() {
  const { id, i } = st.story, f = frame(id, i, saw()), was = i ? frame(id, i - 1, saw()) : { on: [] }, w = f.who && CAST[f.who];
  const side = (k, n) => `<div class="${n ? 'r' : 'l'} ${f.on.length === 1 ? 'solo' : ''} ${k === f.who ? 'talk' : 'hush'} ${was.at === f.at && was.on[n] === k ? '' : 'new'}">${person(k, k === f.who ? f.mood : 'calm')}</div>`;
  return `<div class="vn ${was.at === f.at ? '' : 'cut'}">${PLACES[f.at]()}<div class="folk" aria-hidden="true">${f.on.map(side).join('')}${f.sprite ? `<div class="thing ${was.sprite === f.sprite ? '' : 'new'}">${ic(f.sprite)}</div>` : ''}</div>
    <div class="vtop">${i ? btn('Back', 'unsay') : '<span></span>'}${btn('Close the story', 'skip')}</div>
    <div class="talkbox ${w ? '' : 'told'}" ${w ? `style="--s:${SCHOOLS[w.school][0]};--l:${SCHOOLS[w.school][1]}"` : ''}>${w ? `<p class="nm"><b>${w.name}</b> <span>${w.school}</span></p>` : ''}<p class="ln">${f.t.split(' ').map((x, n) => `<span style="animation-delay:${n * 28}ms">${esc(x)}</span>`).join(' ')}</p>
      ${f.ask ? `<div class="faces">${Object.keys(SCHOOLS).map((s) => btn(`${ic(s)}<span>${s}</span>`, 'saw:' + s)).join('')}</div>` : btn(f.end ? SCENES[id].last : 'Next', 'say', { k: 'say', cls: f.end ? 'main' : 'more2' })}</div></div>`;
}
const views = {
  story: storyView,
  learn: () => learn(false),
  home: () => { const s = store.get('match', null), nl = !store.get('basics', false); return `<div class="home"><div class="sky" aria-hidden="true">${PLACES.city()}</div><div class="hero"><h1>Grudge</h1><p class="lead">A card game for two players.</p>${BUILD.includes('preview') ? '<p class="dim">This is a preview of the new tutorial, rules and wording.</p>' : ''}<p>Somebody killed Moss. You think your rival did it, and they think you did. Fight it out until the city believes one of you.</p><p class="dim">${s ? 'You have a game in progress.' : store.get('basics', false) ? 'Play the computer, or play a friend online.' : 'New here? Learn to play first. It’s one short game, and you can’t lose it.'}</p>
    <div class="bb">${s ? btn('Back to your game', 'resume', { cls: 'main big' }) : ''}${btn('Learn to play', stages().length ? 'stages' : 'lesson:fundamentals', { k: 'learnplay', cls: s || !nl ? 'big' : 'main big' })}${btn('Play the computer', 'practice', { cls: s || nl ? 'big' : 'main big' })}${btn('Play a friend', 'online', { cls: 'big' })}${btn('Build a deck', 'build', { cls: 'big' })}${btn('How to play', 'help', { cls: 'big' })}${btn('Read the story', 'story:intro', { cls: 'big' })}</div></div>
    <div class="gang" aria-hidden="true">${['vesper', 'wick', 'sorrel'].map((k) => `<span>${person(k, k === 'sorrel' ? 'glad' : 'calm')}</span>`).join('')}</div>${notice()}${credit}</div>`; },
  practice: () => `<div class="set"><h1>Play the computer</h1><p>Choose a deck to play, then choose your rival. The computer can’t see your hand.</p>
    <fieldset class="dp hard"><legend>How hard</legend>${STEPS.map((k) => btn(`<span><b>${k}</b><small>${HARD[k]}</small></span>`, 'hard:' + k, { on: st.hard === k, cls: 'dk' })).join('')}</fieldset>${deckPick()}
    <fieldset class="dp"><legend>Your rival</legend>${STARTERS.filter((d) => !novice() || d.deck.hero !== deckNow().deck.hero).map((d) => btn(`<span class="mug">${person(castOf(d.deck.hero), 'calm', true)}</span><span><b>${d.deck.hero}</b><small>${C[d.deck.hero].school || 'No school'}. ${esc(d.name)}.</small></span>`, 'rdeck:' + d.id, { on: st.rdeck === d.id, cls: 'dk' })).join('')}${btn('<span><b>Surprise me</b><small>A random hero and deck</small></span>', 'rdeck:any', { on: st.rdeck === 'any', cls: 'dk' })}</fieldset>
    <div class="bb">${btn('Start the game', 'startbot', { cls: 'main big' })}${btn('Back', 'home', { cls: 'big' })}</div>${notice()}</div>`,
  online: () => { const t = st.table; return `<div class="set"><h1>Play a friend</h1>${t === undefined ? '<p>Checking the connection…</p>' : t === null ? `<p>This page can’t carry a game between two people from where you’ve opened it. You can still play the computer.</p>${btn('Play the computer', 'practice', { cls: 'main' })}` : `
    <p>You both need this page open at the same time, for the whole game.${t.kind === 'claude' ? ' They need this page shared with them, and permission to change it.' : t.kind === 'peer' ? ' Your two browsers connect straight to each other, which can show each of you the other’s internet address, so play with people you know.' : ''}</p>${nameField()}${deckPick()}
    <div class="two"><section><h2>Start a game</h2><p>You get a code to send to your friend.</p>${btn('Get a code', 'host', { cls: 'main', off: !!st.busy })}</section>
    <section><h2>Join a game</h2><label class="fl">The code your friend sent<input id="code" maxlength="60" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(st.code)}"></label><p>A coin flip decides who goes first. Choose a side:</p><div class="bb">${btn('Heads', 'call:heads', { on: st.call === 'heads' })}${btn('Tails', 'call:tails', { on: st.call === 'tails' })}</div>${btn('Join the game', 'join', { cls: 'main', off: !!st.busy })}</section></div>`}
    ${st.busy ? `<p>${esc(st.busy)}</p>` : ''}${st.note ? `<p class="warn">${esc(st.note)}</p>` : ''}${btn('Back', 'home')}${notice()}</div>`; },
  waiting: () => `<div class="set centre"><h1>${st.match.stuck ? 'That didn’t work' : 'Waiting for your rival'}</h1>${st.match.stuck ? `<p>${esc(st.match.stuck)}</p>` : st.match.seat ? '<p>You’ve joined. Waiting for the other player.</p>' : `<p>Send them this code. They open the game, choose Play a friend and type it in.${st.kind === 'claude' ? '' : ' Or send them the link.'}</p><p class="code">${esc(st.code)}</p>${btn(st.kind !== 'claude' ? 'Copy a link' : 'Copy the code', 'copy', { cls: 'main' })}<p class="dim">Keep this page open.</p>`}${st.status ? `<p class="warn">${esc(st.status)}</p>` : ''}${st.note ? `<p>${esc(st.note)}</p>` : ''}${btn('Cancel this game', 'drop')}</div>`,
  coin: () => `<div class="set centre coinv"><h1 id="ct" aria-live="polite">${st.match ? 'Flipping the coin' : 'Heads or tails?'}</h1><div class="stage"><div class="toss"><div class="coin">${Array.from({ length: 9 }, (_, i) => `<i style="transform:translateZ(${i - 4}px)"></i>`).join('')}<b class="hd">${sy('fear')}<span>Heads</span></b><b class="tl">${sy('jealousy')}<span>Tails</span></b></div></div><div class="shade"></div></div>
    <p id="cs">${st.match ? '' : 'If you guess right, you go first.'}</p><div class="bb" id="cb">${st.match ? '' : btn('Heads', 'flipbot:heads', { cls: 'main big' }) + btn('Tails', 'flipbot:tails', { cls: 'main big' })}</div></div>`,
  table: tableView,
  build: buildView,
};
function buildView() {
  const e = st.edit, d = e.deck, bad = deckProblems(d), count = (n) => (C[n].t === 'familiar' ? d.familiars.filter((x) => x === n).length : d.spells.filter((x) => x === n).length), max = (n) => limitOf(n, d.hero), over = d.hero ? extras(d) : [], main = C[d.hero]?.school, runes = d.spells.filter((n) => C[n].t === 'rune').length;
  const tabs = ['All', 'In your deck', ...Object.keys(SCHOOLS), 'Generic'];
  const list = Object.keys(C).filter((n) => (C[n].t === 'hero' ? false : st.filter === 'All' || (st.filter === 'In your deck' ? count(n) : (C[n].school || 'Generic') === st.filter)));
  const groups = [['familiar', 'Familiars'], ['rune', 'Summoning runes'], ['hex', 'Hexes'], ['charm', 'Charms'], ['ward', 'Wards']];
  return `<div class="build"><header><h1 class="vh">Build a deck</h1><label class="fl">Deck name<input id="dname" maxlength="30" value="${esc(e.name)}"></label><p class="cnt"><b class="${d.familiars.length === 12 ? 'ok' : ''}">${d.familiars.length} of 12 familiars</b><b class="${d.spells.length === 40 ? 'ok' : ''}">${d.spells.length} of 40 spells</b><b class="${runes >= RUNES_MIN ? 'ok' : ''}">${plural(runes, 'rune')} (at least ${RUNES_MIN})</b></p><div class="bb">${btn('Save', 'savedeck', { cls: 'main' })}${st.mine.some((x) => x.id === e.id) ? btn('Delete', 'deldeck') : ''}${btn('Back', 'leavedeck')}</div></header>
    <p class="msg">${bad.length ? esc(bad[0]) : 'It’s ready to play.'}${st.note ? ' ' + esc(st.note) : ''}</p>${over.length ? `<div class="bb start">${btn('Take out the extra copies', 'trim', { cls: 'main' })}</div>` : ''}
    <fieldset class="homes2"><legend>Pick your hero. You can use cards from every school.</legend><p class="eg">${schoolRule(d.hero)}</p>${HEROES.map((h) => btn(`${mug(h)}<span><b>${h}</b><small>${C[h].school || 'No school'}</small></span>`, 'pickhero:' + h, { on: d.hero === h, cls: 'sc' })).join('')}</fieldset>
    ${d.hero ? `<p class="able">${textOf(d.hero)}</p>` : ''}
    <div class="bb start">${btn(`Use ${d.hero}’s ready-made deck`, 'fill')}${btn('Empty it', 'empty')}</div>
    <div class="stick"><p class="cnt phone" aria-hidden="true"><b class="${d.familiars.length === 12 ? 'ok' : ''}">Familiars ${d.familiars.length}/12</b><b class="${d.spells.length === 40 ? 'ok' : ''}">Spells ${d.spells.length}/40</b><b class="${runes >= RUNES_MIN ? 'ok' : ''}">Runes ${runes}</b></p>
    <nav class="tabs" aria-label="Which cards to show" data-scroll="tabs">${tabs.map((t) => btn(t, 'filter:' + t, { on: st.filter === t })).join('')}</nav></div>
    ${ABOUT[st.filter] ? `<p class="dim">${st.filter}: ${ABOUT[st.filter][0].toLowerCase() + ABOUT[st.filter].slice(1)}.${main === st.filter ? ' That’s your hero’s school, so you get every copy.' : ' Not your hero’s school, so you get 1 fewer copy of each card.'}</p>` : ''}
    ${groups.map(([t, title]) => { const l = list.filter((n) => C[n].t === t); return l.length ? `<h2>${title}</h2><div class="lib">${l.map((n) => { const k = count(n), c = C[n], top = max(n); return `<div class="lc ${k ? 'has' : ''}">${cardBtn(n, { cls: 'lit', at: `data-a="read:${esc(n)}" data-k="read:${esc(n)}"`, k: t === 'rune' ? null : c.cost })}${top ? '' : `<p class="none">Only for ${an(c.school)} hero.</p>`}<span class="ct">${btn('−', 'less:' + n, { off: !k })}<b data-m="n:${esc(n)}" data-n="${k}" class="${k > top ? 'over' : ''}" aria-label="${k} in the deck, up to ${top}">${k}<i>/${top}</i></b>${btn('+', 'more:' + n, { off: k >= top })}</span></div>`; }).join('')}</div>` : ''; }).join('')}</div>`;
}
// The school rule, said with one real card and the hero you've picked.
function schoolRule(h) {
  const s = C[h]?.school, n = Object.keys(C).find((x) => C[x].t === 'familiar' && C[x].limit === 4 && C[x].school && C[x].school !== s), own = s && Object.keys(C).find((x) => C[x].t === 'familiar' && C[x].limit === 4 && C[x].school === s); if (!h || !n) return 'Cards from your hero’s school have the highest limits.';
  return `${own ? `${h} is ${s}, so you can have 4 ${esc(own)}, ${an(s)} card. ` : `${h} has no school. `}You can only have ${limitOf(n, h)} ${esc(n)}, because it’s ${an(C[n].school)} card and ${h} isn’t. Every card from another school works like that: 1 fewer copy. Cards with no school aren’t affected.`;
}
const foe = () => castOf(st.bot.m.deck.hero);      // who you're up against in practice
const quote = (k, t, mood = 'calm') => `<div class="quote" style="--s:${colour(CAST[k].school)[0]};--l:${colour(CAST[k].school)[1]}"><span class="mug">${person(k, mood, true)}</span><p><b>${CAST[k].name}</b><span>${t}</span></p></div>`;
// After a loss to the computer: what cost them the game, and one thing to try, taken from what they did.
function lesson1(S, me) {
  const t = S.tally[me], rv = S.p[1 - me].name, times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
  const try1 = !t.atk ? 'You never attacked. Winning an attack gets you a prize and costs your rival a life. Next time, summon a familiar and attack with it in the same round.'
    : t.open && t.open >= t.left ? `You could have blocked but didn’t, ${times(t.open)}. Next time, keep a familiar standing and block with it. Every attack you stop saves you a life.`
    : t.left > 1 ? `${t.left} of your familiars left because they had no favours. Next time you summon, put a card under your strongest familiar as a favour, so it can fight again.`
    : t.won < t.atk ? `You attacked ${times(t.atk)} and won ${t.won ? `${t.won} of them` : 'none of them'}. Before you attack, look at how much Power ${esc(rv)} can block with, and keep cards in your reserve to pay for a hex.`
    : `You won every attack you made, but only made ${t.atk}. Next time, attack more often, so your rival runs out of lives before you do.`;
  const a = S.tally[1 - me];
  return `<div class="advice"><p>${esc(rv)} won ${plural(a.won, 'attack')}, and you won ${t.won || 'none'}.</p><p><b>Try this next time</b></p><p>${try1}</p></div>`;
}
function overSheet() {
  if (st.kind === 'lesson') {
    const L = st.match.L, n = nextStage(), first = L.level === 1, play = btn(store.get('played', false) ? 'Play the computer' : 'Play your first full game', store.get('played', false) ? 'practice' : 'firstgame', { k: 'nextnight', cls: n && first ? 'big' : 'main big' }), more = n ? btn(`Learn more: ${n.name}`, 'lesson:' + n.id, { k: 'morestage', cls: first ? 'main big' : 'big' }) : '';
    return `<div class="over"><h1>You win</h1><p>${esc(L.done)}</p><div class="bb">${first ? more + play : play + more}${btn('Play this one again', 'lesson:' + L.id, { cls: 'big' })}${btn('Pick a lesson', 'stages', { cls: 'big' })}${btn('Back to the start', 'home', { cls: 'big' })}</div></div>`;
  }
  const m = st.match, S = m.g.S, won = S.win === m.seat, rv = S.p[1 - m.seat].name;
  const how = { prize: won ? `${rv} lost a clash with no lives left.` : 'You lost a clash with no lives left.', concede: won ? `${rv} gave up.` : 'You gave up.' }[S.how];
  return `<div class="over"><h1>${won ? 'You win' : `${esc(rv)} wins`}</h1><p>${esc(how)}</p>${st.kind === 'bot' ? quote(foe(), esc(CAST[foe()][won ? 'lose' : 'win']), won ? 'cross' : 'glad') + (won || S.how === 'concede' ? '' : lesson1(S, m.seat)) : ''}${st.kind === 'bot' && st.up ? `<p><b>That’s two wins, so your next rival plays on ${st.up}.</b></p>` : ''}<p class="dim">Round ${S.day}. ${st.kind === 'bot' ? (st.up ? '' : `Your rival was on ${st.hard}.`) : m.checked === null ? 'Waiting for their deck so we can check it.' : m.checked === '' ? 'Both decks opened and checked. Every card was real.' : `Their deck didn’t check out. ${esc(m.checked)}`}</p><div class="bb">${st.kind === 'bot' ? btn('Play again', 'again', { cls: 'main big' }) + (st.up ? btn(`Stay on ${STEPS[STEPS.indexOf(st.up) - 1]}`, 'easier', { cls: 'big' }) : !won && st.hard !== 'Easy' ? btn('Play an easier rival', 'easier', { cls: 'big' }) : '') + (st.undo.length ? btn('Take back your last move', 'undo', { cls: 'big' }) : '') : btn('Another game', 'online', { cls: 'main big' })}${btn('Look at the table', 'close', { cls: 'big' })}${btn('Back to the start', 'home', { cls: 'big' })}</div></div>`;
}

// What the magic line joins right now (aim.js): the card, rune or familiar you picked, and what you could pick next.
function aiming() {
  const m = st.match, S = m?.g?.S, d = m?.g?.d; if (st.view !== 'table' || !d || st.setup || S.win !== null) return null;
  const u = st.u, h = phase(), at = (k) => `#app [data-k="${k}"]`, tint = (n) => (SCHOOLS[C[n]?.school] || ['', '#F0CF8A'])[1];
  const line = (from, to, n, done) => ({ key: [S.n, h, done ? '' : h === 'clash' ? 'open' : from.join()].join('|'), from, to, done, tint: tint(n) });
  const paying = (from, n) => (need().every((k) => !k) ? line(from, '.strip.lit', n) : owe()[0] > 0 ? line(from, '.hand .card.lit:not(.on)', n) : owe()[1] ? line(from, '.shelf .card.lit:not(.on)', n) : line(from, '', n, at((S.p[m.seat].hand.includes(u.pay.at(-1)) ? 'hd' : 'pay:') + u.pay.at(-1))));      // a hex or a ward goes to the cards that pay for it, or straight into the clash if it's free
  if (u.c !== undefined && ['chalk', 'ward', 'charm', 'cast'].includes(h)) {
    const from = [at('hd' + u.c)], n = S.name[u.c];
    if (h === 'charm') return u.f === undefined ? line(from, '.unit.lit,.slot.lit', n) : line(from, '', n, at('fam' + u.f));
    return h === 'cast' ? paying(from, n) : line(from, '.slot.lit', n);
  }
  if (h === 'flip') return paying([at('w' + u.h)], S.name[myWards()[u.h]]);
  if (h === 'wear') return u.f === undefined ? line([at('w' + u.h)], '.unit.lit', S.name[myWards()[u.h]]) : line([at('w' + u.h)], '', S.name[myWards()[u.h]], at('fam' + u.f));
  if (h === 'clash') {
    const l = u.fs.map((i) => at('fam' + i)), n = u.fs.length ? fam(S, u.fs[0]).n : '';
    if (!l.length) return u.sin ? line([at('s' + u.sin)], '.unit.lit', '') : null;
    return u.sin ? line(l, '', n, at('s' + u.sin)) : line(l, '.sin.lit,.unit.lit:not(.on)', n);
  }
  if (h === 'pick' && ['fam', 'myward', 'theirward', 'mycircle', 'theircircle'].includes(d.type) && (d.max > 1 ? u.v.length < d.max : true)) {      // a card that's asking you to choose something on the table
    const n = esc(d.why), c = C[d.why], src = c ? [`.strip [data-card="${n}"]`, `.unit[data-card="${n}"]`, `.who.me [data-card="${n}"],.line.me [data-card="${n}"]`, at('pldisc')] : MOTIVES[d.why] ? [at('s' + d.why)] : [];
    const from = src.find((q) => [...document.querySelectorAll(q)].some((e) => e.offsetWidth)); return from ? line([from], '.unit.lit,.slot.lit,.circle.lit', d.why) : null;
  }
  return null;
}
// Called after every draw. If the game moved on, the choice was made; if it didn't, you changed your mind.
function aimLine() { const n = st.match?.g?.S.n; aim.set(aiming(), n !== st.aimed ? 'hit' : ''); st.aimed = n; }

// ---------- drawing
let holding = false;
function draw() {
  if (!sheet.hidden && sheet.dataset.view !== st.view) shut();      // a window left open over a new screen would block every button on it
  if (holding || (finale.on && st.view === 'table')) return;      // drawing now would put back the cards that are flying
  const m = st.match;
  if (m?.g && st.view === 'table' && st.un !== m.g.S.n) { fresh(); }
  const k = document.activeElement?.dataset?.k, id = document.activeElement?.id, sel = document.activeElement?.selectionStart, sc = {};
  app.querySelectorAll('[data-scroll]').forEach((e) => { sc[e.dataset.scroll] = [e.scrollLeft, e.scrollTop, e.scrollHeight - e.clientHeight - e.scrollTop < 40]; });
  if (['home', 'practice', 'online'].includes(st.view)) rec.told();
  const was = before(app); app.className = 'v-' + st.view + (st.kind === 'lesson' ? ' lesson' + (m?.own && !m.done ? ' basics own' : ' basics') : '') + (st.drawn !== st.view ? ' enter' : ''); st.drawn = st.view; app.innerHTML = views[st.view]();
  app.querySelectorAll('[data-scroll]').forEach((e) => { const s = sc[e.dataset.scroll]; if (e.dataset.scroll === 'log') e.scrollTop = !s || s[2] || st.logged !== m?.g?.S.log.length ? 1e6 : s[1]; else if (s && e.dataset.scroll !== 'do') { e.scrollLeft = s[0]; e.scrollTop = s[1]; } else if (s && st.un === st.lastDo) e.scrollTop = s[1]; });
  if (st.view === 'table' && m?.g) { const S = m.g.S, n = S.log.length; if (st.sung !== null && n > st.sung) play(heardIn(S, m.seat, st.sung)); st.sung = n; }
  st.lastDo = st.un; if (st.view === 'table' && m?.g) { st.panel = st.un + phase(); st.logged = m.g.S.log.length; } else st.logged = Infinity;
  if (id && $('#' + id)) { const e = $('#' + id); e.focus({ preventScroll: true }); try { e.setSelectionRange(sel, sel); } catch { /* not a text field */ } } else if (k) (app.querySelector(`[data-k="${CSS.escape(k)}"]`) || $('.do .b.main') || document.body).focus?.({ preventScroll: true });
  else if (sheet.dataset.kind === 'over' && !sheet.hidden) sheet.firstElementChild.innerHTML = overSheet();
  fit(app); relook(); after(app, was, { S: st.view === 'table' ? m?.g?.S : null, me: m?.seat, d: m?.g?.d, quiet: st.kind === 'lesson' });
  if ((st.kind === 'lesson' ? m?.done : m?.over) && st.view === 'table' && !st.over) { st.over = true; setTimeout(() => st.over && st.match === m && ending(m), Math.max(600, motion.left + 300)); }
  document.documentElement.classList.toggle('fixed', ['table', 'story'].includes(st.view)); if (st.kind === 'lesson') point(); if (st.newDay && st.view === 'table') { st.newDay = false; const due = motion.left; motion.wait(due + 2600); setTimeout(() => st.view === 'table' && st.match === m && dayCard(m.g.S), due); }
  aimLine(); if (st.view === 'table') { watch(); placeTip(); clearTimeout(settle); settle = setTimeout(() => st.view === 'table' && placeTip(), 700); }
}
// The last clash has been shown, so celebrate or blow up (finale.js), and then open the end screen.
function ending(m) {
  if (st.shown === m) return; st.shown = m;      // once a game, even if somebody presses the button before it starts
  const S = m.g.S, won = st.kind === 'lesson' || S.win === m.seat; if (!sheet.hidden) shut(); motion.clear();
  finale.play({ won, tints: [...new Set(S.p[m.seat].deck.concat(S.p[m.seat].fdeck).map((i) => SCHOOLS[C[S.name[i]]?.school]?.[1]).filter(Boolean))].slice(0, 3), done: () => { if (st.match !== m) return; draw(); if (st.over) open(overSheet, 'over'); } });
}
let pointer = null; addEventListener('pointerdown', (e) => { pointer = { x: e.clientX, y: e.clientY }; }, true); addEventListener('keydown', () => { pointer = null; }, true);      // where the last press was
// One thing at a time: while a move is still being shown, no message, no glow and nothing to tap. Then a short pause, then the words.
let watching = null;
function watch() {
  clearTimeout(watching); const left = motion.left, n = st.match.g?.S.n, moved = n !== st.wn; st.wn = n; if (!$('.tip', app) || left < 100 || !(moved || watching)) { watching = null; return; }      // only a real move is worth waiting for, not a tap that picks a card
  app.classList.add('watch'); watching = setTimeout(() => { if (motion.left > 100) return watch(); watching = null; app.classList.remove('watch'); placeTip(); }, left + 400);
}
// In a lesson, light up what to tap.
function point() {
  const m = st.match; if (st.view !== 'table' || !m || m.done) return;
  const l = m.keys.flatMap((k) => [...app.querySelectorAll(`[data-k="${CSS.escape(k)}"]`)]); if (!m.own) l.forEach((e) => e.classList.add('glow'));
  clearTimeout(st.idle); if (m.own) st.idle = setTimeout(() => { if (st.match === m) { rec.help(m); m.help(); } }, 15000);
  const e = l.find((x) => x.closest('.do')), key = m.i + (e?.dataset.k || ''); if (e && st.aim !== key) e.scrollIntoView({ block: 'nearest' }); st.aim = key;
}
// A new decision: forget half-made choices, set sensible starting ones, and answer the questions that have only one answer.
function fresh() {
  const m = st.match, S = m.g.S, d = m.g.d; st.un = S.n; st.at = performance.now(); st.note = ''; st.u = { mode: null, v: [], fs: [], pay: [], up: [], bind: [] };
  const days = S.log.filter((l) => l.day > st.seen); if (S.day > st.seen) { if (st.seen) st.newDay = true; st.seen = S.day; } void days;
  if (!S.clash) st.auto = false; if (!d || d.who !== m.seat || st.kind === 'lesson' || m.asking || m.asked || alarm()) return;
  if (st.auto && d.k === 'act') { setTimeout(() => { if (m.g.d === d && st.auto) send({ do: 'pass' }, true); }, 900); return; }
  if (d.k === 'redraw' && !d.runes()) return;
  if (d.k === 'redraw' || d.type === 'top') { setTimeout(() => { if (m.g.d === d) send(d.k === 'redraw' ? { yes: false } : { v: [0] }, true); }, 60); return; }
  if (d.k === 'pick') {
    const from = ['ward', 'myward'].includes(d.type) && d.ok ? d.from.filter(d.ok) : d.type === 'deck' ? d.from.filter((i) => card(S, i).t === findType(d)) : d.from;
    const only = d.may ? (!from.length ? [] : d.type === 'myward' && from.length === 1 ? from : null) : d.from.length === d.min && !['peek', 'look'].includes(d.type) ? d.from : null;
    if (only) setTimeout(() => { if (m.g.d === d) send({ v: only }, true); }, 350);
  }
}
function dayCard(S) {
  const t = S.log.filter((l) => l.day === S.day - 1 && l.t.startsWith('The round ended')).at(-1);
  const e = document.createElement('div'); e.className = 'day'; e.innerHTML = `<b>Round ${S.day}</b><span>${esc(t ? t.t : '')}</span>`; document.body.append(e); setTimeout(() => e.remove(), motion.off ? 1800 : 2600);
}
// Against the practice rival, each choice of yours leaves a mark: how long both lists of moves were. Undo cuts them back to there.
function send(ans, auto) {
  if (st.tip) { store.set('tips', [...store.get('tips', []), st.tip.id]); st.tip = null; }
  const mark = st.kind === 'bot' && !auto ? [st.match.mine.length, st.bot.m.mine.length] : null; if (mark) st.undo.push(mark);
  const bad = st.match.play(ans, auto); if (bad) { if (mark) st.undo.pop(); rec.refused(st.match, bad); st.note = bad; draw(); }
}
const canUndo = () => (st.kind === 'bot' ? st.undo.length > 0 : !!st.match?.canUndo);
// Against a person it's a question, and they get the last word. In a lesson it steps back to before your last move.
async function undo() {
  if (!canUndo() || holding) return;
  if (st.kind === 'lesson') { shut(); motion.clear(); st.un = -1; st.over = false; st.shown = null; st.aim = ''; st.match.undo(); st.seen = st.match.g.S.day; return banner('Taken back', 'me'); }
  if (st.kind !== 'bot') return st.match.askUndo();
  const s = JSON.parse(JSON.stringify(saved())), [a, b] = s.undo.pop(); s.me.mine.length = a; s.bot.mine.length = b;
  shut(); startBot(null, s); st.view = 'table'; holding = true; const m = st.match; for (let i = 0; i < 100 && !m.g; i++) await new Promise((r) => setTimeout(r, 10));
  if (st.match !== m) return; holding = false; st.seen = m.g.S.day; store.set('match', saved()); draw(); banner('Taken back', 'me');
}

let peeked = null;
function paintPeek() {
  const e = $('.peek'); if (!e) return; const p = peeked; if (!p || $('.tip') || (p.f !== undefined && !fam(st.match.g.S, p.f))) { e.hidden = true; return; }
  e.classList.toggle('note', !!p.say); e.innerHTML = p.say ? `<p>${esc(p.say)}</p>` : face(p.n); e.hidden = false;
  // It stands beside whatever you're pointing at, and never on top of the panel.
  const r = p.e.getBoundingClientRect(), edge = $('.panel').getBoundingClientRect().left - 10, w = e.offsetWidth, h = e.offsetHeight, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = !!p.e.closest('.hand');
  const x = p.e.closest('.panel') ? edge - w : low ? clamp(r.left + r.width / 2 - w / 2, 8, edge - w) : r.right + 12 + w <= edge ? r.right + 12 : r.left - 12 - w;
  let y = clamp(low ? r.top - h - 8 : r.top + r.height / 2 - h / 2, 8, innerHeight - h - 8), left = Math.max(8, x); const k = !p.e.closest('.ask') && $('.ask', app)?.getBoundingClientRect();
  if (k && left + w > k.left - 6 && left < k.right && y + h > k.top - 6 && y < k.bottom) { if (r.left - 12 - w > 8 || low) left = Math.max(8, Math.min(left, k.left - 12 - w)); else y = Math.max(8, k.top - h - 8); }      // nor on top of the words and buttons on the table
  Object.assign(e.style, { left: left + 'px', top: y + 'px' });
}
// It waits a moment, so nothing jumps up while the mouse is only passing by.
let soon = null, mouse = null;
function look(t) { const p = (t && spot(t)) || null; clearTimeout(soon); if (p && peeked && p.e === peeked.e) return; const had = !!peeked; peeked = null; paintPeek(); if (p) soon = setTimeout(() => { if (p.e.isConnected) { peeked = p; paintPeek(); } }, had ? 120 : 350); }
// After a redraw, keep showing the same card if the mouse is still on it. Never bring up a new one until the mouse moves.
function relook() { if (peeked?.e.isConnected) return paintPeek(); const n = peeked?.n, t = n && mouse && document.elementFromPoint(mouse.x, mouse.y), p = t && spot(t); peeked = p?.n === n ? p : null; clearTimeout(soon); paintPeek(); }
const spot = (t) => { const y = t.closest?.('[data-say]'); if (y) return { e: y, n: 'say', say: y.dataset.say }; const e = t.closest?.('[data-card]'); return e && { e, n: e.dataset.card, f: e.dataset.fam ? Number(e.dataset.fam) : undefined }; };
app.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; if (mouse && mouse.x === e.clientX && mouse.y === e.clientY) return; mouse = { x: e.clientX, y: e.clientY }; look(e.target); });
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }; });
app.addEventListener('pointerleave', () => { mouse = null; look(null); });
app.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { clearTimeout(soon); peeked = spot(e.target) || null; paintPeek(); } });
// Hold a finger on anything to read it.
let press = null, held = 0;
const openSin = (s) => open(() => `<h2>${s}</h2><p>If you attack for ${s} and win: ${esc(MOTIVES[s])}</p>${st.match?.g?.S.sins[s].n > 1 ? `<p><b>It’s boosted.</b> There are two cards here, so you get the prize and then draw ${BOOST} card.</p>` : ''}${st.match?.g ? `<p class="dim">The motive deck has ${plural(st.match.g.S.mdeck.length, 'card')} left.${st.match.g.S.mdisc.length ? ` Used: ${esc(usedSins(st.match.g.S))}.` : ''}</p>` : ''}${btn('Close', 'close', { cls: 'main' })}`, 'card');
// Right-click does the same with a mouse. On the table the browser's own menu never opens.
addEventListener('contextmenu', (e) => {
  const p = spot(e.target), s = e.target.closest?.('.sin')?.dataset.k?.slice(1); if (!p && !s && st.view !== 'table') return; e.preventDefault();
  if (matchMedia('(hover: none)').matches || !sheet.hidden || holding) return; clearTimeout(soon); peeked = null; paintPeek(); if (p) openCard(p); else if (s) openSin(s);
});
app.addEventListener('pointerdown', (e) => {
  clearTimeout(press); if (e.pointerType === 'mouse') return; const p = spot(e.target), s = e.target.closest('.sin')?.dataset.k?.slice(1); if (!p && !s) return;
  press = setTimeout(() => { press = null; held = performance.now(); if (p) openCard(p); else openSin(s); }, 420);
});
for (const n of ['pointerup', 'pointercancel', 'pointermove']) addEventListener(n, (e) => { if (press && (n !== 'pointermove' || Math.hypot(e.movementX, e.movementY) > 6)) { clearTimeout(press); press = null; } if (n === 'pointerup' && held) held = performance.now(); });
addEventListener('click', (e) => { if (held && performance.now() - held < 350) { e.stopPropagation(); e.preventDefault(); } held = 0; }, true);
// A card up close. It stays open, and pointing at (or tapping) a part of it says what that part is.
const openCard = (p) => { if (p.say) return open(() => `<p class="big">${esc(p.say)}</p>${btn('Close', 'close', { cls: 'main' })}`, 'card'); open(() => `<div class="one">${face(p.n)}<p class="what" aria-live="polite"></p>${btn('Close', 'close', { cls: 'main' })}</div>`, 'card'); parts(p.n, p.f !== undefined && st.match?.g ? fam(st.match.g.S, p.f) : null); };
const WORDS = { 'If this was set': 'If this was set: this only happens when you use the card from where you set it, not from your hand.', 'Guard': 'Guard: when you’re attacked, it can block even while it’s resting. So you can attack with it and still block.', 'With backup': 'With backup: this works while it’s in a clash beside another of your familiars.', 'When boosted': 'When boosted: this happens once, when it becomes boosted. A boosted familiar has +2 Power. With two runes of its kind, you can pay 2 reserve cards to boost it as you summon it.', 'When summoned': 'When summoned: this happens once, right after you summon it.', 'When it attacks': 'When it attacks: this happens each time you attack with it.', 'Start phase': 'Start phase: this happens at the start of each round while it’s on the table.', 'End phase': 'End phase: this happens at the end of each round while it’s on the table.', 'When you play this': 'When you play this: this happens once, right away.', 'When it leaves': 'When it leaves: this happens when it goes back to your familiar deck.', 'Once a round': 'Once a round: the first time it can happen each round.' };
function parts(n, f) {
  const c = C[n], box = $('.box', sheet), what = $('.what', box), start = matchMedia('(hover: none)').matches ? 'Tap a part of the card to see what it means.' : 'Point at a part of the card to see what it means.', S = st.match?.g?.S;
  const TYPE = { familiar: `A ${c.kind}. You need a ${c.kind} Rune to summon it from your familiar deck.`, rune: `A rune. Play it for free, and it lets you summon one ${c.kind} each round.`, hex: 'A hex is a spell. Use it in a clash to add Power, from your hand or from where you set it face down.', ward: 'A ward only works after you set it face down. That’s free. When you’re attacked, pay its cost to use it.', charm: 'A charm goes on a familiar and stays until that familiar leaves. You can also set it face down, then use it in a clash.', hero: 'Your hero. This ability works all game.' };
  const add = (q, s, e = $(q, box)) => { if (!e || !s) return; e.dataset.part = s; e.tabIndex = 0; e.setAttribute('role', 'button'); };
  if (c.cost) add('.cc', c.cost[0] + c.cost[1] ? `Cost: ${costSay(c.cost)}.${c.cost[0] ? ' Cards from your hand go to your reserve.' : ''}${c.cost[1] ? ' Cards from your reserve go to the bottom of your spell deck.' : ''}` : 'Cost: free.');
  const pw = f && S ? powSay(f, power(S, f, S.clash && sideOf(S, f.own).includes(f) ? sideOf(S, f.own) : [f], !!S.clash && S.clash.by !== f.own).n) : '';
  add('.pw', pw || (c.t === 'familiar' ? `${c.power} Power. This is how strong it is in a clash.` : c.t === 'charm' ? `${powText(c)} Power for the familiar it’s on.` : `It adds ${c.power} Power to your side.`));
  add('.ty', TYPE[c.t]); add('.lim', c.limit && `You can have up to ${c.limit} in a deck${c.school ? `, or ${c.limit - 1 || 'none'} if your hero isn’t ${c.school}` : ''}.`); add('.fv', 'This line is only for flavour. It does nothing.');
  box.querySelectorAll('.bx .tx b').forEach((b) => add('', WORDS[b.textContent.replace(/[:.]$/, '')], b));
  const base = f && !f.up ? (canBlock(f) ? 'It’s resting, so it can’t attack until the next round. It has guard, so it can still block. ' : 'It’s resting, so it can’t attack or block until the next round. ') : ''; const more = f ? base + favSay(f) + (f.bind.length && f.own === st.match.seat ? ` ${f.bind.length > 1 ? 'They’re' : 'It’s'} ${and(f.bind.map((i) => S.name[i]))}.` : '') + (f.charm !== null ? ` It’s wearing ${f.charmName}.` : '') + (f.tok ? (f.tok > 0 ? ' It’s boosted, for +2 Power.' : ' It’s weakened, for −2 Power.') : '') : '';
  const say = (e) => { const p = e?.closest?.('[data-part]'); box.querySelectorAll('.lookat').forEach((x) => x.classList.remove('lookat')); if (p) p.classList.add('lookat'); what.textContent = p ? p.dataset.part : more ? `${more} ${start}` : start; };
  for (const ev of ['pointerover', 'click', 'focusin']) box.addEventListener(ev, (e) => { if (ev !== 'pointerover' || e.target.closest('[data-part]')) say(e.target); }); say(null);
}


let backTo = null;
function open(fn, kind) { queueMicrotask(() => fit(sheet)); if (sheet.hidden) backTo = document.activeElement?.dataset?.k; sheet.dataset.kind = kind; sheet.dataset.view = st.view; sheet.innerHTML = `<div class="box" role="dialog" aria-modal="true" tabindex="-1">${fn()}</div>`; sheet.hidden = false; app.inert = true; sheet.firstElementChild.focus(); }
function shut() { sheet.hidden = true; sheet.innerHTML = ''; app.inert = false; if (backTo) app.querySelector(`[data-k="${CSS.escape(backTo)}"]`)?.focus({ preventScroll: true }); }
sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); });
// Space does the obvious thing: pass, or press the main button. Escape backs out.
addEventListener('keydown', (e) => {
  if (e.key !== ' ' || e.repeat || st.view !== 'table' || !sheet.hidden || !st.match?.g || e.target.closest?.('input')) return;
  const f = document.activeElement; if (f?.matches?.('[data-a]:focus-visible') && !f.matches('.b.main') && st.keyed) return;      // somebody tabbing around with the keyboard
  e.preventDefault(); if (performance.now() - (st.at || 0) < 350) return; ($('.do [data-k=pass]') || $('.do .b.main:not([aria-disabled=true])'))?.click();
});
addEventListener('keydown', (e) => { if (/^[uz]$/i.test(e.key) && !e.repeat && !e.altKey && (/u/i.test(e.key) ? !e.ctrlKey && !e.metaKey : e.ctrlKey || e.metaKey) && st.view === 'table' && sheet.hidden) { e.preventDefault(); undo(); } });
addEventListener('keydown', (e) => { if (st.view !== 'story' || e.repeat || e.target.closest?.('button')) return; if ([' ', 'Enter', 'ArrowRight'].includes(e.key) && $('.vn [data-k=say]')) { e.preventDefault(); act.say(); } if (e.key === 'ArrowLeft') act.unsay(); });
addEventListener('keydown', (e) => { if (e.key === 'Tab') st.keyed = true; }); addEventListener('pointerdown', () => { st.keyed = false; });
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!sheet.hidden) shut(); else if (st.view === 'table' && st.u.mode) act.back(); });

// ---------- the coin
async function flip() {
  const m = st.match; st.view = 'coin'; holding = false; draw(); holding = true;
  const coin = $('.coin'), toss = $('.toss'), shade = $('.shade'), turn = m.coin === 'tails' ? 180 : 0, mine = m.first === m.seat;
  if (motion.off) { coin.style.transform = `rotateX(${turn}deg)`; await coin.animate([{ opacity: 0 }, { opacity: 1 }], 300).finished; }
  else {
    const T = 2300, up = 'cubic-bezier(.2,.7,.4,1)', down = 'cubic-bezier(.6,0,.85,.4)', H = Math.min(230, innerHeight * 0.24);
    toss.animate([{ transform: 'translateY(0) scale(1)', easing: 'ease-out' }, { transform: 'translateY(14px) scale(.97)', offset: 0.07, easing: up }, { transform: `translateY(-${H}px) scale(1.16)`, offset: 0.44, easing: down }, { transform: 'translateY(0) scale(1)', offset: 0.8, easing: up }, { transform: 'translateY(-26px) scale(1.02)', offset: 0.87, easing: down }, { transform: 'translateY(0)', offset: 0.94, easing: up }, { transform: 'translateY(-6px)', offset: 0.97, easing: down }, { transform: 'translateY(0)' }], { duration: T, fill: 'forwards' });
    shade.animate([{ transform: 'scale(1)', opacity: 0.6 }, { transform: 'scale(.45)', opacity: 0.2, offset: 0.44, easing: down }, { transform: 'scale(1)', opacity: 0.6, offset: 0.8 }, { transform: 'scale(1)', opacity: 0.6 }], { duration: T });
    const end = 360 * 6 + turn;
    await coin.animate([{ transform: 'rotateX(0) rotateZ(0)' }, { transform: 'rotateX(0) rotateZ(0)', offset: 0.07 }, { transform: `rotateX(${end - 22}deg) rotateZ(7deg)`, offset: 0.8, easing: 'ease-out' }, { transform: `rotateX(${end + 14}deg) rotateZ(3deg)`, offset: 0.87 }, { transform: `rotateX(${end - 5}deg) rotateZ(0)`, offset: 0.94 }, { transform: `rotateX(${end}deg)` }], { duration: T, fill: 'forwards' }).finished;
  }
  if (st.match !== m || !$('.coin')) { holding = false; return; }
  const who = m.seat === 1 ? 'You' : m.rival.name;
  $('#ct').textContent = m.coin === 'heads' ? 'Heads' : 'Tails';
  if (st.kind === 'bot') $('.stage').insertAdjacentHTML('beforebegin', quote(foe(), ...(CAST[foe()].school === store.get('saw', '') ? ['So you’re the one who saw me on that tape.', 'cross'] : [CAST[foe()].open, 'calm'])));
  $('#cs').textContent = `${who} called ${m.call}. ${mine ? 'You go first.' : `${m.rival.name} goes first.`}`;
  $('.stage').classList.add('done'); $('#cb').innerHTML = btn('Take your seat', 'sit', { cls: 'main big' }); $('#cb button').focus();
}

// ---------- starting and saving
function changed() {
  const m = st.match; if (!m) return;
  try { if (st.kind === 'lesson') rec.lesson(m); else rec.game(m, st.kind, st.bot?.m); } catch (e) { console.warn('Not recorded:', e); }      // never let this stop a game
  if (st.kind === 'lesson') { if (m.done) { store.set('stages', [...new Set([...stages(), m.n])]); store.set('basics', true); } return draw(); }
  if (st.kind === 'bot' && m.over && m.g.S.how !== 'concede') { if (st.counted !== m) { st.counted = m; scored(m.g.S.win === m.seat); } store.set('played', true); }
  if (m.g || st.kind !== 'bot') store.set('match', m.over && m.checked !== null ? null : saved());
  if (st.view === 'waiting' && m.g) { flip(); return; }
  if (m.stuck && st.view === 'coin') { holding = false; st.view = m.g ? 'table' : 'waiting'; }
  if (m.news !== st.heard) {
    st.heard = m.news;
    if (st.view === 'table') { const { answer, by } = m.last, mine = by === m.seat; motion.clear(); st.un = -1; st.seen = m.g.S.day; if (answer === 'yes') shut(); draw(); if (answer === 'yes') banner('Taken back', mine ? 'me' : 'rv'); else if (mine) { st.note = `${m.rival.name} said no, so play on.`; draw(); } return; }
  }
  if (m.asked && st.view === 'table' && st.rang !== m.ti) { st.rang = m.ti; if (['menu', 'log', 'pile', 'card', 'rules'].includes(sheet.dataset.kind)) shut(); banner(`${m.rival.name} wants to undo`, 'rv'); }
  draw();
}
const saved = () => ({ kind: st.kind, code: st.code, key: st.key, me: st.match.save(), bot: st.bot?.m.save(), hard: st.hard, undo: st.undo });
function clear() { finale.stop(); st.match?.close(); st.bot?.close(); st.match = st.bot = null; st.over = st.auto = false; motion.slow = 1; motion.clear(); st.un = -1; st.seen = 0; st.heard = 0; st.rang = -1; st.warned = -1; st.sung = null; st.status = ''; st.note = ''; holding = false; st.setup = 0; clearTimeout(st.laying); }
const quickly = (d) => d?.k === 'redraw' || d?.type === 'top';      // nothing to think about, so nobody has to wait for it
const ready = () => quickly(st.bot?.m?.g?.d) || st.view === 'table' && !st.setup && !motion.busy && Date.now() > (st.readyAt || 0) + 2200;
const pace = (m) => { const d = m.g.d; return quickly(d) ? 60 : d.k === 'pick' ? 700 : d.k === 'act' ? 1300 : d.k === 'block' ? 1300 : m.g.S.day === 1 ? 2200 : 1100; };      // round 1 goes slower, so you can see each move
// Until somebody has finished a full game against the computer, they get a rune to start with and a rival who isn't their own hero.
// How hard the computer plays. It starts on Easy, goes up a step after two wins, and never comes down unless you ask.
const HARD = { Easy: 'It attacks less and makes mistakes.', Medium: 'It attacks every round, and still slips up.', Hard: 'It makes the best move it can find.' }, STEPS = Object.keys(HARD);
const setHard = (v) => { st.hard = STEPS.includes(v) ? v : 'Easy'; store.set('hard', st.hard); store.set('wins', 0); };
const scored = (won) => {      // once, when a game against the computer ends
  const at = STEPS.indexOf(st.hard), w = won ? store.get('wins', 0) + 1 : store.get('wins', 0); store.set('wins', w); st.up = '';
  if (won && w > 1 && at < 2) { setHard(STEPS[at + 1]); st.up = st.hard; }
};
const novice = () => !store.get('played', false);
const notMe = () => { const x = deckNow().deck.hero, d = STARTERS.find((d) => d.id === st.rdeck); if (novice() && d?.deck.hero === x) st.rdeck = STARTERS.find((d) => d.deck.hero !== x).id; };
function startBot(call, s) {
  clear(); st.kind = 'bot'; st.up = ''; if (s) st.hard = STEPS.includes(s.hard) ? s.hard : 'Hard'; st.undo = s?.undo || []; const [a, b] = pair(), any = () => mixed((n) => Math.floor(Math.random() * n));
  let odd = any(); for (let i = 0; i < 30 && novice() && odd.hero === deckNow().deck.hero; i++) odd = any();
  const deck = s ? s.bot.deck : st.rdeck === 'any' ? odd : (STARTERS.find((d) => d.id === st.rdeck) || STARTERS[2]).deck;
  st.bot = practice(a, { name: deck.hero, deck, saved: s?.bot, ready, wait: pace, level: st.hard });
  st.match = new Match({ seat: 1, name: 'You', deck: deckNow().deck, call, pipe: b, saved: s?.me, start: novice(), change: () => queueMicrotask(changed) });
}
function startLesson(n) {
  shut(); clear(); motion.slow = 1.5; st.kind = 'lesson'; st.match = new Lesson(n, { u: () => st.u, change: () => queueMicrotask(changed) });
  st.u = { mode: null, v: [], fs: [], pay: [], up: [], bind: [] }; st.seen = st.match.g.S.day; st.aim = ''; st.view = 'table'; changed(); scrollTo(0, 0);
}
const status = (t) => { if (st.status !== t) { st.status = t; if (!holding) draw(); } };
function startNet(seat, s) {
  st.kind = st.table.kind; const pipe = st.table.pipe(st.code, seat, status, st.key);
  st.match = new Match({ seat, name: st.name.trim() || (seat ? 'Guest' : 'Host'), deck: deckNow().deck, call: st.call, pipe, rec: rec.on, saved: s?.me, change: () => queueMicrotask(changed) });
}
async function resume() {
  const s = store.get('match', null) || hotSave; if (!s) return act.home();
  if (s.kind === 'bot') { startBot(null, s); st.view = 'waiting'; const m = st.match; for (let i = 0; i < 50 && !m.g; i++) await new Promise((r) => setTimeout(r, 20)); }
  else {
    clear(); st.busy = 'Finding your game…'; st.view = 'online'; draw(); await line(); st.busy = '';
    if (!st.table) { st.note = 'Can’t reach your game from here.'; return draw(); }
    st.code = s.code; st.key = s.key; startNet(s.me.seat, s); for (let i = 0; i < 150 && !st.match.g; i++) await new Promise((r) => setTimeout(r, 20));
  }
  const m = st.match; if (!m) return; holding = false; st.view = m.g ? 'table' : 'waiting'; if (m.g) st.seen = m.g.S.day; draw();
}
async function line() { if (st.table === undefined || st.table === null) { try { st.table = await findTable(); } catch { st.table = null; } } if (st.view === 'online') draw(); }
const goodDeck = () => { if (deckProblems(deckNow().deck).length) st.deckId = 's1'; };

const toggle = (l, x, max = 99) => (l.includes(x) ? l.filter((y) => y !== x) : l.length < max ? [...l, x] : max === 1 ? [x] : l);
const mode = (m, o = {}) => { st.u = { mode: m, v: [], fs: [], pay: [], up: [], bind: [], ...o }; st.note = ''; };
const act = {
  home() { shut(); clear(); st.view = 'home'; draw(); newer(); },
  lesson(n) { startLesson(n); },
  stages() { open(() => `<h2>Learn to play</h2><p>Short guided games. You can’t lose them, and you can stop after any one.</p>${stageList()}${btn('Back', 'close')}`, 'stages'); },
  gotit() { if (st.tip) { store.set('tips', [...store.get('tips', []), st.tip.id]); st.tipped = st.tip.n; } draw(); },
  story(id) { shut(); clear(); st.story = { id, i: 0 }; st.view = 'story'; draw(); $('.vn [data-k=say]')?.focus({ preventScroll: true }); },
  say() { if (Date.now() - (st.nextAt || 0) < 250) return; st.nextAt = Date.now(); if (st.story.i + 1 >= SCENES[st.story.id].lines.length) { const t = SCENES[st.story.id].then; return SCENES[t] ? act.story(t) : act.skip(); } st.story.i++; draw(); $('.vn [data-k=say]')?.focus({ preventScroll: true }); },
  unsay() { if (st.story.i) { st.story.i--; draw(); } },
  saw(s) { store.set('saw', s); const d = STARTERS.find((x) => castOf(x.deck.hero) === heroIn(s)); if (d) act.rdeck(d.id); st.nextAt = 0; act.say(); },
  skip() { act.home(); },
  next() { const a = st.nextPos, b = st.nextPos = pointer; if (Date.now() - (st.nextAt || 0) < 350 && a && b && Math.hypot(a.x - b.x, a.y - b.y) < 12) return; st.nextAt = Date.now(); st.match.next(); },   // a double click shouldn't skip a page
  read(id) { shut(); clear(); st.level = id; st.view = 'learn'; draw(); scrollTo(0, 0); },
  practice() { shut(); clear(); st.rdeck = st.rdeck || store.get('rdeck', 's3'); goodDeck(); notMe(); st.view = 'practice'; draw(); },
  startbot() { shut(); clear(); st.rdeck = st.rdeck || store.get('rdeck', 's3'); goodDeck(); notMe(); st.view = 'coin'; draw(); },
  flipbot(c) { st.view = 'waiting'; startBot(c); },
  again() { shut(); act.startbot(); },
  sit() { holding = false; st.view = 'table'; if (st.match.g.S.day > 1) return draw(); setTable(motion.off ? SETUP.length + 1 : 1); },
  skipsetup() { setTable(SETUP.length + 1); },
  begin() { st.setup = 0; st.readyAt = Date.now(); st.un = -1; draw(); banner('Round 1', ''); },
  resume,
  online() { shut(); clear(); goodDeck(); st.view = 'online'; draw(); line(); },
  call(c) { st.call = c; draw(); },
  deck(id) { st.deckId = id; store.set('deck', id); if (st.view === 'practice') notMe(); draw(); },
  hard(k) { setHard(k); draw(); },
  easier() { setHard(STEPS[Math.max(0, STEPS.indexOf(st.hard) - 1)]); act.again(); },
  firstgame() { setHard('Easy'); st.deckId = 's1'; store.set('deck', 's1'); act.startbot(); },
  rdeck(id) { st.rdeck = id; store.set('rdeck', id); draw(); },
  async host() { st.busy = 'Setting up…'; st.note = ''; draw(); st.code = newCode(); await seat(0); },
  async join() {
    st.code = cleanCode(st.code); if (st.code.length !== 6) { st.note = 'That code should be 6 letters and numbers.'; return draw(); }
    if (!st.call) { st.note = 'Choose heads or tails first.'; return draw(); }
    st.busy = 'Joining…'; st.note = ''; draw(); await seat(1);
  },
  async copy() { const t = st.kind !== 'claude' ? location.href.split('#')[0] + '#join-' + st.code : st.code; try { await navigator.clipboard.writeText(t); st.note = 'Copied.'; } catch { st.note = t; } draw(); },
  drop() { store.set('match', null); act.home(); },
  leave() { if (st.kind === 'lesson') return open(() => `<h2>Leave the lesson?</h2><p>You can start it again whenever you like.</p><div class="bb">${btn('Keep going', 'close', { cls: 'main' })}${btn('Back to the start', 'home')}</div>`, 'leave'); open(() => `<h2>Leave this game?</h2><p>${st.kind === 'bot' ? 'You can go back to the start and pick this game up later, or give it up.' : `If you give up, ${esc(st.match.g.S.p[1 - st.match.seat].name)} wins.`}</p><div class="bb">${btn('Keep playing', 'close', { cls: 'main' })}${st.match.over ? '' : btn('Give up', 'quit')}${btn('Back to the start', 'home')}</div>`, 'leave'); },
  quit() { shut(); st.match.leave(); },
  speed() { const l = motion.names; motion.level = l[(l.indexOf(motion.level) + 1) % l.length]; store.set('motion', motion.level); motion.clear(); draw(); if (sheet.dataset.kind === 'menu' && !sheet.hidden) act.menu(); },
  records() { open(recordSheet, 'records'); },
  record() { rec.set(!rec.wanted); draw(); act.records(); },
  undo, answer(a) { st.match.answer(a === 'yes'); },
  menu() { open(() => `<h2>Menu</h2><p class="phone">Hold a finger on any card, hero or motive to read it.${document.documentElement.requestFullscreen || navigator.standalone ? '' : ' To play without the browser bars, add this page to your home screen.'}</p><div class="menu">${st.kind === 'lesson' ? '' : btn('What’s happened', 'happened')}${btn('How to play', 'help')}${btn(`Motion: ${motion.level}`, 'speed')}${btn(`Sound: ${store.get('sound', true) ? 'on' : 'off'}`, 'sound')}${rec.can ? btn(`Recording: ${rec.wanted ? 'on' : 'off'}`, 'records') : ''}${canFill() ? btn(document.fullscreenElement ? 'Leave full screen' : 'Full screen', 'full') : ''}${btn('Leave this game', 'leave')}${btn('Back to the game', 'close', { cls: 'main' })}</div>`, 'menu'); },
  happened() { open(() => `<h2>What’s happened</h2><div class="log">${$('.panel .log').innerHTML}</div>${btn('Back to the game', 'close', { cls: 'main' })}`, 'log'); const l = $('.log', sheet); l.scrollTop = l.scrollHeight; },
  full() { shut(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); },
  auto() { st.auto = true; act.pass(); },
  close: shut, showover() { if (st.over && st.shown !== st.match) ending(st.match); else open(overSheet, 'over'); },
  sound() { const v = !store.get('sound', true); store.set('sound', v); setSound(v); act.menu(); },
  help() { if (st.view === 'table') return open(() => learn(true), 'rules'); st.view = 'learn'; draw(); scrollTo(0, 0); },
  level(id) { st.level = id; if (st.view === 'learn') { draw(); scrollTo({ top: 0 }); } else { open(() => learn(true), 'rules'); } },
  pile(a) { const [p, z] = a.split(':'), S = st.match.g.S, l = S.p[p][z]; if (!l.length) return; const mine = Number(p) === st.match.seat, t = { gr: 'reserve', disc: 'discard pile', fdeck: 'familiar deck' }[z]; open(() => `<h2>${mine ? 'Your' : esc(S.p[p].name) + '’s'} ${t}</h2><p class="dim">Tap a card to read it.</p><div class="sg">${l.slice().reverse().map((i) => cardBtn(S.name[i], { cls: 'lit', at: `data-a="read:${esc(S.name[i])}" data-k="read:${i}"`, k: C[S.name[i]].t === 'rune' ? null : C[S.name[i]].cost })).join('')}</div>${btn('Close', 'close', { cls: 'main' })}`, 'pile'); },
  // ----- in a game
  back() { mode(null); draw(); },
  heed() { st.warned = attacks(st.match.g.S); st.un = -1; draw(); },
  circle(k) { mode('use', { i: st.match.g.S.p[st.match.seat].circ.findIndex((c) => c.k === k && c.up) }); draw(); },
  summon(id) { st.u.f = Number(id); st.u.pay = []; st.u.up = []; st.note = ''; draw(); },
  ward(i) { return setting() ? send({ do: 'ward', c: st.u.c }) : act.pick(i); },
  fam(id) {
    id = Number(id); const f = fam(st.match.g.S, id), u = st.u, h = phase(); if (!f) return;
    if (!lit(f)) { if (matchMedia('(hover: none)').matches) openCard({ n: f.n, f: id }); return; }
    if (h === 'pick') return act.pick(id);
    if (h === 'ritual') { mode('clash', { fs: [id] }); return draw(); }
    if (h === 'charm' || h === 'wear') { u.f = u.f === id ? undefined : id; u.pay = []; return draw(); }
    u.fs = toggle(u.fs, id); draw();
  },
  sin(s) { const h = phase(); if (h === 'ritual') mode('clash', { sin: s }); else if (h === 'clash') st.u.sin = st.u.sin === s ? undefined : s; draw(); },
  hand(id) {
    id = Number(id); const S = st.match.g.S, t = card(S, id).t, u = st.u, h = phase();
    if (u.c === id && ['chalk', 'ward', 'charm', 'cast'].includes(h)) return act.back();      // tap it again to put it back
    if (handPays(id)) {
      if (u.pay.includes(id)) u.pay = u.pay.filter((x) => x !== id); else if (u.bind.includes(id)) u.bind = u.bind.filter((x) => x !== id);
      else if (owe()[0] > 0) u.pay = [...u.pay, id]; else if (h === 'use') u.bind = [...u.bind, id];
      return draw();
    }
    if (h === 'pick' && (st.match.g.d.type === 'hand' || (st.match.g.d.type === 'ward' && canSet(S.name[id])))) return act.pick(id);
    if (['act', 'cast', 'flip', 'wear'].includes(h) && t === 'hex') { mode('cast', { c: id }); return draw(); }
    if (['ritual', 'chalk', 'ward', 'charm'].includes(h)) { mode(t === 'rune' ? 'chalk' : t === 'charm' && fits(S.name[id]) ? 'charm' : 'ward', { c: id }); return draw(); }
    if (matchMedia('(hover: none)').matches) openCard({ n: S.name[id] });

  },
  flip(i) { i = Number(i); if (['flip', 'wear'].includes(st.u.mode) && st.u.h === i) return act.back(); const S = st.match.g.S, c = C[S.name[myWards()[i]]], l = c.t === 'charm' ? wearers(S.name[myWards()[i]]) : []; mode(c.t === 'charm' ? 'wear' : 'flip', { h: i, ...(l.length === 1 ? { f: l[0].id } : {}) }); draw(); },
  pay(id) { id = Number(id); const u = st.u; if (u.pay.includes(id)) u.pay = u.pay.filter((x) => x !== id); else if (u.up.includes(id)) u.up = u.up.filter((x) => x !== id); else if (owe()[1] > 0) u.pay = [...u.pay, id]; else if (canBoost() && u.up.length < PAIR) u.up = [...u.up, id]; draw(); },
  redraw(a) { send({ yes: a === 'yes' }); },
  skip() { send({ do: 'pass' }); },
  pick(x) { const d = st.match.g.d, u = st.u; if (d.type !== 'kind') x = Number(x); if (d.max === 1 && d.min === 1) return send({ v: [x] }); u.v = toggle(u.v, x, d.max); draw(); },
  pass() { send({ do: 'pass' }); },
  go() {
    const u = st.u, h = phase(), S = st.match.g.S;
    if (h === 'pick') return send({ v: u.v }); if (h === 'block') return send({ f: u.fs });
    if (h === 'chalk') return send({ do: 'chalk', c: u.c });
    if (h === 'clash') return send({ do: 'clash', f: u.fs, sin: u.sin });
    if (h === 'use') return send({ do: 'use', i: u.i, f: u.f, pay: u.pay, bind: u.bind, ...(u.up.length && { boost: u.up }) });
    if (h === 'charm') return send({ do: 'charm', c: u.c, f: u.f, pay: u.pay });
    if (h === 'cast') return send({ do: 'hex', c: u.c, pay: u.pay }); if (h === 'wear') return send({ do: 'set', h: u.h, f: u.f, pay: u.pay });
    if (h === 'flip') return send({ do: C[S.name[myWards()[u.h]]].t === 'ward' ? 'ward' : 'set', h: u.h, pay: u.pay });
  },
  // ----- the deck builder
  build() { const d = deckNow(), own = st.mine.includes(d); st.edit = JSON.parse(JSON.stringify(own ? d : { id: 'd' + secret().slice(0, 8), name: 'My deck', deck: d.deck })); st.kept = JSON.stringify(st.edit); st.note = ''; st.filter = 'In your deck'; st.view = 'build'; draw(); scrollTo(0, 0); },
  trim() { const d = st.edit.deck; for (const [n, k] of extras(d)) for (let i = 0; i < k; i++) { const l = C[n].t === 'familiar' ? d.familiars : d.spells; l.splice(l.lastIndexOf(n), 1); } st.note = ''; draw(); },
  pickhero(h) { st.edit.deck.hero = h; draw(); },
  hero(h) { openCard({ n: h }); },
  read(n) { openCard({ n }); },
  fill() { st.edit.deck = starter(st.edit.deck.hero); st.filter = 'In your deck'; draw(); },
  empty() { st.edit.deck.spells = []; st.edit.deck.familiars = []; st.filter = 'All'; draw(); },
  filter(f) { st.filter = f; draw(); const e = $('.stick'), y = e.nextElementSibling ? e.offsetTop : 0; if (scrollY > y) scrollTo(0, y); },
  leavedeck() { if (JSON.stringify(st.edit) === st.kept) return act.home(); open(() => `<h2>Leave without saving?</h2><p>You’ve changed this deck since you last saved it.</p><div class="bb">${btn('Save it', 'savego', { cls: 'main' })}${btn('Keep working on it', 'close')}${btn('Leave it', 'home')}</div>`, 'leave'); },
  savego() { act.savedeck(); act.home(); },
  more(n) { const d = st.edit.deck; (C[n].t === 'familiar' ? d.familiars : d.spells).push(n); st.note = ''; draw(); },
  less(n) { const d = st.edit.deck, l = C[n].t === 'familiar' ? d.familiars : d.spells; l.splice(l.lastIndexOf(n), 1); st.note = ''; draw(); },
  savedeck() { const e = st.edit; e.name = e.name.trim() || 'My deck'; st.mine = [...st.mine.filter((x) => x.id !== e.id), JSON.parse(JSON.stringify(e))]; store.set('decks', st.mine); if (!deckProblems(e.deck).length) act.deck(e.id); st.kept = JSON.stringify(e); st.note = 'Saved in this browser.'; draw(); },
  deldeck() { open(() => `<h2>Delete ${esc(st.edit.name)}?</h2><p>You can’t undo this.</p><div class="bb">${btn('Keep it', 'close', { cls: 'main' })}${btn('Delete it', 'reallydel')}</div>`, 'leave'); },
  reallydel() { shut(); st.mine = st.mine.filter((x) => x.id !== st.edit.id); store.set('decks', st.mine); act.home(); },
};
async function seat(n) {
  st.key = secret(); let bad; try { bad = await st.table.claim(st.code, n, st.key); } catch { bad = 'This page can’t save moves for you. If it’s shared with you, ask the owner for editing access.'; }
  st.busy = ''; if (bad) { st.note = bad; return draw(); } st.view = 'waiting'; startNet(n); draw();
}
addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b || (!app.contains(b) && !sheet.contains(b))) return;
  if (b.getAttribute('aria-disabled') === 'true') { shake(b); return; }
  if (st.kind === 'lesson' && app.classList.contains('watch') && app.contains(b) && !['menu', 'undo', 'leave'].includes(b.dataset.a.split(':')[0])) return;      // still showing the last move
  if (st.kind === 'lesson' && st.view === 'table' && app.contains(b) && !['help', 'leave', 'showover', 'pile', 'speed', 'menu', 'happened', 'undo', 'hero'].includes(b.dataset.a.split(':')[0]) && !st.match.keys.includes(b.dataset.k) && !(b.dataset.a === 'go' && st.match.keys.includes('go')) && !(!st.match.talking && [...st.u.pay, ...st.u.bind].some((i) => ['hd' + i, 'pay:' + i].includes(b.dataset.k)))) { rec.miss(st.match); if (st.match.own) { st.match.help(); shake($(`[data-k="${CSS.escape(b.dataset.k)}"]`)); return; } st.note = st.match.talking ? 'Read this first, then press the button.' : 'Not that one yet. Tap what’s glowing.'; draw(); shake($(`[data-k="${CSS.escape(b.dataset.k)}"]`)); return; }
  const i = b.dataset.a.indexOf(':'), k = i < 0 ? b.dataset.a : b.dataset.a.slice(0, i); act[k]?.(i < 0 ? undefined : b.dataset.a.slice(i + 1));
});
addEventListener('input', (e) => { const v = e.target.value; if (e.target.id === 'name') { st.name = v; store.set('name', v); } if (e.target.id === 'code') st.code = v; if (e.target.id === 'dname') st.edit.name = v; });

// Drag a card out of your hand to play it. Dropping it on a ward spot or a familiar picks that too.
let drag = null, dropped = 0;
app.addEventListener('pointerdown', (e) => { const c = e.target.closest('.hand .card.lit'); if (c && e.pointerType === 'mouse' && e.button === 0) drag = { k: c.dataset.k, x: e.clientX, y: e.clientY, e: null }; });
addEventListener('pointermove', (e) => {
  if (!drag || drag.aimed) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.e) { if (Math.hypot(dx, dy) < 9) return; const c = $(`[data-k="${CSS.escape(drag.k)}"]`); if (!c) { drag = null; return; } const r = c.getBoundingClientRect(); drag.e = c.cloneNode(true); drag.e.removeAttribute('data-m'); drag.e.removeAttribute('data-k'); drag.e.classList.add('dragged'); Object.assign(drag.e.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.append(drag.e); c.classList.add('lifted'); drag.top = r.top; }
  // A card that needs a target goes back to your hand once you've pulled it out, and the magic line follows the mouse instead.
  const t = card(st.match.g.S, Number(drag.k.slice(2))).t, id = Number(drag.k.slice(2)), aims = ['ward', 'charm'];
  if ((aims.includes(t) || (t === 'hex' && phase() !== 'act')) && e.clientY < drag.top - 12) { const k = drag.k; drag.e.remove(); drag = null; const c = $(`[data-k="${CSS.escape(k)}"]`, app); c?.classList.remove('lifted'); if (st.u.c !== id) c?.click(); if (aims.includes(phase()) && st.u.c === id) drag = { aimed: true }; else dropped = performance.now(); return; }
  drag.e.style.translate = `${dx}px ${dy}px`; drag.e.style.rotate = Math.max(-8, Math.min(8, e.movementX)) + 'deg'; drag.e.classList.toggle('go', e.clientY < drag.top - 12);
});
addEventListener('pointerup', (e) => {
  const d = drag; drag = null;
  if (d?.aimed) { const t = document.elementFromPoint(e.clientX, e.clientY), to = t?.closest('.slot.lit') || t?.closest('.unit.lit'); if (to && ['ward', 'charm'].includes(phase())) to.click(); else if (t?.closest('.hand') && st.u.mode) act.back(); dropped = performance.now(); return; }      // let go over the table and it stays picked
  if (!d?.e) return; dropped = performance.now(); const q = (s) => $(s, app), was = q(`[data-k="${CSS.escape(d.k)}"]`), go = e.clientY < d.top - 12; was?.classList.remove('lifted'); d.e.remove();
  if (!go || !was) { was?.animate([{ translate: `${e.clientX - d.x}px ${e.clientY - d.y}px` }, { translate: '0 0' }], motion.off ? 0 : 200); return; }
  dropped = 0; was.click(); const t = document.elementFromPoint(e.clientX, e.clientY), to = t?.closest('.slot.lit') || t?.closest('.unit.lit');
  if (to && ['ward', 'charm'].includes(phase())) to.click();
  if (['chalk', 'cast'].includes(phase()) && !q('.do [data-k^="pay:"]')) q('.do [data-k=go]:not([aria-disabled=true])')?.click();
});
addEventListener('pointercancel', () => { if (!drag) return; const e = drag.e; drag = null; if (e) { e.remove(); draw(); } });      // the browser sends this whenever a finger starts to scroll, so don't redraw unless a card was being dragged
addEventListener('click', (e) => { if (performance.now() - dropped < 60) { e.stopPropagation(); e.preventDefault(); } }, true);

// A new version of the page reloads it. This carries the game and any half-built deck across.
let hotSave = null;
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ view: st.view, match: st.match && st.kind !== 'lesson' && !st.match.over ? saved() : null, edit: st.edit, code: st.code, name: st.name }));
function boot(d = {}) {
  setSound(store.get('sound', true));
  const j = /^#join-([a-z0-9]{6})$/i.exec(location.hash); const fits = (x) => x?.me?.mine?.[0]?.v === VERSION; hotSave = fits(d.match) ? d.match : null;
  if (!fits(store.get('match', null))) store.set('match', null);      // a game from before a rules change can't be finished
  if (d.name) st.name = d.name;
  if (hotSave && ['table', 'coin', 'waiting'].includes(d.view)) return resume();
  if (d.view === 'build' && d.edit) { st.edit = { ...d.edit, deck: upToDate(d.edit.deck) }; st.view = 'build'; return draw(); }
  if (['#learn', '#basics'].includes(location.hash)) return startLesson('fundamentals');
  if (location.hash === '#story') return act.story('intro');
  if (location.hash === '#how-to-play') { st.view = 'learn'; return draw(); }
  if (j) { st.code = j[1].toLowerCase(); return store.get('match', null)?.code === st.code ? resume() : act.online(); }
  draw();
}
motion.use({ level: store.get('motion', null), esc, sound: play, face: (n) => face(n), type: (n) => C[n].t, mini: (n, fam) => `<div class="mini">${n ? `<div class="mf" style="${skin(n)}"><b>${esc(n)}</b><span class="art">${ic(n)}</span></div>` : ''}<div class="mb ${fam ? 'fam' : ''} ${n ? '' : 'up'}"></div></div>` });
// Browsers can hang on to an old copy, and phones keep tabs open for days. On the start screen, look for a newer one and switch to it.
async function newer() {
  if (window.claude || st.view !== 'home' || !sheet.hidden) return;
  try {
    const t = await (await fetch('build.js', { cache: 'no-store' })).text(), v = /'(.+?)'/.exec(t)?.[1]; if (!v || v === BUILD || sessionStorage.getItem('grudge.tried') === v) return;
    sessionStorage.setItem('grudge.tried', v); const here = new URL('.', location.href).href;
    await Promise.allSettled([location.pathname, ...performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith(here))].map((u) => fetch(u, { cache: 'reload' })));
    if (st.view === 'home') location.reload();
  } catch { /* offline, or no such file: carry on with this one */ }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) rec.flush(); else newer(); }); addEventListener('pagehide', () => rec.flush()); rec.start(); addEventListener('pageshow', (e) => { if (e.persisted) newer(); });
if (hot?.ready) hot.ready((d) => boot(d || {})); else { boot(); newer(); }
