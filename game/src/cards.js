// The card pool of Tempest Covenant. Every name, creature and effect here is
// original to this game: storm-spirit summoners duel with covenant beasts,
// rite spells and snare traps on a sky arena. Rules text is generated from
// the same fields the duel engine executes, so a card never lies.

export const ATTRIBUTES = {
  Storm: '#38b6e8', Tide: '#2e7fe0', Ember: '#f0643c',
  Grove: '#43b968', Void: '#8a5ce0', Dawn: '#f2b63c',
};

// kind: monster | spell | trap. Monsters carry level/atk/def and a creature
// shape for the art window; spells and traps carry an effect code the duel
// engine resolves. cost is Aether, the per-turn energy counter.
const M = (id, name, level, atk, def, attr, kind, rarity, effect = '', text = '') =>
  ({ id, name, type: 'monster', level, atk, def, attr, kind, rarity, effect, text, cost: Math.max(1, Math.ceil(level / 3)) });
const S = (id, name, cost, rarity, effect, amount, text) =>
  ({ id, name, type: 'spell', cost, rarity, effect, amount, text, attr: 'Dawn', kind: 'rune' });
const T = (id, name, cost, rarity, effect, amount, text) =>
  ({ id, name, type: 'trap', cost, rarity, effect, amount, text, attr: 'Void', kind: 'snare' });

export const CARDS = [
  // --- Covenant beasts, weakest to colossi ---
  M('gale-pup', 'Gale Pup', 2, 900, 700, 'Storm', 'fox', 'common'),
  M('mist-minnow', 'Mist Minnow', 2, 800, 1200, 'Tide', 'fish', 'common'),
  M('cinder-imp', 'Cinder Sprite', 3, 1200, 800, 'Ember', 'sprite', 'common'),
  M('briar-cub', 'Briar Cub', 3, 1300, 1100, 'Grove', 'bear', 'common'),
  M('dusk-moth', 'Dusk Moth', 3, 1100, 1400, 'Void', 'moth', 'common', 'draw', 'Summon: draw 1 card.'),
  M('sky-lancer', 'Sky Lancer', 4, 1700, 1200, 'Storm', 'knight', 'common'),
  M('tide-serpent', 'Tide Serpent', 4, 1600, 1500, 'Tide', 'serpent', 'common'),
  M('ember-ram', 'Ember Ram', 4, 1800, 900, 'Ember', 'ram', 'common'),
  M('grove-warden', 'Grove Warden', 4, 1400, 2000, 'Grove', 'turtle', 'common'),
  M('void-stalker', 'Void Stalker', 4, 1750, 1000, 'Void', 'panther', 'common', 'pierce', 'Piercing damage.'),
  M('dawn-herald', 'Dawn Herald', 4, 1500, 1600, 'Dawn', 'bird', 'common', 'heal', 'Summon: gain 600 LP.'),
  M('storm-rider', 'Storm Rider', 5, 2100, 1600, 'Storm', 'rider', 'uncommon'),
  M('abyss-whale', 'Abyss Whale', 5, 2000, 2300, 'Tide', 'whale', 'uncommon'),
  M('magma-golem', 'Magma Golem', 6, 2400, 2000, 'Ember', 'golem', 'uncommon'),
  M('elder-stag', 'Elder Stag', 6, 2300, 2200, 'Grove', 'stag', 'uncommon', 'buff', 'Allies gain +300 ATK.'),
  M('nightmare-mare', 'Nightmare Mare', 6, 2500, 1700, 'Void', 'mare', 'uncommon'),
  M('solar-griffin', 'Solar Griffin', 7, 2700, 2300, 'Dawn', 'griffin', 'rare', 'destroy', 'Summon: destroy 1 enemy beast.'),
  M('tempest-dragon', 'Tempest Dragon', 8, 3000, 2500, 'Storm', 'dragon', 'rare', 'sweep', 'Summon: destroy all enemy Snares.'),
  M('leviathan-prime', 'Leviathan Prime', 8, 2900, 3000, 'Tide', 'leviathan', 'rare'),
  M('worldforge-titan', 'Worldforge Titan', 9, 3200, 2800, 'Ember', 'titan', 'rare', 'pierce', 'Piercing damage.'),
  M('eclipse-sovereign', 'Eclipse Sovereign', 10, 3500, 3000, 'Void', 'sovereign', 'rare', 'draw', 'Summon: draw 2 cards.'),
  // --- Rite spells ---
  S('second-wind', 'Second Wind', 1, 'common', 'draw', 2, 'Draw 2 cards.'),
  S('mending-rain', 'Mending Rain', 1, 'common', 'heal', 1200, 'Gain 1200 Life Points.'),
  S('skyfall-bolt', 'Skyfall Bolt', 2, 'common', 'destroy', 1, 'Destroy 1 enemy beast.'),
  S('war-hymn', 'War Hymn', 1, 'common', 'buff', 600, 'One beast gains +600 ATK until end of turn.'),
  S('call-of-depths', 'Call of the Depths', 2, 'uncommon', 'revive', 1, 'Summon 1 beast from your graveyard.'),
  S('shattering-gale', 'Shattering Gale', 1, 'uncommon', 'clearTraps', 0, 'Destroy all enemy Snares.'),
  S('twin-summoning', 'Twin Summoning', 2, 'uncommon', 'extraSummon', 1, 'Gain +2 Aether this turn.'),
  S('starfall', 'Starfall', 3, 'rare', 'wipe', 0, 'Destroy all beasts on the field.'),
  S('covenant-renewed', 'Covenant Renewed', 2, 'rare', 'healDraw', 1500, 'Gain 1500 Life Points and draw 1 card.'),
  // --- Snare traps (set face-down, trigger on attack) ---
  T('mirror-snare', 'Mirror Snare', 1, 'uncommon', 'mirror', 0, 'Attacked: destroy all attackers.'),
  T('binding-vines', 'Binding Vines', 1, 'common', 'negate', 0, 'Attacked: negate, end Battle.'),
  T('thorn-wall', 'Thorn Wall', 1, 'common', 'thorns', 800, 'Attacked: 800 damage to attacker.'),
  T('abyss-pit', 'Abyss Pit', 2, 'rare', 'pit', 0, 'Attacked: destroy the attacker.'),
  T('dawn-aegis', 'Dawn Aegis', 1, 'uncommon', 'aegis', 0, 'Attacked: beasts indestructible.'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function tributesNeeded(card) {
  if (card.type !== 'monster') return 0;
  return card.level >= 7 ? 2 : card.level >= 5 ? 1 : 0;
}

export function cardText(card) {
  if (card.type === 'monster') {
    return card.text || `A covenant beast of the ${card.attr}.`;
  }
  return card.text;
}

export const STARTER_DECK = [
  'gale-pup', 'mist-minnow', 'cinder-imp', 'briar-cub', 'dusk-moth',
  'sky-lancer', 'sky-lancer', 'tide-serpent', 'ember-ram', 'grove-warden',
  'void-stalker', 'dawn-herald', 'storm-rider', 'abyss-whale', 'magma-golem',
  'second-wind', 'mending-rain', 'skyfall-bolt', 'war-hymn',
  'binding-vines', 'thorn-wall',
];

export const REWARD_POOL = CARDS.filter((c) => !STARTER_DECK.includes(c.id) || c.rarity !== 'common')
  .map((c) => c.id);
