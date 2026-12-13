// The roguelike run around the duels: a branching sky-island map of
// duelists, elites, shrines, markets and omens, ending at the Covenant
// Sovereign. Winning duels drafts new cards into your deck; relics bend
// the duel rules in your favour.

import { STARTER_DECK } from './cards.js';

export const RELICS = [
  { id: 'storm-banner', name: 'Storm Banner', text: '+1 Aether every turn.' },
  { id: 'gale-charm', name: 'Gale Charm', text: 'Your beasts gain +200 ATK.' },
  { id: 'tide-heart', name: 'Tide Heart', text: 'Heal 800 Life Points after each duel.' },
  { id: 'gilded-deckbox', name: 'Gilded Deckbox', text: 'Gain 40 extra gold after each duel.' },
  { id: 'oracle-lens', name: 'Oracle Lens', text: 'Card rewards offer 4 choices.' },
  { id: 'phoenix-quill', name: 'Phoenix Quill', text: 'Once per run, survive a lost duel at 1500 LP.' },
];

const beast = (...ids) => ids;
export const DUELISTS = [
  { name: 'Pell the Kite-Runner', title: 'Novice Summoner', hue: '#38b6e8', lp: 5000, intent: 'Summon small beasts and poke directly',
    deck: beast('gale-pup', 'gale-pup', 'cinder-imp', 'briar-cub', 'sky-lancer', 'ember-ram', 'second-wind', 'binding-vines', 'war-hymn', 'dusk-moth') },
  { name: 'Sister Marrow', title: 'Tide Acolyte', hue: '#2e7fe0', lp: 5600, intent: 'Wall up with high-DEF beasts, then tribute',
    deck: beast('mist-minnow', 'mist-minnow', 'grove-warden', 'tide-serpent', 'dawn-herald', 'abyss-whale', 'mending-rain', 'thorn-wall', 'second-wind', 'briar-cub') },
  { name: 'Vex Hollow', title: 'Void Trickster', hue: '#8a5ce0', lp: 6000, intent: 'Set Snares and punish your attacks',
    deck: beast('dusk-moth', 'void-stalker', 'void-stalker', 'nightmare-mare', 'gale-pup', 'binding-vines', 'mirror-snare', 'abyss-pit', 'second-wind', 'skyfall-bolt') },
  { name: 'Captain Rook', title: 'Ember Duelist', hue: '#f0643c', lp: 6400, intent: 'Rush with high-ATK beasts every turn',
    deck: beast('cinder-imp', 'ember-ram', 'ember-ram', 'sky-lancer', 'magma-golem', 'war-hymn', 'war-hymn', 'skyfall-bolt', 'thorn-wall', 'briar-cub') },
  { name: 'The Verdant Twins', title: 'Grove Wardens', hue: '#43b968', lp: 6800, intent: 'Grow an Elder Stag and buff the whole field',
    deck: beast('briar-cub', 'grove-warden', 'grove-warden', 'elder-stag', 'elder-stag', 'dawn-herald', 'mending-rain', 'dawn-aegis', 'second-wind', 'tide-serpent') },
  { name: 'Admiral Serein', title: 'Storm Admiral', hue: '#38b6e8', lp: 7200, intent: 'Tribute into Storm Rider, clear your Snares',
    deck: beast('sky-lancer', 'sky-lancer', 'storm-rider', 'storm-rider', 'tempest-dragon', 'shattering-gale', 'skyfall-bolt', 'mirror-snare', 'second-wind', 'gale-pup') },
  { name: 'Mother Abyss', title: 'Leviathan Caller', hue: '#2e7fe0', lp: 7600, intent: 'Stall, heal, then call Leviathan Prime',
    deck: beast('mist-minnow', 'abyss-whale', 'abyss-whale', 'leviathan-prime', 'grove-warden', 'mending-rain', 'covenant-renewed', 'call-of-depths', 'dawn-aegis', 'tide-serpent') },
  { name: 'Karg the Worldforge', title: 'Titan Smith', hue: '#f0643c', lp: 8000, intent: 'Forge a Titan and pierce your defenses',
    deck: beast('ember-ram', 'magma-golem', 'magma-golem', 'worldforge-titan', 'sky-lancer', 'war-hymn', 'skyfall-bolt', 'abyss-pit', 'second-wind', 'cinder-imp') },
  { name: 'Seraphine Dawn', title: 'Solar Champion', hue: '#f2b63c', lp: 8400, intent: 'Summon Solar Griffin to destroy your best beast',
    deck: beast('dawn-herald', 'sky-lancer', 'solar-griffin', 'solar-griffin', 'storm-rider', 'covenant-renewed', 'dawn-aegis', 'skyfall-bolt', 'second-wind', 'ember-ram') },
  { name: 'The Eclipse Sovereign', title: 'Final Covenant Keeper', hue: '#8a5ce0', lp: 9000, intent: 'Draw deep, tribute twice, end the sky',
    deck: beast('void-stalker', 'nightmare-mare', 'eclipse-sovereign', 'tempest-dragon', 'dusk-moth', 'mirror-snare', 'abyss-pit', 'starfall', 'second-wind', 'skyfall-bolt', 'storm-rider', 'solar-griffin') },
];

export const NODE_KINDS = {
  duel: { label: 'Duel', glyph: '⚔', color: '#38b6e8' },
  elite: { label: 'Elite Duel', glyph: '♛', color: '#f0643c' },
  rest: { label: 'Shrine', glyph: '✦', color: '#43b968' },
  shop: { label: 'Market', glyph: '◉', color: '#f2b63c' },
  event: { label: 'Omen', glyph: '?', color: '#8a5ce0' },
  treasure: { label: 'Relic Cache', glyph: '◆', color: '#f2b63c' },
  boss: { label: 'Sovereign', glyph: '☀', color: '#e83c6e' },
};

// Branching map: 12 floors of sky islands, 3-4 nodes wide, edges to the
// next floor; a guaranteed shrine before the boss and a cache mid-run.
export function buildMap(rng) {
  const floors = [];
  const totalFloors = 12;
  for (let f = 0; f < totalFloors; f++) {
    const width = f === 0 || f === totalFloors - 1 ? 1 : rng.range(3, 4);
    const row = [];
    for (let i = 0; i < width; i++) {
      let kind = 'duel';
      if (f === totalFloors - 1) kind = 'boss';
      else if (f === totalFloors - 2) kind = 'rest';
      else if (f === 5 && i === 0) kind = 'treasure';
      else if (f > 0) {
        const roll = rng.next();
        kind = roll < 0.52 ? 'duel' : roll < 0.64 ? 'elite' : roll < 0.76 ? 'event' : roll < 0.88 ? 'shop' : 'rest';
      }
      row.push({ floor: f, index: i, kind, x: 0, y: 0, next: [], visited: false });
    }
    floors.push(row);
  }
  for (let f = 0; f < totalFloors - 1; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    for (const node of cur) {
      const center = (node.index + 0.5) / cur.length;
      const sorted = nxt.slice().sort((a, b) =>
        Math.abs((a.index + 0.5) / nxt.length - center) - Math.abs((b.index + 0.5) / nxt.length - center));
      node.next = sorted.slice(0, rng.next() < 0.55 ? 2 : 1).map((n) => n.index);
    }
    // Guarantee every next-floor node is reachable from somewhere.
    for (const node of nxt) {
      if (!cur.some((c) => c.next.includes(node.index))) {
        rng.pick(cur).next.push(node.index);
      }
    }
  }
  return floors;
}

export function newRun(rng) {
  return {
    rng,
    deck: STARTER_DECK.slice(),
    upgrades: {},
    lp: 8000,
    gold: 120,
    relics: [],
    map: buildMap(rng),
    at: null, // {floor, index} of current node; null = before floor 0
    wins: 0,
    phoenixUsed: false,
    over: null,
  };
}

export function reachableNodes(run) {
  if (!run.at) return run.map[0];
  const cur = run.map[run.at.floor][run.at.index];
  return cur.next.map((i) => run.map[run.at.floor + 1][i]);
}

export function duelistForNode(run, node) {
  const depth = node.floor;
  if (node.kind === 'boss') return DUELISTS[DUELISTS.length - 1];
  if (node.kind === 'elite') return DUELISTS[Math.min(DUELISTS.length - 2, 3 + Math.floor(depth / 2))];
  return DUELISTS[Math.min(DUELISTS.length - 3, Math.floor(depth * 0.62))];
}

export const EVENTS = [
  { title: 'A Wandering Oracle', text: 'She offers to read the storm for 60 gold — or bless your deck for free.',
    choices: [
      { label: 'Pay 60 gold: gain a random relic', apply(run, rng) { if (run.gold >= 60) { run.gold -= 60; grantRelic(run, rng); return 'A relic hums in your deckbox.'; } return 'You cannot afford her price.'; } },
      { label: 'Accept the blessing: heal 1200 LP', apply(run) { run.lp = Math.min(8000, run.lp + 1200); return 'Warm rain knits your wounds.'; } },
    ] },
  { title: 'The Sunken Vault', text: 'A drowned door glitters below. Force it, or swim on?',
    choices: [
      { label: 'Force it: lose 700 LP, gain 150 gold', apply(run) { run.lp -= 700; run.gold += 150; return 'Gold spills out with the flood.'; } },
      { label: 'Swim on: nothing happens', apply() { return 'The vault keeps its secrets.'; } },
    ] },
  { title: 'A Rival’s Challenge', text: 'A duelist stakes a rare card against 500 of your Life Points.',
    choices: [
      { label: 'Accept: lose 500 LP, draft a rare card', apply(run, rng) { run.lp -= 500; run.pendingDraft = 'rare'; return 'Win or lose, the card is yours.'; } },
      { label: 'Decline politely', apply() { return 'She shrugs and vanishes into cloud.'; } },
    ] },
];

export function grantRelic(run, rng) {
  const owned = new Set(run.relics);
  const pool = RELICS.filter((r) => !owned.has(r.id));
  if (!pool.length) { run.gold += 100; return null; }
  const relic = rng.pick(pool);
  run.relics.push(relic.id);
  return relic;
}
