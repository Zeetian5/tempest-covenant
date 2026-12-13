// The duel engine: zones, phases, Aether, tribute summons, battle math,
// snare traps and the opponent duelist's brain. Pure state transitions —
// rendering and input live elsewhere, so staged screenshots and headless
// tests drive exactly the rules the player plays.

import { CARD_BY_ID, tributesNeeded } from './cards.js';

export const PHASES = ['Draw', 'Standby', 'Main', 'Battle', 'End'];
export const MAX_LP = 8000;

let uidCounter = 1;
export function makeCardInstance(id, bonus = 0) {
  const base = CARD_BY_ID[id];
  return { ...base, uid: uidCounter++, bonus, atkNow: base.atk ? base.atk + bonus : 0, summonedTurn: -1, attacked: false, faceDown: false };
}

export function makeSide(deckIds, lp, rng, upgrades = {}) {
  const deck = rng.shuffle(deckIds.map((id) => makeCardInstance(id, upgrades[id] || 0)));
  return {
    lp, deck, hand: [], grave: [], banished: [],
    monsters: [null, null, null, null, null],
    backRow: [null, null, null, null, null],
    aether: 3, aetherMax: 3,
  };
}

export function newDuel(playerDeck, opponent, playerLp, rng, upgrades, relics = []) {
  const duel = {
    rng, turn: 1, phase: 'Main', active: 'player',
    player: makeSide(playerDeck, playerLp, rng, upgrades),
    foe: makeSide(opponent.deck, opponent.lp, rng),
    foeName: opponent.name, foeTitle: opponent.title, foeHue: opponent.hue,
    log: [`${opponent.name} accepts the covenant duel!`],
    intent: opponent.intent || 'Summon a beast and probe your field',
    over: null, fx: [], relics,
    summonFx: null,
  };
  if (relics.includes('storm-banner')) duel.player.aetherMax = 4;
  drawCards(duel.player, 5);
  drawCards(duel.foe, 5);
  return duel;
}

export function drawCards(side, n) {
  for (let i = 0; i < n && side.deck.length; i++) side.hand.push(side.deck.pop());
}

export function fieldBeasts(side) { return side.monsters.filter(Boolean); }
export function freeZone(side) { return side.monsters.findIndex((m) => !m); }
export function freeBackZone(side) { return side.backRow.findIndex((m) => !m); }

export function effectiveAtk(duel, side, beast) {
  let atk = beast.atkNow;
  const allies = fieldBeasts(side);
  if (allies.some((b) => b !== beast && b.effect === 'buff')) atk += 300;
  if (side === duel.player && duel.relics.includes('gale-charm')) atk += 200;
  return atk;
}

function log(duel, text) {
  duel.log.push(text);
  if (duel.log.length > 6) duel.log.shift();
}

function checkOver(duel) {
  if (duel.foe.lp <= 0) { duel.foe.lp = 0; duel.over = 'win'; log(duel, `${duel.foeName}'s Life Points hit zero — duel won!`); }
  if (duel.player.lp <= 0) { duel.player.lp = 0; duel.over = 'lose'; log(duel, 'Your Life Points hit zero — the covenant breaks.'); }
}

function destroyBeast(duel, side, beast, why) {
  const i = side.monsters.indexOf(beast);
  if (i >= 0) side.monsters[i] = null;
  side.grave.push(beast);
  duel.fx.push({ kind: 'burst', side: side === duel.player ? 'player' : 'foe', zone: i, t: 0 });
  log(duel, `${beast.name} is destroyed${why ? ' ' + why : ''}.`);
}

// Can `side` summon this hand card right now (Aether, zone, tributes)?
export function summonCheck(duel, side, card) {
  if (card.type !== 'monster') return { ok: false, why: 'not a beast' };
  if (side.aether < card.cost) return { ok: false, why: 'needs Aether' };
  const need = tributesNeeded(card);
  if (fieldBeasts(side).length < need) return { ok: false, why: `needs ${need} tribute${need > 1 ? 's' : ''}` };
  if (freeZone(side) < 0 && need === 0) return { ok: false, why: 'field full' };
  return { ok: true, need };
}

export function summonBeast(duel, side, card, tributeUids = []) {
  const check = summonCheck(duel, side, card);
  if (!check.ok) return check;
  // Auto-pick weakest tributes when the caller did not choose.
  let tributes = fieldBeasts(side).filter((b) => tributeUids.includes(b.uid));
  if (tributes.length < check.need) {
    tributes = fieldBeasts(side).slice().sort((a, b) => a.atkNow - b.atkNow).slice(0, check.need);
  }
  for (const t of tributes) destroyBeast(duel, side, t, 'as tribute');
  side.hand = side.hand.filter((c) => c !== card);
  side.aether -= card.cost;
  card.summonedTurn = duel.turn;
  card.attacked = false;
  side.monsters[freeZone(side)] = card;
  duel.summonFx = { side: side === duel.player ? 'player' : 'foe', zone: side.monsters.indexOf(card), t: 0, name: card.name };
  log(duel, `${side === duel.player ? 'You summon' : duel.foeName + ' summons'} ${card.name}! (${card.atkNow}/${card.def})`);
  resolveSummonEffect(duel, side, card);
  checkOver(duel);
  return { ok: true };
}

function resolveSummonEffect(duel, side, card) {
  const enemy = side === duel.player ? duel.foe : duel.player;
  if (card.effect === 'draw') { drawCards(side, card.level >= 10 ? 2 : 1); log(duel, `${card.name}'s arrival draws a card.`); }
  if (card.effect === 'heal') { side.lp = Math.min(MAX_LP, side.lp + 600); log(duel, `${card.name} restores 600 Life Points.`); }
  if (card.effect === 'destroy') {
    const targets = fieldBeasts(enemy);
    if (targets.length) destroyBeast(duel, enemy, targets.sort((a, b) => b.atkNow - a.atkNow)[0], `by ${card.name}`);
  }
  if (card.effect === 'sweep') {
    enemy.backRow = enemy.backRow.map((c) => { if (c) enemy.grave.push(c); return null; });
    log(duel, `${card.name} shatters every set Snare!`);
  }
}

export function setTrap(duel, side, card) {
  if (card.type !== 'trap' || side.aether < card.cost || freeBackZone(side) < 0) return { ok: false };
  side.hand = side.hand.filter((c) => c !== card);
  side.aether -= card.cost;
  card.faceDown = true;
  side.backRow[freeBackZone(side)] = card;
  log(duel, side === duel.player ? 'You set a face-down Snare.' : `${duel.foeName} sets a face-down card.`);
  return { ok: true };
}

export function castSpell(duel, side, card, targetUid = null) {
  if (card.type !== 'spell' || side.aether < card.cost) return { ok: false, why: 'needs Aether' };
  const enemy = side === duel.player ? duel.foe : duel.player;
  side.hand = side.hand.filter((c) => c !== card);
  side.aether -= card.cost;
  side.grave.push(card);
  log(duel, `${side === duel.player ? 'You cast' : duel.foeName + ' casts'} ${card.name}!`);
  duel.fx.push({ kind: 'spell', side: side === duel.player ? 'player' : 'foe', t: 0 });
  switch (card.effect) {
    case 'draw': drawCards(side, card.amount); break;
    case 'heal': side.lp = Math.min(MAX_LP, side.lp + card.amount); break;
    case 'healDraw': side.lp = Math.min(MAX_LP, side.lp + card.amount); drawCards(side, 1); break;
    case 'destroy': {
      const targets = fieldBeasts(enemy);
      const t = targets.find((b) => b.uid === targetUid) || targets.sort((a, b) => b.atkNow - a.atkNow)[0];
      if (t) destroyBeast(duel, enemy, t, `by ${card.name}`);
      break;
    }
    case 'buff': {
      const mine = fieldBeasts(side);
      const t = mine.find((b) => b.uid === targetUid) || mine.sort((a, b) => b.atkNow - a.atkNow)[0];
      if (t) { t.atkNow += card.amount; log(duel, `${t.name} surges to ${t.atkNow} ATK.`); }
      break;
    }
    case 'revive': {
      const dead = side.grave.filter((c) => c.type === 'monster');
      if (dead.length && freeZone(side) >= 0) {
        const beast = dead.sort((a, b) => b.atkNow - a.atkNow)[0];
        side.grave = side.grave.filter((c) => c !== beast);
        beast.attacked = false;
        side.monsters[freeZone(side)] = beast;
        log(duel, `${beast.name} returns from the graveyard!`);
      }
      break;
    }
    case 'clearTraps':
      enemy.backRow = enemy.backRow.map((c) => { if (c) enemy.grave.push(c); return null; });
      log(duel, 'Every enemy Snare is swept away.');
      break;
    case 'extraSummon': side.aether += card.amount; break;
    case 'wipe':
      for (const s of [duel.player, duel.foe]) for (const b of fieldBeasts(s)) destroyBeast(duel, s, b, 'by Starfall');
      break;
  }
  checkOver(duel);
  return { ok: true };
}

// Attack declaration: snares on the defending side may answer first.
export function declareAttack(duel, atkSide, beast, targetUid = null) {
  const defSide = atkSide === duel.player ? duel.foe : duel.player;
  if (beast.attacked || duel.over) return { ok: false };
  beast.attacked = true;
  const atk = effectiveAtk(duel, atkSide, beast);
  duel.fx.push({ kind: 'attack', side: atkSide === duel.player ? 'player' : 'foe', zone: atkSide.monsters.indexOf(beast), t: 0 });

  // Snare window: the defender's first set trap that answers an attack fires.
  const trapIndex = defSide.backRow.findIndex((c) => c && c.faceDown);
  if (trapIndex >= 0) {
    const trap = defSide.backRow[trapIndex];
    defSide.backRow[trapIndex] = null;
    trap.faceDown = false;
    defSide.grave.push(trap);
    log(duel, `Snare revealed: ${trap.name}!`);
    if (trap.effect === 'mirror') {
      for (const b of fieldBeasts(atkSide)) destroyBeast(duel, atkSide, b, 'by Mirror Snare');
      checkOver(duel); return { ok: true, trapped: true };
    }
    if (trap.effect === 'pit') { destroyBeast(duel, atkSide, beast, 'by Abyss Pit'); checkOver(duel); return { ok: true, trapped: true }; }
    if (trap.effect === 'negate') { log(duel, 'The attack is negated; Battle Phase ends.'); for (const b of fieldBeasts(atkSide)) b.attacked = true; return { ok: true, trapped: true }; }
    if (trap.effect === 'thorns') { atkSide.lp -= trap.amount; log(duel, `Thorns bite for ${trap.amount} damage.`); }
    if (trap.effect === 'aegis') { log(duel, 'Dawn Aegis shields the field this turn.'); defSide.aegis = true; }
  }

  const defenders = fieldBeasts(defSide);
  const target = defenders.find((b) => b.uid === targetUid) || null;
  if (!target) {
    if (defenders.length) return { ok: false, why: 'must attack a beast' };
    defSide.lp -= atk;
    log(duel, `${beast.name} attacks directly for ${atk}!`);
    checkOver(duel);
    return { ok: true, damage: atk };
  }
  const defAtk = effectiveAtk(duel, defSide, target);
  log(duel, `${beast.name} (${atk}) battles ${target.name} (${defAtk})!`);
  if (atk > defAtk) {
    if (!defSide.aegis) destroyBeast(duel, defSide, target);
    defSide.lp -= atk - defAtk;
  } else if (atk < defAtk) {
    if (!atkSide.aegis) destroyBeast(duel, atkSide, beast);
    atkSide.lp -= defAtk - atk;
  } else {
    if (!defSide.aegis) destroyBeast(duel, defSide, target);
    if (!atkSide.aegis) destroyBeast(duel, atkSide, beast);
  }
  checkOver(duel);
  return { ok: true };
}

export function startTurn(duel, side) {
  side.aether = side.aetherMax;
  side.aegis = false;
  for (const b of fieldBeasts(side)) b.attacked = false;
  drawCards(side, 1);
}

// The opponent duelist: summon the strongest affordable beast (tributing
// when it pays), set a snare, cast removal on your biggest threat, then
// attack where the math favours it — or directly when your field is empty.
export function opponentTurn(duel) {
  const foe = duel.foe, you = duel.player;
  startTurn(duel, foe);
  duel.phase = 'Main';
  // Removal first if you threaten lethal.
  const threat = fieldBeasts(you).sort((a, b) => b.atkNow - a.atkNow)[0];
  const removal = foe.hand.find((c) => c.type === 'spell' && c.effect === 'destroy' && foe.aether >= c.cost);
  if (removal && threat && threat.atkNow >= 2000) castSpell(duel, foe, removal, threat.uid);
  const drawSpell = foe.hand.find((c) => c.type === 'spell' && c.effect === 'draw' && foe.aether >= c.cost);
  if (drawSpell) castSpell(duel, foe, drawSpell);
  // Summon greedily, biggest first.
  let guard = 0;
  while (guard++ < 4) {
    const options = foe.hand.filter((c) => summonCheck(duel, foe, c).ok)
      .sort((a, b) => b.atkNow - a.atkNow);
    if (!options.length) break;
    const best = options[0];
    const need = tributesNeeded(best);
    const tributeValue = fieldBeasts(foe).slice().sort((a, b) => a.atkNow - b.atkNow)
      .slice(0, need).reduce((s, b) => s + b.atkNow, 0);
    if (need > 0 && best.atkNow <= tributeValue) break;
    summonBeast(duel, foe, best);
    if (duel.over) return;
  }
  const trap = foe.hand.find((c) => c.type === 'trap');
  if (trap) setTrap(duel, foe, trap);
  const heal = foe.hand.find((c) => c.type === 'spell' && c.effect === 'heal' && foe.aether >= c.cost);
  if (heal && foe.lp < 3500) castSpell(duel, foe, heal);
  // Battle.
  duel.phase = 'Battle';
  for (const beast of fieldBeasts(foe)) {
    if (duel.over) return;
    const atk = effectiveAtk(duel, foe, beast);
    const targets = fieldBeasts(you);
    if (!targets.length) { declareAttack(duel, foe, beast); continue; }
    const beatable = targets.filter((t) => effectiveAtk(duel, you, t) < atk)
      .sort((a, b) => effectiveAtk(duel, you, b) - effectiveAtk(duel, you, a))[0];
    if (beatable) declareAttack(duel, foe, beast, beatable.uid);
    else if (atk >= foe.lp * 0 + 2800 && targets.length === 1) declareAttack(duel, foe, beast, targets[0].uid);
  }
  duel.phase = 'End';
  duel.intent = fieldBeasts(foe).length
    ? `Hold the field with ${fieldBeasts(foe).length} beast${fieldBeasts(foe).length > 1 ? 's' : ''} and strike next turn`
    : 'Rebuild its field and set a Snare';
}
