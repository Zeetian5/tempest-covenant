// Tempest Covenant — game state machine wiring the run map, duels, reward
// drafts, markets, shrines and omens together. Rendering lives in
// render.js, rules in duel.js/run.js; this file owns flow and actions.

import { CARD_BY_ID, REWARD_POOL } from './cards.js';
import { newDuel, summonBeast, setTrap, castSpell, declareAttack, opponentTurn, startTurn, fieldBeasts } from './duel.js';
import { newRun, reachableNodes, duelistForNode, EVENTS, grantRelic, RELICS } from './run.js';
import { makeRng } from './random.js';
import { drawGame, VIEW_W, VIEW_H } from './render.js';
import { bindInput } from './input.js';
import { initAudio, sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

export function createGame(seed = 20261213) {
  const rng = makeRng(seed);
  const game = {
    screen: 'title', overlay: null, hits: [],
    rng, run: newRun(rng), duel: null,
    reachable: [], rewardCards: [], rewardNote: '', choice: null,
    selectedHand: -1, selectedAttacker: null, hoverHand: -1, hoverReward: -1,
    message: '', messageUntil: 0, pendingNode: null,
    cardById: (id) => CARD_BY_ID[id],
  };
  game.reachable = reachableNodes(game.run);
  return game;
}

function say(game, text) {
  game.message = text;
  game.messageUntil = performance.now() + 2600;
}

export function startRun(game) {
  game.run = newRun(game.rng);
  game.reachable = reachableNodes(game.run);
  game.screen = 'map';
  game.overlay = null;
  say(game, 'Choose a glowing island to begin.');
}

function enterNode(game, node) {
  const run = game.run;
  node.visited = true;
  run.at = { floor: node.floor, index: node.index };
  game.pendingNode = node;
  if (node.kind === 'duel' || node.kind === 'elite' || node.kind === 'boss') {
    const foe = duelistForNode(run, node);
    game.duel = newDuel(run.deck, foe, run.lp, game.rng, run.upgrades, run.relics);
    game.screen = 'duel';
    game.selectedAttacker = null;
    sfx.summon();
    return;
  }
  if (node.kind === 'treasure') {
    const relic = grantRelic(run, game.rng);
    game.choice = {
      title: '◆ Relic Cache',
      text: relic ? `You found the ${relic.name}: ${relic.text}` : 'The cache holds 100 gold instead.',
      options: [{ label: 'Take it and climb on', apply: () => backToMap(game) }],
    };
    game.screen = 'choice';
    return;
  }
  if (node.kind === 'rest') {
    game.choice = {
      title: '✦ Sky Shrine',
      text: 'Warm updrafts circle the shrine. Rest, or hone a beast?',
      options: [
        { label: 'Rest: heal 2000 Life Points', apply: () => { run.lp = Math.min(8000, run.lp + 2000); sfx.heal(); backToMap(game); } },
        { label: 'Hone: a random beast gains +400 ATK forever', apply: () => {
          const beasts = run.deck.filter((id) => CARD_BY_ID[id].type === 'monster');
          const id = game.rng.pick(beasts);
          run.upgrades[id] = (run.upgrades[id] || 0) + 400;
          say(game, `${CARD_BY_ID[id].name} honed to +${run.upgrades[id]} ATK.`);
          backToMap(game);
        } },
      ],
    };
    game.screen = 'choice';
    return;
  }
  if (node.kind === 'shop') {
    const stock = game.rng.sample(REWARD_POOL, 3).map((id) => CARD_BY_ID[id]);
    game.choice = {
      title: '◉ Cloud Market',
      text: `The merchant fans her wares. You carry ${run.gold} gold.`,
      cards: stock,
      options: [
        ...stock.map((card, i) => ({
          label: `Buy ${card.name} — ${card.rarity === 'rare' ? 160 : card.rarity === 'uncommon' ? 110 : 70} gold`,
          apply: () => {
            const price = card.rarity === 'rare' ? 160 : card.rarity === 'uncommon' ? 110 : 70;
            if (run.gold < price) { say(game, 'Not enough gold.'); return; }
            run.gold -= price; run.deck.push(card.id);
            say(game, `${card.name} joins your deck.`);
            backToMap(game);
          },
        })),
        { label: 'Buy a relic — 180 gold', apply: () => {
          if (run.gold < 180) { say(game, 'Not enough gold.'); return; }
          run.gold -= 180;
          const relic = grantRelic(run, game.rng);
          say(game, relic ? `${relic.name} acquired.` : 'No relics left; 100 gold refunded in kind.');
          backToMap(game);
        } },
        { label: 'Leave the market', apply: () => backToMap(game) },
      ],
    };
    game.screen = 'choice';
    return;
  }
  // event
  const event = game.rng.pick(EVENTS);
  game.choice = {
    title: `? ${event.title}`,
    text: event.text,
    options: event.choices.map((choice) => ({
      label: choice.label,
      apply: () => {
        const result = choice.apply(run, game.rng);
        if (run.lp <= 0) { game.screen = 'gameover'; return; }
        if (run.pendingDraft) {
          run.pendingDraft = null;
          offerReward(game, 'rare', result);
          return;
        }
        say(game, result);
        backToMap(game);
      },
    })),
  };
  game.screen = 'choice';
}

function backToMap(game) {
  game.reachable = reachableNodes(game.run);
  game.screen = 'map';
  game.choice = null;
}

function offerReward(game, rarity = null, note = '') {
  const count = game.run.relics.includes('oracle-lens') ? 4 : 3;
  let pool = REWARD_POOL;
  if (rarity) pool = pool.filter((id) => CARD_BY_ID[id].rarity === rarity);
  game.rewardCards = game.rng.sample(pool, count).map((id) => ({ ...CARD_BY_ID[id], atkNow: CARD_BY_ID[id].atk || 0 }));
  game.rewardNote = note;
  game.screen = 'reward';
}

function duelFinished(game) {
  const run = game.run, duel = game.duel;
  run.lp = duel.player.lp;
  if (duel.over === 'win') {
    run.wins++;
    let gold = 60 + game.rng.range(0, 40) + (game.pendingNode?.kind === 'elite' ? 60 : 0);
    if (run.relics.includes('gilded-deckbox')) gold += 40;
    run.gold += gold;
    run.lp = Math.min(8000, run.lp + 2400 + (run.relics.includes('tide-heart') ? 800 : 0)); // covenant mends between duels
    sfx.win();
    if (game.pendingNode?.kind === 'boss') { game.screen = 'victory'; return; }
    if (game.pendingNode?.kind === 'elite') {
      const relic = grantRelic(run, game.rng);
      offerReward(game, null, `Elite felled! +${gold} gold${relic ? ` and the ${relic.name}` : ''}. Draft a card:`);
    } else {
      offerReward(game, null, `+${gold} gold. Draft a card for the climb:`);
    }
    return;
  }
  // Lost the duel.
  if (run.relics.includes('phoenix-quill') && !run.phoenixUsed) {
    run.phoenixUsed = true;
    run.lp = 1500;
    say(game, 'The Phoenix Quill burns — you survive at 1500 LP.');
    backToMap(game);
    return;
  }
  sfx.lose();
  game.screen = 'gameover';
}

function playHandCard(game, index) {
  const duel = game.duel;
  if (!duel || duel.over || duel.phase !== 'Main') return;
  const card = duel.player.hand[index];
  if (!card) return;
  let result;
  if (card.type === 'monster') result = summonBeast(duel, duel.player, card);
  else if (card.type === 'trap') result = setTrap(duel, duel.player, card);
  else result = castSpell(duel, duel.player, card);
  if (result.ok) {
    sfx[card.type === 'monster' ? 'summon' : card.type === 'trap' ? 'trap' : 'spell']();
    game.selectedHand = -1;
  } else {
    say(game, card.type === 'monster' ? `Cannot summon: ${result.why}.` : 'Not enough Aether.');
  }
}

export function handleAction(game, action, data) {
  initAudio();
  switch (action) {
    case 'startRun': sfx.click(); startRun(game); break;
    case 'help': game.overlay = 'help'; break;
    case 'viewDeck': game.overlay = 'deck'; break;
    case 'closeOverlay': game.overlay = null; break;
    case 'mapNode': sfx.click(); enterNode(game, data); break;
    case 'handCard': playHandCard(game, data); break;
    case 'ownBeast': {
      const duel = game.duel;
      if (duel.phase === 'Battle' && !duel.over) {
        const beast = fieldBeasts(duel.player).find((b) => b.uid === data);
        if (beast && !beast.attacked) { game.selectedAttacker = data; say(game, `${beast.name} — choose a target.`); }
      }
      break;
    }
    case 'targetBeast': {
      const duel = game.duel;
      if (duel.phase === 'Battle' && game.selectedAttacker) {
        const beast = fieldBeasts(duel.player).find((b) => b.uid === game.selectedAttacker);
        if (beast) {
          const before = duel.foe.lp;
          declareAttack(duel, duel.player, beast, data);
          sfx.attack();
          if (duel.foe.lp < before) sfx.hurt();
          game.selectedAttacker = null;
        }
      }
      break;
    }
    case 'directAttack': {
      const duel = game.duel;
      if (duel.phase === 'Battle' && game.selectedAttacker && !fieldBeasts(duel.foe).length) {
        const beast = fieldBeasts(duel.player).find((b) => b.uid === game.selectedAttacker);
        if (beast) { declareAttack(duel, duel.player, beast); sfx.attack(); game.selectedAttacker = null; }
      }
      break;
    }
    case 'toBattle':
      if (game.duel.phase === 'Main') { game.duel.phase = 'Battle'; say(game, 'Battle Phase — click a beast, then a target.'); }
      break;
    case 'endTurn': {
      const duel = game.duel;
      if (duel.over) break;
      duel.phase = 'End';
      game.selectedAttacker = null;
      opponentTurn(duel);
      if (!duel.over) {
        duel.turn++;
        duel.phase = 'Main';
        startTurn(duel, duel.player);
        sfx.draw();
        say(game, `Turn ${duel.turn} — your move.`);
      }
      break;
    }
    case 'duelDone': duelFinished(game); break;
    case 'rewardCard': {
      const card = game.rewardCards[data];
      game.run.deck.push(card.id);
      say(game, `${card.name} joins your deck.`);
      backToMap(game);
      break;
    }
    case 'skipReward': game.run.gold += 40; backToMap(game); break;
    case 'choice': game.choice?.options[data]?.apply(); break;
  }
}

export function handleKey(game, key) {
  initAudio();
  if (key === 'm' || key === 'M') { say(game, toggleMute() ? 'Muted.' : 'Sound on.'); return; }
  if (key === 'Escape') { game.overlay = null; return; }
  if (game.overlay) return;
  if (game.screen === 'duel') {
    if (/^[1-9]$/.test(key)) playHandCard(game, Number(key) - 1);
    else if (key === 'b' || key === 'B') handleAction(game, 'toBattle');
    else if (key === 'e' || key === 'E') handleAction(game, 'endTurn');
    else if (key === 'd' || key === 'D') game.overlay = 'deck';
  } else if (game.screen === 'title' && (key === 'Enter' || key === ' ')) {
    startRun(game);
  }
}

// Browser boot (skipped under Node screenshot staging).
if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const game = createGame();
  const params = new URLSearchParams(location.search);
  if (params.has('shot')) stageShot(game, params.get('shot'), Number(params.get('seed') || 7));
  bindInput(canvas, game, handleAction, handleKey, VIEW_W, VIEW_H);
  const resize = () => {
    const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
    canvas.width = VIEW_W; canvas.height = VIEW_H;
    canvas.style.width = `${VIEW_W * scale}px`;
    canvas.style.height = `${VIEW_H * scale}px`;
  };
  addEventListener('resize', resize);
  resize();
  const frame = (time) => {
    if (game.duel?.summonFx) game.duel.summonFx.t += 0.016;
    if (game.message && performance.now() > game.messageUntil) game.message = '';
    drawGame(ctx, game, time);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
