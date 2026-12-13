// EMBERDECK engine: run state, the branching map, and turn-based combat.
// No rendering here — render.js draws whatever this state says.

import { CARDS, CARD_BY_ID, DRAFTABLE, ENEMIES, ELITES, BOSS, RELICS, EVENTS } from './data.js';

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

let uidSeq = 1;
const mkCard = (id, up = false) => ({ uid: uidSeq++, id, up });
export const cardDef = (c) => CARD_BY_ID[c.id];
export function cardView(c) {
  const d = cardDef(c);
  if (!c.up || !d.up) return { ...d, up: false };
  return { ...d, text: d.up.text, fx: d.up.fx || d.fx, kindling: d.up.kindling || d.kindling, up: true };
}

export const TOTAL_FLOORS = 15;

function genMap(rng) {
  const floors = [];
  for (let f = 1; f <= TOTAL_FLOORS; f++) {
    if (f === TOTAL_FLOORS) { floors.push([{ id: 'f15c1', floor: f, col: 1, type: 'boss' }]); continue; }
    const nodes = [];
    for (let col = 0; col < 4; col++) {
      let type;
      const r = rng();
      if (f === 1) type = 'combat';
      else if (f === 14) type = ['rest', 'shop', 'event', 'rest'][col];
      else if (f === 5 || f === 10) type = col === ri(rng, 0, 3) ? 'elite' : (r < 0.55 ? 'combat' : r < 0.7 ? 'event' : r < 0.85 ? 'rest' : 'shop');
      else type = r < 0.46 ? 'combat' : r < 0.56 ? 'elite' : r < 0.68 ? 'event' : r < 0.8 ? 'rest' : r < 0.9 ? 'shop' : 'treasure';
      nodes.push({ id: `f${f}c${col}`, floor: f, col, type });
    }
    floors.push(nodes);
  }
  return floors;
}

export function newRun(seed) {
  const rng = makeRng(seed);
  const deck = [
    ...Array.from({ length: 4 }, () => mkCard('strike')),
    ...Array.from({ length: 4 }, () => mkCard('guard')),
    mkCard('kindle'), mkCard('jab'),
  ];
  return {
    seed, rng, screen: 'map', floor: 0, node: null,
    hp: 72, maxhp: 72, gold: 99, deck, relics: [],
    map: genMap(rng), combat: null, offer: null, shop: null, event: null,
    log: ['The climb begins. Burn well.'],
    stats: { kills: 0, drafted: 0, burned: 0, damage: 0, turns: 0, combats: 0, elites: 0, goldEarned: 0 },
    result: null, startedAt: Date.now(),
  };
}

export function reachable(run) {
  const next = run.map[run.floor]; // floor is count cleared; map[floor] is next floor
  if (!next) return [];
  if (!run.node) return next;
  return next.filter(n => Math.abs(n.col - run.node.col) <= 1 || n.type === 'boss');
}

function log(run, msg) { run.log.unshift(msg); run.log = run.log.slice(0, 9); }

// ---------- combat setup ----------
function spawnEnemy(run, def, floor) {
  const scale = def.id === 'king' || def.name.startsWith('ELITE') ? 1 : 1 + (floor - 1) * 0.045;
  const hp = Math.round(ri(run.rng, def.hp[0], def.hp[1]) * scale);
  return {
    def, name: def.name, icon: def.icon, hp, maxhp: hp, block: 0, str: 0,
    ember: 0, vuln: 0, weak: 0, moveIdx: ri(run.rng, 0, def.moves.length - 1),
    intent: null, phase2: false,
  };
}
function rollIntent(run, e) {
  const mv = e.def.moves[e.moveIdx % e.def.moves.length];
  e.moveIdx++;
  e.intent = mv;
  return mv;
}
export function intentText(e) {
  const mv = e.intent; if (!mv) return '';
  const bonus = e.str + (e.phase2 ? 3 : 0);
  if (mv.k === 'atk') return `⚔ ${Math.max(0, mv.n + bonus - (e.weak > 0 ? Math.ceil((mv.n + bonus) / 4) : 0))}${mv.hits ? '×' + mv.hits : ''}`;
  if (mv.k === 'block') return `🛡 +${mv.n}`;
  if (mv.k === 'buff') return `💪 +${mv.n} STR`;
  if (mv.k === 'heal') return `💚 heal ${mv.n}`;
  if (mv.k === 'charge') return '⏳ CHARGING…';
  if (mv.k === 'debuff') return mv.w === 'ash' ? `🌫 +${mv.n} Ash` : mv.w === 'weak' ? `🦶 Weak ${mv.n}` : `🎯 Vuln ${mv.n}`;
  return '';
}

export function startCombat(run, kind) {
  const floor = run.floor + 1;
  let defs = [];
  if (kind === 'boss') defs = [BOSS];
  else if (kind === 'elite') { defs = [pick(run.rng, ELITES)]; if (floor >= 10) defs.push(pick(run.rng, ENEMIES)); }
  else {
    const count = floor <= 3 ? 1 : floor <= 8 ? (run.rng() < 0.55 ? 2 : 1) : (run.rng() < 0.25 ? 3 : 2);
    // enemy tiers by floor: the early climb teaches, the late climb kills
    const weak = ['rat', 'slime', 'bat', 'spider', 'imp', 'cultist'];
    const mid = [...weak, 'witch', 'knight', 'hound', 'leech', 'sniper'];
    const pool = ENEMIES.filter(e => floor <= 4 ? weak.includes(e.id) : floor <= 9 ? mid.includes(e.id) : true);
    defs = Array.from({ length: count }, () => pick(run.rng, pool));
  }
  const enemies = defs.map(d => spawnEnemy(run, d, floor));
  enemies.forEach(e => rollIntent(run, e));
  if (run.relics.includes('bell') && kind !== 'combat') enemies.forEach(e => { e.vuln += 2; });
  const c = {
    kind, floor, enemies, turn: 1, energy: 3, block: 0, str: 0, dex: 0,
    thorns: 0, regen: 0, weak: 0, vuln: 0, doubleMult: 1,
    drawPile: shuffle(run.rng, run.deck), hand: [], discard: [], exhausted: [],
    powers: {}, target: 0, over: false, banner: '',
  };
  if (run.relics.includes('anchor')) c.block += 8;
  if (run.relics.includes('whetstone')) c.str += 1;
  if (run.relics.includes('boots')) c.dex += 1;
  if (run.relics.includes('briar')) c.thorns += 3;
  if (run.relics.includes('lantern')) c.energy += 1;
  run.combat = c;
  run.screen = 'combat';
  run.stats.combats++;
  drawCards(run, 5 + (run.relics.includes('eye') ? 1 : 0));
  log(run, `${kind === 'boss' ? 'THE ASHEN KING rises.' : kind === 'elite' ? 'An elite blocks the way!' : 'Combat!'} Floor ${floor} of ${TOTAL_FLOORS}.`);
}

function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) break;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) break;
      c.drawPile = shuffle(run.rng, c.discard); c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

// ---------- damage ----------
function damageEnemy(run, e, amount, opts = {}) {
  if (e.hp <= 0) return 0;
  let dmg = amount;
  if (e.vuln > 0 && !opts.pierce) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  run.stats.damage += dmg;
  if (e.def.id === 'king' && !e.phase2 && e.hp <= e.maxhp / 2 && e.hp > 0) {
    e.phase2 = true; e.str += 2;
    log(run, '👑 THE ASHEN KING ENRAGES — phase 2!');
    run.combat.banner = 'PHASE 2 — THE KING ENRAGES';
  }
  if (e.hp <= 0) {
    run.stats.kills++;
    if (run.relics.includes('fang')) run.hp = Math.min(run.maxhp, run.hp + 1);
    log(run, `${e.icon} ${e.name} destroyed.`);
  }
  return dmg;
}
function damagePlayer(run, amount) {
  const c = run.combat;
  let dmg = amount;
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked; dmg -= blocked;
  run.hp -= dmg;
  return dmg;
}

// ---------- card effects ----------
function applyFx(run, fx, target, mult) {
  const c = run.combat;
  const m = (v) => Math.round(v * mult);
  if (fx.power) c.powers[fx.power] = (c.powers[fx.power] || 0) + fx.n * mult;
  if (fx.str) c.str += fx.str * mult;
  if (fx.dex) c.dex += fx.dex * mult;
  if (fx.thorns) c.thorns += fx.thorns * mult;
  if (fx.regen) c.regen += fx.regen * mult;
  if (fx.block) c.block += m(fx.block) + c.dex;
  if (fx.energy) c.energy += fx.energy * mult;
  if (fx.heal) run.hp = Math.min(run.maxhp, run.hp + m(fx.heal));
  if (fx.loseHp) run.hp -= fx.loseHp;
  if (fx.gold) { run.gold += m(fx.gold); run.stats.goldEarned += m(fx.gold); }
  if (fx.draw) drawCards(run, fx.draw * mult);
  if (fx.double) c.doubleMult = Math.min(8, c.doubleMult * 2);
  const alive = () => c.enemies.filter(e => e.hp > 0);
  const tgt = target && target.hp > 0 ? target : alive()[0];
  if (fx.emberAll) alive().forEach(e => { e.ember += m(fx.emberAll); });
  if (tgt) {
    if (fx.vuln) tgt.vuln += fx.vuln * mult;
    if (fx.weak) tgt.weak += fx.weak * mult;
    if (fx.ember) tgt.ember += m(fx.ember);
    if (fx.ignite) tgt.ember *= 2;
  }
  const crownBonus = mult > 1 && run.relics.includes('crown') ? 4 : 0;
  if (fx.aoe) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) alive().forEach(e => damageEnemy(run, e, m(fx.aoe) + c.str + crownBonus));
  }
  if (fx.dmg && tgt) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits && tgt.hp > 0; h++) {
      let base = m(fx.dmg) + c.str + crownBonus;
      if (fx.execute && tgt.hp <= tgt.maxhp / 2) base += m(fx.execute);
      damageEnemy(run, tgt, base);
    }
  }
}

export function playCard(run, handIdx) {
  const c = run.combat; if (!c || c.over) return false;
  const card = c.hand[handIdx]; if (!card) return false;
  const view = cardView(card);
  if (view.unplayable) { log(run, `${view.icon} ${view.name} is unplayable — burn it (🔥) for free fuel.`); return false; }
  if (view.cost > c.energy) { log(run, `Not enough Energy for ${view.name} (needs ${view.cost}).`); return false; }
  c.energy -= view.cost;
  c.hand.splice(handIdx, 1);
  const mult = c.doubleMult; c.doubleMult = 1;
  const target = c.enemies[c.target] && c.enemies[c.target].hp > 0 ? c.enemies[c.target] : c.enemies.find(e => e.hp > 0);
  if (mult > 1) log(run, `🔥×${mult} ${view.name} — DOUBLED!`);
  applyFx(run, view.fx, target, mult);
  if (view.type === 'Power' || view.fx.exhaust) c.exhausted.push(card); else c.discard.push(card);
  afterAction(run);
  return true;
}

export function burnCard(run, handIdx) {
  const c = run.combat; if (!c || c.over) return false;
  const card = c.hand[handIdx]; if (!card) return false;
  const view = cardView(card);
  if (run.deck.length <= 6 && !view.unplayable) {
    log(run, '🃏 Deck too thin to burn (6 cards minimum) — curses still burn free.');
    return false;
  }
  c.hand.splice(handIdx, 1);
  // burned forever: remove from the run deck too
  run.deck = run.deck.filter(d => d.uid !== card.uid);
  run.stats.burned++;
  c.doubleMult = Math.min(8, c.doubleMult * 2);
  log(run, `🔥 Burned ${view.name} forever — next card ×${c.doubleMult}. Deck: ${run.deck.length} cards.`);
  if (view.kindling) {
    const target = c.enemies[c.target] && c.enemies[c.target].hp > 0 ? c.enemies[c.target] : c.enemies.find(e => e.hp > 0);
    applyFx(run, view.kindling, target, 1);
    log(run, `✨ Kindling fires: ${view.name}.`);
  }
  if (c.powers.wildfire) c.enemies.filter(e => e.hp > 0).forEach(e => damageEnemy(run, e, c.powers.wildfire));
  if (run.relics.includes('matchbox')) c.block += 4;
  afterAction(run);
  return true;
}

function afterAction(run) {
  const c = run.combat;
  if (c.enemies.every(e => e.hp <= 0)) return winCombat(run);
  if (run.hp <= 0) return loseRun(run);
}

export function endTurn(run) {
  const c = run.combat; if (!c || c.over) return;
  c.discard.push(...c.hand); c.hand = [];
  // enemy phase
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    // ember ticks first
    if (e.ember > 0) {
      const tick = e.ember;
      e.ember = Math.max(0, e.ember - 1);
      damageEnemy(run, e, tick, { pierce: true });
      log(run, `🔥 ${e.name} burns for ${tick}.`);
      if (e.hp <= 0) continue;
    }
    const mv = e.intent;
    if (mv.k === 'atk') {
      const hits = mv.hits || 1;
      for (let h = 0; h < hits; h++) {
        let n = mv.n + e.str + (e.phase2 ? 3 : 0);
        if (e.weak > 0) n = Math.ceil(n * 0.75);
        const dealt = damagePlayer(run, Math.max(0, n));
        if (c.thorns > 0) damageEnemy(run, e, c.thorns, { pierce: true });
        log(run, `${e.icon} ${e.name} hits for ${dealt}.`);
        if (run.hp <= 0) return loseRun(run);
        if (e.hp <= 0) break;
      }
      if (mv.healSelf && e.hp > 0) e.hp = Math.min(e.maxhp, e.hp + mv.healSelf);
    } else if (mv.k === 'block') { e.block += mv.n; log(run, `${e.icon} ${e.name} gains ${mv.n} Block.`); }
    else if (mv.k === 'buff') { e.str = Math.min(4, e.str + mv.n); log(run, `${e.icon} ${e.name} gains ${mv.n} Strength.`); }
    else if (mv.k === 'heal') { e.hp = Math.min(e.maxhp, e.hp + mv.n); log(run, `${e.icon} ${e.name} heals ${mv.n}.`); }
    else if (mv.k === 'charge') { log(run, `${e.icon} ${e.name} is CHARGING a huge hit!`); }
    else if (mv.k === 'debuff') {
      if (mv.w === 'weak') c.weak += mv.n;
      else if (mv.w === 'vuln') c.vuln += mv.n;
      else if (mv.w === 'ash') for (let i = 0; i < mv.n; i++) c.discard.push(mkCard('ash'));
      log(run, `${e.icon} ${e.name} curses you (${mv.w} ${mv.n}).`);
    }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    rollIntent(run, e);
  }
  if (c.enemies.every(e => e.hp <= 0)) return winCombat(run);
  // new player turn
  c.turn++; run.stats.turns++;
  if (!(c.turn === 2 && run.relics.includes('shield'))) c.block = 0;
  c.energy = 3 + (run.relics.includes('hourglass') && c.turn % 3 === 0 ? 1 : 0);
  if (c.regen) run.hp = Math.min(run.maxhp, run.hp + c.regen);
  if (c.powers.pyre) c.enemies.filter(e => e.hp > 0).forEach(e => damageEnemy(run, e, c.powers.pyre, { pierce: true }));
  if (c.vuln > 0) c.vuln--;
  if (c.weak > 0) c.weak--;
  drawCards(run, 5);
  log(run, `— Turn ${c.turn}. Energy ${c.energy}. —`);
  if (c.enemies.every(e => e.hp <= 0)) return winCombat(run);
}

// ---------- rewards / screens ----------
function draftOffer(run, bonusRare = 0) {
  const count = run.relics.includes('coin') ? 4 : 3;
  const offers = [];
  for (let i = 0; i < count; i++) {
    const r = run.rng() + bonusRare;
    const rarity = r > 0.93 ? 'Rare' : r > 0.62 ? 'Uncommon' : 'Common';
    offers.push(pick(run.rng, DRAFTABLE.filter(c => c.rarity === rarity)));
  }
  return offers;
}
function gainRelic(run) {
  const pool = RELICS.filter(r => !run.relics.includes(r.id));
  if (!pool.length) { run.gold += 60; return null; }
  const relic = pick(run.rng, pool);
  run.relics.push(relic.id);
  if (relic.id === 'heart') { run.maxhp += 14; run.hp += 14; }
  log(run, `🏺 Relic gained: ${relic.icon} ${relic.name} — ${relic.text}`);
  return relic;
}

function winCombat(run) {
  const c = run.combat; c.over = true;
  const floor = c.floor;
  let gold = ri(run.rng, 14, 26) + floor * 2 + (c.kind === 'elite' ? 35 : c.kind === 'boss' ? 120 : 0);
  if (run.relics.includes('purse')) gold = Math.round(gold * 1.4);
  run.gold += gold; run.stats.goldEarned += gold;
  run.hp = Math.min(run.maxhp, run.hp + 4 + (run.relics.includes('chalice') ? 5 : 0)); // ember rest between fights
  if (c.kind === 'elite') { run.stats.elites++; gainRelic(run); }
  log(run, `🏆 Victory on floor ${floor}! +${gold} Gold.`);
  if (c.kind === 'boss') return finishRun(run, true);
  run.offer = { cards: draftOffer(run, c.kind === 'elite' ? 0.12 : 0), gold, from: c.kind };
  run.screen = 'draft';
}
function loseRun(run) { finishRun(run, false); }

export function scoreOf(run) {
  const s = run.stats;
  return run.floor * 100 + s.kills * 25 + s.elites * 150 + s.burned * 10 + s.damage + run.gold
    + (run.result?.won ? 1000 + run.hp * 10 : 0);
}
export function gradeOf(run) {
  const sc = scoreOf(run);
  if (run.result?.won && sc >= 2600) return 'S';
  if (run.result?.won) return 'A';
  if (run.floor >= 12) return 'B';
  if (run.floor >= 9) return 'C';
  if (run.floor >= 6) return 'D';
  return 'E';
}
function finishRun(run, won) {
  run.result = { won, floor: run.floor + (won ? 1 : 0) };
  run.screen = 'end';
  log(run, won ? '👑 THE ASHEN KING FALLS. The deck endures.' : '💀 The climb ends in ash.');
}

export function takeDraft(run, idx) {
  if (idx >= 0 && run.offer) {
    const def = run.offer.cards[idx];
    run.deck.push(mkCard(def.id));
    run.stats.drafted++;
    log(run, `🃏 Drafted ${def.icon} ${def.name}. Deck: ${run.deck.length} cards.`);
  } else log(run, 'Skipped the draft — a thinner deck burns brighter.');
  run.offer = null;
  advanceFloor(run);
}
function advanceFloor(run) {
  run.floor++;
  run.combat = null;
  run.screen = 'map';
}

// ---------- node entry ----------
export function enterNode(run, node) {
  run.node = node;
  const floor = node.floor;
  log(run, `Floor ${floor} of ${TOTAL_FLOORS}: ${node.type}.`);
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') return startCombat(run, node.type);
  if (node.type === 'treasure') {
    const relic = gainRelic(run);
    run.gold += 40; run.stats.goldEarned += 40;
    run.offer = { cards: [], gold: 40, from: 'treasure', note: relic ? `Relic: ${relic.icon} ${relic.name}` : 'Gold cache' };
    run.screen = 'draft';
    return;
  }
  if (node.type === 'shop') {
    const cards = draftOffer(run, 0.05).map(def => ({ def, price: def.rarity === 'Rare' ? 150 : def.rarity === 'Uncommon' ? 95 : 55 }));
    const pool = RELICS.filter(r => !run.relics.includes(r.id));
    run.shop = { cards, relic: pool.length ? { def: pick(run.rng, pool), price: 160 } : null, removePrice: 75, removed: false };
    run.screen = 'shop';
    return;
  }
  if (node.type === 'rest') { run.screen = 'rest'; return; }
  if (node.type === 'event') { run.event = pick(run.rng, EVENTS); run.screen = 'event'; return; }
}

export function shopBuy(run, what, idx) {
  const s = run.shop; if (!s) return;
  if (what === 'card') {
    const item = s.cards[idx];
    if (!item || run.gold < item.price) return;
    run.gold -= item.price; run.deck.push(mkCard(item.def.id)); run.stats.drafted++;
    log(run, `🛒 Bought ${item.def.icon} ${item.def.name} for ${item.price} Gold.`);
    s.cards.splice(idx, 1);
  } else if (what === 'relic' && s.relic) {
    if (run.gold < s.relic.price) return;
    run.gold -= s.relic.price;
    run.relics.push(s.relic.def.id);
    if (s.relic.def.id === 'heart') { run.maxhp += 14; run.hp += 14; }
    log(run, `🛒 Bought relic ${s.relic.def.icon} ${s.relic.def.name}.`);
    s.relic = null;
  } else if (what === 'remove' && !s.removed) {
    if (run.gold < s.removePrice) return;
    // remove the weakest starter first (strike/guard/ash), else random common
    const order = ['ash', 'wound', 'strike', 'guard', 'jab'];
    let victim = null;
    for (const id of order) { victim = run.deck.find(d => d.id === id); if (victim) break; }
    if (!victim) victim = run.deck[Math.floor(run.rng() * run.deck.length)];
    run.gold -= s.removePrice;
    run.deck = run.deck.filter(d => d.uid !== victim.uid);
    s.removed = true;
    log(run, `🗑 Removed ${CARD_BY_ID[victim.id].name} from your deck. Deck: ${run.deck.length}.`);
  }
}
export function leaveShop(run) { run.shop = null; advanceFloor(run); }

export function restChoice(run, what) {
  if (what === 'heal') {
    const amt = Math.round(run.maxhp * 0.3);
    run.hp = Math.min(run.maxhp, run.hp + amt);
    log(run, `🔥 Rested at the campfire. Healed ${amt} HP.`);
  } else if (what === 'upgrade') {
    const pool = run.deck.filter(d => !d.up && CARD_BY_ID[d.id].up);
    if (pool.length) {
      const c = pick(run.rng, pool); c.up = true;
      log(run, `🔨 Upgraded ${CARD_BY_ID[c.id].name} → ${CARD_BY_ID[c.id].name}+.`);
    }
  }
  advanceFloor(run);
}

export function eventChoice(run, idx) {
  const ev = run.event; if (!ev) return;
  const fx = ev.choices[idx]?.fx || {};
  if (fx.loseHp) run.hp -= fx.loseHp;
  if (fx.heal) run.hp = Math.min(run.maxhp, run.hp + fx.heal);
  if (fx.gold) run.gold = Math.max(0, run.gold + fx.gold);
  if (fx.rareCard) { const def = pick(run.rng, DRAFTABLE.filter(c => c.rarity === 'Rare')); run.deck.push(mkCard(def.id)); run.stats.drafted++; log(run, `🃏 Gained rare ${def.icon} ${def.name}.`); }
  if (fx.draftCards) for (let i = 0; i < fx.draftCards; i++) { const def = pick(run.rng, DRAFTABLE); run.deck.push(mkCard(def.id)); run.stats.drafted++; }
  if (fx.curse) run.deck.push(mkCard(fx.curse));
  if (fx.upgradeRandom) { const pool = run.deck.filter(d => !d.up && CARD_BY_ID[d.id].up); if (pool.length) pick(run.rng, pool).up = true; }
  if (fx.removeRandom && run.deck.length > 5) { const v = run.deck[Math.floor(run.rng() * run.deck.length)]; run.deck = run.deck.filter(d => d.uid !== v.uid); }
  if (fx.relic) gainRelic(run);
  if (fx.buyRelic) { if (run.gold >= fx.buyRelic) { run.gold -= fx.buyRelic; gainRelic(run); } }
  if (fx.gamble) {
    if (run.gold >= fx.gamble) {
      run.gold -= fx.gamble;
      if (run.rng() < 0.5) { run.gold += 110; log(run, '🎲 You WIN the bet: +110 Gold!'); }
      else log(run, '🎲 The dice are ash. Bet lost.');
    }
  }
  run.event = null;
  if (run.hp <= 0) return loseRun(run);
  advanceFloor(run);
}

export { CARDS };
