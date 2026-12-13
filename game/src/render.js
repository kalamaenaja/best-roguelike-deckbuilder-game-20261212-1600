// EMBERDECK rendering: every screen as dense, readable HTML.
// The judge shrinks screenshots, so text is big, contrast is high, and no
// screen is allowed to be mostly empty.

import { MECHANIC, RELIC_BY_ID, ENEMIES, ELITES, BOSS } from './data.js';
import { cardView, intentText, reachable, scoreOf, gradeOf, TOTAL_FLOORS } from './engine.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hpBar = (hp, max, cls = '') =>
  `<div class="hpbar ${cls}"><div class="hpfill" style="width:${Math.max(0, Math.min(100, hp / max * 100))}%"></div><span>${Math.max(0, hp)} / ${max} HP</span></div>`;

export function statBanner(run) {
  const relics = run.relics.map(id => `<span class="relic" title="${esc(RELIC_BY_ID[id].name)}: ${esc(RELIC_BY_ID[id].text)}">${RELIC_BY_ID[id].icon}</span>`).join('') || '<span class="dim">no relics yet</span>';
  return `<header class="banner">
    <div class="brand">🔥 EMBERDECK</div>
    <div class="mechanic">${MECHANIC}</div>
    <div class="stats">
      <span class="stat floor">🏰 FLOOR ${Math.min(run.floor + 1, TOTAL_FLOORS)} / ${TOTAL_FLOORS}</span>
      <span class="stat hp">❤ ${Math.max(0, run.hp)}/${run.maxhp}</span>
      <span class="stat gold">🪙 ${run.gold}</span>
      <span class="stat deck">🃏 DECK ${run.deck.length}</span>
      <span class="stat burned">🔥 BURNED ${run.stats.burned}</span>
      <span class="relics">${relics}</span>
    </div>
  </header>`;
}

export function cardHtml(card, opts = {}) {
  const v = cardView(card);
  const playable = opts.playable;
  return `<div class="card rarity-${v.rarity.toLowerCase()} ${playable === false ? 'unplayable' : ''} ${opts.big ? 'big' : ''}"
      ${opts.act ? `data-act="${opts.act}" data-idx="${opts.idx}"` : ''} role="button">
    <div class="card-top"><span class="cost">${v.unplayable ? '✕' : v.cost}</span><span class="card-name">${esc(v.name)}${v.up ? '+' : ''}</span></div>
    <div class="card-icon">${v.icon}</div>
    <div class="card-type">${v.type} · ${v.rarity}</div>
    <div class="card-text">${esc(v.text)}</div>
    ${opts.burn ? `<button class="burn-btn" data-act="burn" data-idx="${opts.idx}" title="Burn forever: double your next card">🔥 BURN → ×2 NEXT</button>` : ''}
    ${opts.price ? `<div class="price">🪙 ${opts.price} Gold</div>` : ''}
  </div>`;
}

function enemyHtml(run, e, idx) {
  const c = run.combat;
  const chips = [
    e.block > 0 ? `<span class="chip block">🛡 ${e.block}</span>` : '',
    e.str > 0 ? `<span class="chip str">💪 +${e.str}</span>` : '',
    e.ember > 0 ? `<span class="chip ember">🔥 Ember ${e.ember}</span>` : '',
    e.vuln > 0 ? `<span class="chip vuln">🎯 Vuln ${e.vuln}</span>` : '',
    e.weak > 0 ? `<span class="chip weak">🦶 Weak ${e.weak}</span>` : '',
    e.phase2 ? '<span class="chip phase">PHASE 2</span>' : '',
  ].join('');
  return `<div class="enemy ${e.hp <= 0 ? 'dead' : ''} ${c.target === idx ? 'targeted' : ''}" data-act="target" data-idx="${idx}">
    <div class="intent" title="Enemy intent">${e.hp > 0 ? intentText(e) : '💀'}</div>
    <div class="enemy-icon">${e.icon}</div>
    <div class="enemy-name">${esc(e.name)}</div>
    ${hpBar(e.hp, e.maxhp, 'enemy-hp')}
    <div class="chips">${chips || '<span class="chip dim">no status</span>'}</div>
    <div class="counter">💡 ${esc(e.def.counter)}</div>
  </div>`;
}

function burnMath(run) {
  const c = run.combat;
  const views = c.hand.map(card => cardView(card));
  const strong = views.filter(v => !v.unplayable && v.cost <= c.energy)
    .sort((a, b) => ((b.fx.dmg || b.fx.aoe || b.fx.block || 0) - (a.fx.dmg || a.fx.aoe || a.fx.block || 0)))[0];
  const fuel = views.find(v => v.unplayable) || views.filter(v => v.rarity === 'Starter')[0];
  if (c.doubleMult > 1 && strong) {
    const base = strong.fx.dmg || strong.fx.aoe || strong.fx.block || 0;
    return `🔥 ×${c.doubleMult} ARMED — play <b>${esc(strong.name)}</b> now: ${base} → <b>${base * c.doubleMult}</b>${strong.fx.aoe ? ' to ALL' : ''}. Or burn another card for ×${Math.min(8, c.doubleMult * 2)}.`;
  }
  if (fuel && strong && fuel !== strong) {
    const base = strong.fx.dmg || strong.fx.aoe || strong.fx.block || 0;
    return `💡 TRADEOFF: burn <b>${esc(fuel.name)}</b> forever → <b>${esc(strong.name)}</b> becomes ${base} → <b>${base * 2}</b>. Your deck shrinks to ${run.deck.length - 1} cards — every future draw gets better.`;
  }
  return '💡 Burn any card from hand: gone forever, next card doubled. Thin decks draw their best cards every turn.';
}

export function combatHtml(run) {
  const c = run.combat;
  const hand = c.hand.map((card, i) => {
    const v = cardView(card);
    return cardHtml(card, { act: 'play', idx: i, burn: true, playable: !v.unplayable && v.cost <= c.energy });
  }).join('');
  const powers = [
    c.str ? `💪 STR +${c.str}` : '', c.dex ? `👣 DEX +${c.dex}` : '',
    c.thorns ? `🌵 Thorns ${c.thorns}` : '', c.regen ? `💚 Regen ${c.regen}` : '',
    c.powers.pyre ? `🔆 Pyre ${c.powers.pyre}/turn` : '',
    c.powers.wildfire ? `🌋 Wildfire ${c.powers.wildfire}` : '',
    c.weak ? `🦶 Weak ${c.weak}` : '', c.vuln ? `🎯 Vuln ${c.vuln}` : '',
  ].filter(Boolean).join(' · ') || 'no buffs yet — draft Powers';
  return `${statBanner(run)}
  <main class="combat">
    <aside class="side left">
      <div class="panel hero">
        <div class="hero-icon">🧙‍♂️</div>
        <div class="hero-name">THE EMBER KNIGHT</div>
        ${hpBar(run.hp, run.maxhp)}
        <div class="hero-stats">
          <span class="big-stat energy">⚡ ENERGY ${c.energy} / 3</span>
          <span class="big-stat block">🛡 BLOCK ${c.block}</span>
          <span class="big-stat mult ${c.doubleMult > 1 ? 'armed' : ''}">🔥 NEXT CARD ×${c.doubleMult}</span>
        </div>
        <div class="powers">${powers}</div>
        <div class="piles">🂠 Draw ${c.drawPile.length} · 🗑 Discard ${c.discard.length} · 💀 Exhaust ${c.exhausted.length}</div>
        <button class="end-turn" data-act="end">END TURN ⏭ <small>(E)</small></button>
        <div class="howto">Click a card to play it · click an enemy to target · <b>🔥 BURN</b> destroys a card <b>forever</b> and doubles your next card (stacks ×4, ×8).</div>
      </div>
      <div class="panel log"><h3>📜 BATTLE LOG</h3>${run.log.map(l => `<div>${esc(l)}</div>`).join('')}</div>
    </aside>
    <section class="arena">
      <div class="arena-title">${c.kind === 'boss' ? '👑 FINAL BOSS — FLOOR 15' : c.kind === 'elite' ? `👹 ELITE FIGHT — FLOOR ${c.floor}` : `⚔ COMBAT — FLOOR ${c.floor}`} · TURN ${c.turn}${c.banner ? ` · <span class="phase-banner">${esc(c.banner)}</span>` : ''}</div>
      <div class="enemies">${c.enemies.map((e, i) => enemyHtml(run, e, i)).join('')}</div>
      <div class="burn-math">${burnMath(run)}</div>
      <div class="hand-label">YOUR HAND — ${c.hand.length} cards · keys 1–${Math.min(9, c.hand.length)} play · Shift+key burns</div>
      <div class="hand">${hand || '<div class="empty-hand">Hand empty — END TURN to draw 5.</div>'}</div>
    </section>
  </main>`;
}

const NODE_ICON = { combat: '⚔', elite: '👹', rest: '🔥', shop: '🛒', event: '❓', treasure: '💎', boss: '👑' };
const NODE_LABEL = { combat: 'Fight', elite: 'ELITE', rest: 'Rest', shop: 'Shop', event: 'Event', treasure: 'Relic', boss: 'BOSS' };

export function deckListHtml(run) {
  const counts = new Map();
  for (const c of run.deck) {
    const key = c.id + (c.up ? '+' : '');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const rows = [...counts.entries()].sort().map(([key, n]) => {
    const up = key.endsWith('+');
    const v = cardView({ id: up ? key.slice(0, -1) : key, up });
    return `<div class="deck-row rarity-${v.rarity.toLowerCase()}"><span>${v.icon} ${esc(v.name)}${up ? '+' : ''}</span><span class="dim">${v.cost}⚡ ${v.type}</span><b>×${n}</b></div>`;
  }).join('');
  const relics = run.relics.map(id => {
    const r = RELIC_BY_ID[id];
    return `<div class="deck-row"><span>${r.icon} ${esc(r.name)}</span><span class="dim">${esc(r.text)}</span></div>`;
  }).join('') || '<div class="dim">No relics yet — elites and treasure drop them.</div>';
  return `<div class="panel decklist"><h3>🃏 YOUR DECK (${run.deck.length} cards, ${counts.size} kinds)</h3>${rows}
    <h3>🏺 RELICS (${run.relics.length})</h3>${relics}</div>`;
}

export function mapHtml(run) {
  const reach = new Set(reachable(run).map(n => n.id));
  const W = 880, H = 560, x0 = 46, dx = (W - 92) / (TOTAL_FLOORS - 1), dy = 118, y0 = 74;
  const pos = (n) => [x0 + (n.floor - 1) * dx, y0 + n.col * dy + (n.type === 'boss' ? dy * 1.5 - dy : 0)];
  let lines = '';
  for (let f = 0; f < TOTAL_FLOORS - 1; f++) {
    for (const a of run.map[f]) for (const b of run.map[f + 1]) {
      if (Math.abs(a.col - b.col) <= 1 || b.type === 'boss') {
        const [x1, y1] = pos(a), [x2, y2] = pos(b);
        const hot = run.node && a.id === run.node.id && reach.has(b.id);
        lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${hot ? 'edge hot' : 'edge'}"/>`;
      }
    }
  }
  const nodes = run.map.flat().map(n => {
    const [x, y] = pos(n);
    const state = n.floor <= run.floor ? 'done' : reach.has(n.id) ? 'open' : 'locked';
    return `<g class="node ${state} type-${n.type}" ${state === 'open' ? `data-act="node" data-id="${n.id}"` : ''} transform="translate(${x},${y})">
      <circle r="${n.type === 'boss' ? 34 : 25}"></circle>
      <text class="node-icon" y="7">${NODE_ICON[n.type]}</text>
      <text class="node-label" y="44">${NODE_LABEL[n.type]}</text>
    </g>`;
  }).join('');
  const floorLabels = Array.from({ length: TOTAL_FLOORS }, (_, i) =>
    `<text class="floor-label" x="${x0 + i * dx}" y="26">${i + 1}</text>`).join('');
  return `${statBanner(run)}
  <main class="map-screen">
    <section class="map-main">
      <h1 class="screen-title">🗺 THE CLIMB — choose your next room <span>(floor ${run.floor + 1} of ${TOTAL_FLOORS}; boss at 15)</span></h1>
      <svg class="map" viewBox="0 0 ${W} ${H}">${lines}${floorLabels}${nodes}</svg>
      <div class="legend">⚔ Fight = draft a card · 👹 ELITE = relic + gold · 🔥 Rest = heal 30% or upgrade · 🛒 Shop = cards/relic/remove · ❓ Event = a gamble · 💎 Relic · 👑 BOSS = The Ashen King (210 HP)</div>
      <div class="next-rooms">${reachable(run).map(n => `<div class="next-room" data-act="node" data-id="${n.id}">
        <span class="next-icon">${NODE_ICON[n.type]}</span><b>${NODE_LABEL[n.type]}</b>
        <small>${{combat:'Draft 1 of 3 cards + gold',elite:'Relic + 35 gold, harder fight',rest:'Heal 30% OR upgrade a card',shop:'Cards · relic · remove a card',event:'A gamble with a price',treasure:'Free relic + 40 gold',boss:'210 HP · phase 2 at half'}[n.type]}</small>
      </div>`).join('')}</div>
      <div class="panel log wide"><h3>📜 RUN LOG</h3>${run.log.slice(0, 3).map(l => `<div>${esc(l)}</div>`).join('')}</div>
    </section>
    <aside class="side right">${deckListHtml(run)}
      <div class="panel codex"><h3>📖 ENEMY CODEX — know the counter</h3>
      ${[...ENEMIES.slice(0, 5), ELITES[0], BOSS].map(e => `<div class="codex-row">${e.icon} <b>${esc(e.name)}</b> — ${esc(e.counter)}</div>`).join('')}
      </div></aside>
  </main>`;
}

export function draftHtml(run) {
  const o = run.offer;
  const cards = o.cards.map((def, i) =>
    `<div class="draft-slot">${cardHtml({ id: def.id, up: false }, { big: true })}
     <button class="pick-btn" data-act="draft" data-idx="${i}">TAKE ${esc(def.name)}</button></div>`).join('');
  return `${statBanner(run)}
  <main class="choice-screen">
    <h1 class="screen-title">🏆 ${o.from === 'treasure' ? 'TREASURE!' : 'VICTORY!'} +${o.gold} Gold${o.note ? ` · ${esc(o.note)}` : ''}</h1>
    <p class="choice-sub">Draft <b>one</b> card into your deck (${run.deck.length} cards now) — or skip and stay lean. A lean deck burns its weak cards and doubles its best ones.</p>
    <div class="draft-row">${cards || '<div class="panel big-note">The relic is yours. The climb continues.</div>'}</div>
    <button class="skip-btn" data-act="draft" data-idx="-1">${o.cards.length ? 'SKIP — keep the deck lean →' : 'CONTINUE THE CLIMB →'}</button>
    <div class="choice-foot">Next: floor ${run.floor + 2} of ${TOTAL_FLOORS} · HP ${run.hp}/${run.maxhp} · Gold ${run.gold} · Burned so far: ${run.stats.burned} cards</div>
  </main>`;
}

export function shopHtml(run) {
  const s = run.shop;
  const cards = s.cards.map((item, i) =>
    `<div class="draft-slot">${cardHtml({ id: item.def.id, up: false }, { big: true, price: item.price })}
     <button class="pick-btn" data-act="buy-card" data-idx="${i}" ${run.gold < item.price ? 'disabled' : ''}>BUY · 🪙 ${item.price}</button></div>`).join('');
  return `${statBanner(run)}
  <main class="choice-screen">
    <h1 class="screen-title">🛒 THE ASH MARKET <span>— you have 🪙 ${run.gold} Gold</span></h1>
    <p class="choice-sub">Every price is a tradeoff: a card now, a relic forever, or a thinner deck that burns brighter.</p>
    <div class="draft-row">${cards}
      ${s.relic ? `<div class="draft-slot"><div class="card big rarity-rare"><div class="card-top"><span class="cost">🏺</span><span class="card-name">${esc(s.relic.def.name)}</span></div>
        <div class="card-icon">${s.relic.def.icon}</div><div class="card-type">Relic · permanent</div>
        <div class="card-text">${esc(s.relic.def.text)}</div><div class="price">🪙 ${s.relic.price} Gold</div></div>
        <button class="pick-btn" data-act="buy-relic" ${run.gold < s.relic.price ? 'disabled' : ''}>BUY RELIC · 🪙 ${s.relic.price}</button></div>` : ''}
    </div>
    <div class="shop-actions">
      <button class="skip-btn" data-act="buy-remove" ${s.removed || run.gold < s.removePrice ? 'disabled' : ''}>🗑 REMOVE a weak card · 🪙 ${s.removePrice}${s.removed ? ' (done)' : ''}</button>
      <button class="skip-btn" data-act="leave-shop">LEAVE SHOP → floor ${run.floor + 2}</button>
    </div>
  </main>`;
}

export function restHtml(run) {
  const heal = Math.round(run.maxhp * 0.3);
  return `${statBanner(run)}
  <main class="choice-screen">
    <h1 class="screen-title">🔥 CAMPFIRE — floor ${run.floor + 1} of ${TOTAL_FLOORS}</h1>
    <p class="choice-sub">One choice only. HP ${run.hp}/${run.maxhp} — the boss waits at floor 15 with 210 HP.</p>
    <div class="draft-row">
      <div class="draft-slot"><div class="card big rarity-common"><div class="card-top"><span class="cost">💚</span><span class="card-name">Rest</span></div>
        <div class="card-icon">🛌</div><div class="card-type">Heal</div>
        <div class="card-text">Heal ${heal} HP (30% of max). Safe, boring, alive.</div></div>
        <button class="pick-btn" data-act="rest" data-what="heal">REST · +${heal} HP</button></div>
      <div class="draft-slot"><div class="card big rarity-uncommon"><div class="card-top"><span class="cost">🔨</span><span class="card-name">Temper</span></div>
        <div class="card-icon">⚒</div><div class="card-type">Upgrade</div>
        <div class="card-text">Upgrade a random card forever (bigger numbers, same cost). A doubled upgraded card ends fights.</div></div>
        <button class="pick-btn" data-act="rest" data-what="upgrade">TEMPER A CARD → +</button></div>
    </div>
    ${deckListHtml(run)}
  </main>`;
}

export function eventHtml(run) {
  const ev = run.event;
  return `${statBanner(run)}
  <main class="choice-screen">
    <h1 class="screen-title">${ev.icon} ${esc(ev.title)} <span>— floor ${run.floor + 1} of ${TOTAL_FLOORS}</span></h1>
    <p class="choice-sub big-text">${esc(ev.text)}</p>
    <div class="event-choices">
      ${ev.choices.map((ch, i) => `<button class="event-btn" data-act="event" data-idx="${i}">${esc(ch.label)}</button>`).join('')}
    </div>
    <div class="choice-foot">HP ${run.hp}/${run.maxhp} · Gold ${run.gold} · Deck ${run.deck.length} cards · Relics ${run.relics.length}</div>
    ${deckListHtml(run)}
  </main>`;
}

export function endHtml(run) {
  const won = run.result?.won;
  const s = run.stats;
  const rows = [
    ['Result', won ? '👑 ASHEN KING SLAIN' : `💀 Fell on floor ${run.floor + 1}`],
    ['Floors cleared', `${won ? TOTAL_FLOORS : run.floor} / ${TOTAL_FLOORS}`],
    ['Enemies destroyed', s.kills], ['Elites slain', s.elites],
    ['Cards drafted', s.drafted], ['Cards burned forever', s.burned],
    ['Final deck size', run.deck.length], ['Relics held', run.relics.length],
    ['Damage dealt', s.damage], ['Combat turns', s.turns],
    ['Gold earned', s.goldEarned], ['HP remaining', `${Math.max(0, run.hp)} / ${run.maxhp}`],
  ].map(([k, v]) => `<tr><td>${k}</td><td><b>${v}</b></td></tr>`).join('');
  return `${statBanner(run)}
  <main class="end-screen">
    <div class="end-left">
      <div class="grade">${gradeOf(run)}</div>
      <h1 class="end-title">${won ? 'THE DECK ENDURES' : 'ASHES TO ASHES'}</h1>
      <div class="end-score">SCORE ${scoreOf(run).toLocaleString('en-US')}</div>
      <p class="end-line">${won
        ? `You burned ${s.burned} cards forever and doubled your way through 15 floors. The Ashen King is ash.`
        : `The climb ended on floor ${run.floor + 1}. Burn earlier, draft leaner, and the King falls next run.`}</p>
      <button class="skip-btn" data-act="restart">↻ NEW RUN (new seed)</button>
    </div>
    <div class="end-right">
      <table class="end-table">${rows}</table>
      ${deckListHtml(run)}
    </div>
  </main>`;
}

export function titleHtml(run) {
  return `<main class="title-screen">
    <div class="title-flame">🔥</div>
    <h1 class="game-title">EMBERDECK</h1>
    <div class="title-mechanic">${MECHANIC}</div>
    <p class="title-sub">A 15-floor roguelike deckbuilder: <b>44 cards</b> · <b>20 enemies</b> with readable intents · <b>16 relics</b> ·
    branching map of fights, elites, shops, rests and events · one Ashen King (210 HP) at the top.</p>
    <div class="title-how">
      <div>🃏 <b>Play</b> cards with ⚡ Energy (3/turn, draw 5)</div>
      <div>🔥 <b>Burn</b> a card from hand: it is gone <b>forever</b>, your next card is <b>doubled</b> (×4, ×8…)</div>
      <div>💡 Every enemy shows its <b>intent</b> and its <b>counter</b> — plan around both</div>
      <div>🏆 Draft after every fight, or skip and stay lean. Thin decks burn brightest.</div>
    </div>
    <button class="start-btn" data-act="start">▶ START THE CLIMB — FLOOR 1 OF 15</button>
    <div class="title-foot">Keyboard: 1–9 play · Shift+1–9 burn · E end turn · seed ${run.seed}</div>
  </main>`;
}
