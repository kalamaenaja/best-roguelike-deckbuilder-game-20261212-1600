// EMBERDECK boot + input. Screens come from render.js, rules from engine.js.
import {
  newRun, enterNode, playCard, burnCard, endTurn, takeDraft,
  shopBuy, leaveShop, restChoice, eventChoice, reachable,
} from './engine.js';
import { titleHtml, combatHtml, mapHtml, draftHtml, shopHtml, restHtml, eventHtml, endHtml } from './render.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
let run = newRun(seed);
let started = false;

const app = document.getElementById('app');
function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  app.style.transform = `scale(${s})`;
}
addEventListener('resize', fit);

function draw() {
  fit();
  if (!started) { app.innerHTML = titleHtml(run); return; }
  const screens = {
    map: mapHtml, combat: combatHtml, draft: draftHtml, shop: shopHtml,
    rest: restHtml, event: eventHtml, end: endHtml,
  };
  app.innerHTML = (screens[run.screen] || mapHtml)(run);
  // exposed for play-testing: the whole run state, readable from the console
  window.__emberdeck = run;
}

app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  const idx = Number(el.dataset.idx);
  if (act === 'start') { started = true; sfx.draft(); }
  else if (act === 'restart') { run = newRun(Math.floor(Math.random() * 1e9)); started = true; sfx.draft(); }
  else if (act === 'node') {
    const node = reachable(run).find(n => n.id === el.dataset.id);
    if (node) { enterNode(run, node); sfx.click(); }
  }
  else if (act === 'play') { if (playCard(run, idx)) sfx.play(); }
  else if (act === 'burn') { ev.stopPropagation(); if (burnCard(run, idx)) sfx.burn(); }
  else if (act === 'target') { if (run.combat) run.combat.target = idx; sfx.click(); }
  else if (act === 'end') { endTurn(run); sfx.hit(); }
  else if (act === 'draft') { takeDraft(run, idx); sfx.draft(); }
  else if (act === 'buy-card') { shopBuy(run, 'card', idx); sfx.draft(); }
  else if (act === 'buy-relic') { shopBuy(run, 'relic'); sfx.draft(); }
  else if (act === 'buy-remove') { shopBuy(run, 'remove'); sfx.burn(); }
  else if (act === 'leave-shop') { leaveShop(run); sfx.click(); }
  else if (act === 'rest') { restChoice(run, el.dataset.what); sfx.draft(); }
  else if (act === 'event') { eventChoice(run, idx); sfx.click(); }
  if (run.screen === 'end') (run.result?.won ? sfx.win : sfx.lose)();
  draw();
});

addEventListener('keydown', (ev) => {
  if (!started) { if (ev.key === 'Enter' || ev.key === ' ') { started = true; draw(); } return; }
  if (run.screen !== 'combat') return;
  if (ev.key === 'e' || ev.key === 'E') { endTurn(run); sfx.hit(); draw(); return; }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9) {
    if (ev.shiftKey) { if (burnCard(run, n - 1)) sfx.burn(); }
    else if (playCard(run, n - 1)) sfx.play();
    draw();
  }
});

draw();
