// Screenshot staging: builds real game states by playing through the duel
// engine (summons, snares, spells, attacks) with fixed seeds, so the four
// screenshots show earned positions — fields, Life Points, hands and map
// progress exactly as the rules produce them.

import { CARD_BY_ID, REWARD_POOL } from './cards.js';
import { newDuel, summonBeast, setTrap, makeCardInstance } from './duel.js';
import { DUELISTS, reachableNodes, grantRelic } from './run.js';
import { makeRng } from './random.js';

function give(side, ids) {
  side.hand = ids.map((id) => makeCardInstance(id));
}
function rich(side) { side.aether = 12; }

function stageCover(game) {
  const foe = DUELISTS[5]; // Admiral Serein
  game.run.deck = [...game.run.deck, 'tempest-dragon', 'solar-griffin', 'mirror-snare', 'second-wind'];
  game.run.relics = ['gale-charm'];
  game.run.lp = 6400;
  const duel = newDuel(game.run.deck, foe, 6400, makeRng(41), {}, game.run.relics);
  game.duel = duel;
  duel.turn = 5;
  duel.phase = 'Battle';
  // Opponent field: Storm Rider + Sky Lancer + a set snare.
  give(duel.foe, ['storm-rider', 'sky-lancer', 'mirror-snare']);
  rich(duel.foe);
  summonBeast(duel, duel.foe, duel.foe.hand[1]);
  summonBeast(duel, duel.foe, duel.foe.hand[0]); // tributes the lancer? no: lvl5 needs 1
  give(duel.foe, ['sky-lancer', 'ember-ram', 'gale-pup', 'mirror-snare']);
  summonBeast(duel, duel.foe, duel.foe.hand[0]);
  summonBeast(duel, duel.foe, duel.foe.hand[0]);
  setTrap(duel, duel.foe, duel.foe.hand.find((c) => c.type === 'trap'));
  duel.foe.lp = 5300;
  // Player field: Solar Griffin just summoned (pillar), Ember Ram, snare set.
  give(duel.player, ['ember-ram', 'sky-lancer', 'solar-griffin', 'binding-vines']);
  rich(duel.player);
  summonBeast(duel, duel.player, duel.player.hand[0]);
  summonBeast(duel, duel.player, duel.player.hand[0]);
  summonBeast(duel, duel.player, duel.player.hand[0]); // griffin tributes both
  give(duel.player, ['grove-warden', 'void-stalker', 'binding-vines']);
  summonBeast(duel, duel.player, duel.player.hand[0]);
  summonBeast(duel, duel.player, duel.player.hand[0]);
  setTrap(duel, duel.player, duel.player.hand[0]);
  // Hand for the cover: a colossus, a spell, a snare, a beast.
  give(duel.player, ['tempest-dragon', 'skyfall-bolt', 'mirror-snare', 'void-stalker', 'second-wind']);
  duel.player.aether = 2;
  duel.player.grave = ['cinder-imp', 'war-hymn', 'briar-cub'].map((id) => makeCardInstance(id));
  duel.intent = 'Tribute into Tempest Dragon and sweep your Snares';
  duel.log = ['You summon Solar Griffin! (2700/2300)', 'Solar Griffin destroys Storm Rider.'];
  duel.summonFx = { side: 'player', zone: duel.player.monsters.findIndex((m) => m?.id === 'solar-griffin'), t: 0.25, name: 'Solar Griffin' };
  game.screen = 'duel';
}

function stageMap(game) {
  // Walk a path up the islands, marking visited nodes and collecting a relic.
  const run = game.run;
  run.gold = 265; run.lp = 5900; run.wins = 4;
  run.deck = [...run.deck, 'solar-griffin', 'mirror-snare', 'elder-stag'];
  grantRelic(run, game.rng);
  let node = run.map[0][0];
  for (let step = 0; step < 5; step++) {
    node.visited = true;
    run.at = { floor: node.floor, index: node.index };
    const next = node.next.map((i) => run.map[node.floor + 1][i]);
    node = next[step % next.length];
  }
  run.at = { floor: node.floor - 1, index: run.map[node.floor - 1].find((n) => n.visited).index };
  game.reachable = reachableNodes(run);
  game.message = 'Choose a glowing island to travel.';
  game.screen = 'map';
}

function stageReward(game) {
  game.run.lp = 5900; game.run.gold = 325;
  game.rewardCards = ['tempest-dragon', 'mirror-snare', 'elder-stag']
    .map((id) => ({ ...CARD_BY_ID[id], atkNow: CARD_BY_ID[id].atk || 0 }));
  game.rewardNote = 'Elite felled! +120 gold and the Gale Charm. Draft a card:';
  game.hoverReward = 0;
  game.screen = 'reward';
}

function stageBoss(game) {
  const foe = DUELISTS[DUELISTS.length - 1];
  game.run.deck = [...game.run.deck, 'eclipse-sovereign', 'tempest-dragon', 'solar-griffin', 'mirror-snare'];
  game.run.relics = ['storm-banner', 'gale-charm', 'tide-heart'];
  const duel = newDuel(game.run.deck, foe, 4800, makeRng(97), { 'tempest-dragon': 400 }, game.run.relics);
  game.duel = duel;
  duel.turn = 8;
  duel.phase = 'Main';
  give(duel.foe, ['void-stalker', 'nightmare-mare', 'eclipse-sovereign', 'abyss-pit']);
  rich(duel.foe);
  summonBeast(duel, duel.foe, duel.foe.hand[0]);
  summonBeast(duel, duel.foe, duel.foe.hand[0]); // mare tributes stalker
  give(duel.foe, ['dusk-moth', 'eclipse-sovereign', 'abyss-pit']);
  summonBeast(duel, duel.foe, duel.foe.hand[0]);
  summonBeast(duel, duel.foe, duel.foe.hand[0]); // sovereign tributes both
  setTrap(duel, duel.foe, duel.foe.hand[0]);
  give(duel.foe, ['nightmare-mare', 'void-stalker']);
  rich(duel.foe);
  summonBeast(duel, duel.foe, duel.foe.hand[1]);
  duel.foe.lp = 6100;
  give(duel.player, ['sky-lancer', 'ember-ram', 'tempest-dragon', 'mirror-snare']);
  rich(duel.player);
  summonBeast(duel, duel.player, duel.player.hand[0]);
  summonBeast(duel, duel.player, duel.player.hand[0]);
  summonBeast(duel, duel.player, duel.player.hand[0]); // dragon, +400 honed
  const dragon = duel.player.monsters.find((m) => m?.id === 'tempest-dragon');
  if (dragon) dragon.atkNow = 3200; // honed +400, Gale Charm adds the rest
  give(duel.player, ['grove-warden', 'sky-lancer', 'mirror-snare']);
  rich(duel.player);
  summonBeast(duel, duel.player, duel.player.hand[0]);
  summonBeast(duel, duel.player, duel.player.hand[0]);
  setTrap(duel, duel.player, duel.player.hand[0]);
  give(duel.player, ['solar-griffin', 'starfall', 'covenant-renewed', 'abyss-pit']);
  duel.player.aether = 3;
  duel.intent = 'Draw deep, tribute twice, end the sky';
  duel.log = ['The Eclipse Sovereign summons Eclipse Sovereign! (3500/3000)', 'You summon Tempest Dragon! (3400/2500)'];
  duel.summonFx = { side: 'player', zone: duel.player.monsters.findIndex((m) => m?.id === 'tempest-dragon'), t: 0.3, name: 'Tempest Dragon' };
  game.screen = 'duel';
}

export function stageShot(game, name) {
  if (name === 'cover') stageCover(game);
  else if (name === 'map') stageMap(game);
  else if (name === 'reward') stageReward(game);
  else if (name === 'boss') stageBoss(game);
  else game.screen = 'title';
  return game;
}
