// ÚNICO punto de contacto con @pkmn/sim (decisión D-02/D-10).
import { Battle, Teams, Dex } from '@pkmn/sim';
import { TeamGenerators } from '@pkmn/randoms';
import { effectText } from './effects.js';
Teams.setGeneratorFactory(TeamGenerators);
export const FORMAT = 'gen9customgame';
const dex = Dex.forGen(9);
const previousDex = Dex.forGen(8);
const toID = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
/** Nombre de archivo de sprite (convención de Showdown): 'Aegislash-Blade' → 'aegislash-blade', 'Ho-Oh' → 'hooh'. */
export const spriteKey = (name) => {
  // Las formas Mega usan archivos propios: BLASTOISE_MEGA, CHARIZARD_MEGA-X, etc.
  const mega = String(name).trim().match(/^(.+?)[-_ ]Mega(?:[-_ ]([XY]))?$/i);
  if (mega) return `${toID(mega[1]).toUpperCase()}_MEGA${mega[2] ? `-${mega[2].toUpperCase()}` : ''}`;
  const s = dex.species.get(name);
  if (toID(name) === 'greninjaash') return 'GRENINJA_ASH';
  if (!s.exists) return toID(name);
  const base = toID(s.baseSpecies).toUpperCase(), form = String(s.forme || '').toLowerCase();
  if (form === 'gmax') return `${base}_GIGA`;
  if (base === 'AEGISLASH') return form === 'blade' ? 'AEGISLASH_SWORD' : 'AEGISLASH_SHIELD';
  if (base === 'EISCUE') return form === 'noice' ? 'EISCUE_NOICE-FACE' : 'EISCUE_ICE-FACE';
  if (base === 'URSHIFU') return form.includes('rapid') ? 'URSHIFU_WATER' : 'URSHIFU_DARK';
  if (base === 'DEOXYS') return form && form !== 'normal' ? 'DEOXYS_' + form.toUpperCase() : 'DEOXYS';
  if (base === 'GRENINJA' && form === 'ash') return 'GRENINJA_ASH';
  if (base === 'GRENINJA' && form === 'bond') return 'GRENINJA';
  if (form === 'therian') return base + '_TOTEM';
  if (form === 'hisui') return base + '_HISUI';
  if (form === 'alola') return base + '_ALOLA';
  if (base === 'ROTOM' && form) return 'ROTOM_' + form.toUpperCase();
  return toID(s.baseSpecies) + (s.forme ? '-' + toID(s.forme) : '');
};
export const allSpriteKeys = () => [...new Set(dex.species.all().filter((s) => s.exists && s.num > 0 && !/-Totem$/i.test(s.name) && (!s.isNonstandard || ['Past', 'Future'].includes(s.isNonstandard))).map((s) => spriteKey(s.name)))];
/** Catálogo completo de especies y formas presentes en la Pokédex de la generación 9. */
export const allPokemonDex = () => dex.species.all().filter((s) => s.exists && s.num > 0 && !/-Totem$/i.test(s.name) && (!s.isNonstandard || ['Past', 'Future'].includes(s.isNonstandard))).map((s) => ({ name: s.name, num: s.num, types: [...s.types], sprite: spriteKey(s.name), baseSpecies: s.baseSpecies, forme: s.forme || '', gen: s.gen, prevo: s.prevo || '', nfe: !!s.nfe, baseStats: { ...s.baseStats } }));
export const rawRandomTeam = (seed = null) => Teams.generate('gen9randombattle', seed ? { seed } : undefined);

/** Inmunidades a Tierra que dependen del objeto, habilidad o estado del objetivo. */
export function hasGroundImmunity(target) {
  return !!(target?.hasItem?.('airballoon') || target?.item === 'airballoon'
    || target?.hasAbility?.('levitate') || target?.ability === 'levitate'
    || target?.volatiles?.magnetrise || target?.volatiles?.telekinesis);
}
/**
 * Ajusta IVs/EVs según dificultad. Los sets se clonan para no modificar los datos originales.
 * 1 Novato: rival sin EVs. 2 Aprendiz: EVs moderados. 3-5: competitivos.
 * 6 Infernal: jugador sin IVs/EVs; rival competitivo.
 */
/** Género estable para cada set: respeta el género explícito y las proporciones oficiales de la especie. */
const GENDER_FORMS = {
  Meowstic: { M: 'Meowstic', F: 'Meowstic-F' },
  Indeedee: { M: 'Indeedee', F: 'Indeedee-F' },
  Oinkologne: { M: 'Oinkologne', F: 'Oinkologne-F' },
  Basculegion: { M: 'Basculegion', F: 'Basculegion-F' },
};
function setGender(set, species) {
  if (set.gender) return set.gender;
  if (species.gender) return species.gender;
  if (!species.genderRatio) return 'N';
  const seed = [set.species, set.item || '', set.ability || '', ...(set.moves || [])].join('|');
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) { hash ^= seed.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  const value = (hash >>> 0) / 4294967296;
  return value < species.genderRatio.F ? 'F' : 'M';
}

export function prepareTeamStats(sets, difficulty = 3, player = false) {
  const hard = player ? Number(difficulty) !== 4 : Number(difficulty) >= 3;
  const infernalPlayer = player && Number(difficulty) === 4;
  return sets.map((original) => {
    const p = { ...original };
    let sp = dex.species.get(p.species);
    p.gender = setGender(p, sp);
    const genderForms = GENDER_FORMS[sp.baseSpecies];
    if (genderForms && !sp.forme && genderForms[p.gender]) {
      p.species = genderForms[p.gender];
      sp = dex.species.get(p.species);
      const allowedAbilities = Object.values(sp.abilities || {});
      if (p.ability && allowedAbilities.length && !allowedAbilities.some((name) => toID(name) === toID(p.ability))) {
        p.ability = allowedAbilities[0];
      }
    }
    const base = sp.baseStats || {};
    const moves = (p.moves || []).map((m) => dex.moves.get(m));
    const physical = moves.filter((m) => m.exists && m.category === 'Physical').length;
    const special = moves.filter((m) => m.exists && m.category === 'Special').length;
    const offense = physical > special ? 'atk' : special > physical ? 'spa'
      : (base.atk || 0) >= (base.spa || 0) ? 'atk' : 'spa';
    const speed = (base.spe || 0) >= 60;
    const defense = (base.def || 0) >= (base.spd || 0) ? 'def' : 'spd';
    const evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
    if (infernalPlayer) {
      for (const stat of Object.keys(ivs)) ivs[stat] = 0;
    } else if (player || Number(difficulty) !== 1) {
      if (hard) {
        const defensive = moves.every((m) => !m.exists || m.category === 'Status') || (base.atk || 0) < 65 && (base.spa || 0) < 65;
        if (defensive) {
          evs.hp = 252; evs[defense] = 252; evs[defense === 'def' ? 'spd' : 'def'] = 4;
        } else {
          evs[offense] = 252;
          if (speed) { evs.spe = 252; evs.hp = 4; }
          else { evs.hp = 252; evs.spe = 4; }
        }
      } else if (Number(difficulty) === 2) {
        evs[offense] = 128;
        if (speed) evs.spe = 128; else evs.hp = 128;
        evs.hp += 128;
        evs[defense] = 126;
      }
    }
    p.ivs = ivs;
    p.evs = evs;
    return p;
  });
}


/** Resumen de un equipo para la UI. `nfe` = aún puede evolucionar. */
export const describeTeam = (sets) => sets.map((s) => {
  const sp = dex.species.get(s.species);
  return { species: sp.name, level: s.level || 100, gender: s.gender || setGender(s, sp), types: sp.types, nfe: !!sp.nfe, item: s.item || '', ability: s.ability || '', moves: s.moves.map((m) => dex.moves.get(m).name) };
});
/** Problemas de un equipo (existencia en el dex Gen 9). Los movimientos `Past` son válidos (regla A-6). */
export const checkSets = (sets) => sets.flatMap((s) => [
  ...(dex.species.get(s.species).exists ? [] : [`especie ${s.species}`]),
  ...(!s.item || dex.items.get(s.item).exists ? [] : [`objeto ${s.item}`]),
  ...(dex.abilities.get(s.ability).exists ? [] : [`habilidad ${s.ability}`]),
  ...s.moves.filter((m) => !dex.moves.get(m).exists).map((m) => `movimiento ${m}`),
]);

export function createBattle({ playerTeam, foeTeam, decide, level, names = ['Tú', 'Rival'], practice = false }) {
  const b = new Battle({ formatid: FORMAT, send: () => {} });
  b.setPlayer('p1', { name: names[0], team: playerTeam });
  b.setPlayer('p2', { name: names[1], team: foeTeam });
  b.makeChoices('default', 'default'); // vista previa de equipos
  const practiceBag = practice ? b.sides[1].pokemon[0] : null;
  const PRACTICE_HP = 1_000_000_000;
  if (practiceBag) {
    practiceBag.maxhp = PRACTICE_HP;
    practiceBag.hp = PRACTICE_HP;
  }
  const restorePracticeBag = () => {
    if (!practiceBag) return;
    practiceBag.maxhp = PRACTICE_HP;
    practiceBag.hp = PRACTICE_HP;
    practiceBag.status = '';
    practiceBag.statusState = {};
    practiceBag.fainted = false;
    practiceBag.volatiles = {};
    practiceBag.boosts = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, accuracy: 0, evasion: 0 };
  };
  let cursor = 0;
  const req = (i) => b.sides[i].activeRequest;
  const needs = (i) => { const r = req(i); return !b.ended && !!r && !r.wait && !b.sides[i].isChoiceDone(); };
  const forced = (r) => Array.isArray(r?.forceSwitch) ? r.forceSwitch.some(Boolean) : !!r?.forceSwitch;
  const benched = (r) => r.side.pokemon.map((p, i) => ({ p, i })).filter(({ p }) => !p.active && !/fnt/.test(p.condition));
  // Puntuación táctica: tipos, habilidades, objetos, prioridad y utilidad del movimiento.
  const score = (m, user, tg) => {
    if (!m.exists) return 0;
    const id = m.id;
    if (m.category === 'Status') {
      const hpRatio = user.hp / Math.max(1, user.maxhp);
      if (['recover','roost','softboiled','slackoff','synthesis','moonlight','morningsun'].includes(id)) return hpRatio < .55 ? 34 + (1 - hpRatio) * 45 : 0;
      if (['swordsdance','nastyplot','calmmind','dragondance','quiverdance','bulkup'].includes(id)) {
        const offensive = (user.boosts.atk || 0) + (user.boosts.spa || 0) + (user.boosts.spe || 0);
        return offensive < 2 && user.hp / user.maxhp > .45 ? 22 : 0;
      }
      if (['stealthrock','spikes','toxicspikes','stickyweb'].includes(id)) {
        const side = b.sides[0].sideConditions;
        return side[id] ? 0 : (b.sides[0].pokemon.length > 2 ? 18 : 8);
      }
      if (['thunderwave','willowisp','toxic','stunspore','glare'].includes(id)) return !tg.status && !tg.hasAbility('guts') ? 16 : 0;
      if (['taunt'].includes(id)) return tg.moveSlots.some((slot) => dex.moves.get(slot.id).category === 'Status') ? 13 : 0;
      return 0;
    }
    const types = tg.getTypes();
    if (!dex.getImmunity(m.type, types)) return 0;
    if (m.type === 'Ground' && hasGroundImmunity(tg)) return 0;
    const ability = toID(tg.getAbility().id);
    const effectiveness = dex.getEffectiveness(m.type, types);
    if (ability === 'wonderguard' && effectiveness <= 0) return 0;
    const abilityImmunities = {
      fire: ['flashfire'], water: ['waterabsorb','stormdrain','dryskin'],
      electric: ['voltabsorb','motordrive','lightningrod'], grass: ['sapsipper'],
      ground: ['levitate']
    };
    if ((abilityImmunities[toID(m.type)] || []).includes(ability)) return 0;
    const key = m.category === 'Special' ? ['spa', 'spd'] : ['atk', 'def'];
    let value = (m.basePower || 60) * 2 ** effectiveness * (user.hasType(m.type) ? 1.5 : 1)
      * (m.accuracy === true ? 1 : m.accuracy / 100) * (user.storedStats[key[0]] / tg.species.baseStats[key[1]]);
    const resistBerries = { Fire: 'occa', Water: 'passho', Electric: 'wacan', Grass: 'rindo', Ice: 'yache', Fighting: 'chople', Poison: 'kebia', Ground: 'shuca', Flying: 'coba', Psychic: 'payapa', Bug: 'tanga', Rock: 'charti', Ghost: 'kasib', Dragon: 'haban', Dark: 'colbur', Steel: 'babiri', Fairy: 'roseli' };
    if (tg.item && toID(tg.item).includes(resistBerries[m.type] || '__none__')) value *= .55;
    const userItem = toID(user.item), targetItem = toID(tg.item);
    if (userItem === 'lifeorb') value *= 1.3;
    if (userItem === 'choiceband' && m.category === 'Physical') value *= 1.5;
    if (userItem === 'choicespecs' && m.category === 'Special') value *= 1.5;
    if (userItem === 'expertbelt' && effectiveness > 0) value *= 1.2;
    if (targetItem === 'assaultvest' && m.category === 'Special') value *= .67;
    if (targetItem === 'eviolite' && tg.species.nfe) value *= .67;
    const priority = Number(m.priority || 0);
    if (priority > 0) value *= 1 + Math.min(.5, priority * .18);
    if (priority > 0 && user.hp / user.maxhp < .3) value *= 1.25;
    if (m.basePower && user.hp / user.maxhp < .25 && ['reckless','ironfist','adaptability'].some((a) => user.hasAbility(a))) value *= 1.08;
    return value;
  };
  // Vista que recibe la IA. `incoming` (ataques reales del jugador) SOLO se calcula si level.priv (Infernal).
  const aiView = () => {
    const me = b.sides[1], u = me.active[0], f = b.sides[0].active[0], r = req(1), priv = !!level.priv;
    const best = (c, tg, own) => Math.max(0, ...c.moveSlots.map((s) => score(dex.moves.get(s.id), c, tg)));
    const inc = (c) => best(f, c);
    return {
      forced: forced(r), priv, canSwitch: !r.active?.[0]?.trapped, activeIncoming: inc(u),
      moves: (r.active?.[0]?.moves || []).map((m, i) => { const move = dex.moves.get(m.id), value = score(move, u, f); return { slot: i + 1, disabled: !!m.disabled, score: value, priority: move.priority || 0, ko: move.category !== 'Status' && value > f.hp * .9 && !(f.hp === f.maxhp && (toID(f.item) === 'focussash' || f.hasAbility('sturdy'))) }; }),
      lastPokemon: me.pokemon.filter((p) => !p.fainted).length === 1,
      switches: benched(r).map(({ i }) => ({ slot: i + 1, score: best(me.pokemon[i], f), incoming: inc(me.pokemon[i]) })),
    };
  };
  const aiAct = () => {
    if (practice) {
      for (let g = 0; g < 4 && needs(1); g++) {
        const request = req(1);
        if (forced(request)) break;
        if (!b.choose('p2', 'move 1')) break; // Splash: el saco nunca ataca.
        for (const slot of (b.sides[1].active[0]?.moveSlots || [])) slot.pp = slot.maxpp;
      }
      restorePracticeBag();
      return;
    }
    for (let g = 0; g < 8 && needs(1); g++) {
      const request = req(1);
      const choice = decide(aiView(), level);
      if (b.choose('p2', choice)) continue;
      // Último recurso legal: la IA nunca debe bloquear la resolución del turno.
      if (forced(request)) {
        const first = benched(request)[0];
        if (first) b.choose('p2', `switch ${first.i + 1}`);
      } else {
        const firstMove = (request.active?.[0]?.moves || []).findIndex((m) => !m.disabled && m.pp > 0);
        if (firstMove >= 0) b.choose('p2', `move ${firstMove + 1}`);
        else b.choose('p2', 'default');
      }
    }
  };
  const hazardList = (s) => Object.entries(s.sideConditions || {}).filter(([id]) => ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb'].includes(id)).map(([id, v]) => ({ id, layers: v.layers || 1 }));
  const sideConditionList = (s) => Object.entries(s.sideConditions || {}).filter(([id]) => ['reflect', 'lightscreen', 'auroraveil', 'safeguard', 'mist', 'tailwind', 'wideguard', 'quickguard', 'craftyshield', 'matblock'].includes(id)).map(([id, v]) => ({ id, turns: v.duration || 0 }));
  const itemStatMultiplier = (p, stat) => {
    const item = toID(p.item), species = toID(p.species.name);
    if (item === 'choicescarf' && stat === 'spe') return 1.5;
    if (item === 'choiceband' && stat === 'atk') return 1.5;
    if (item === 'choicespecs' && stat === 'spa') return 1.5;
    if (item === 'assaultvest' && stat === 'spd') return 1.5;
    if (item === 'eviolite' && p.species.nfe && (stat === 'def' || stat === 'spd')) return 1.5;
    if (item === 'lightball' && species === 'pikachu' && (stat === 'atk' || stat === 'spa')) return 2;
    if (item === 'thickclub' && ['cubone', 'marowak'].includes(species) && stat === 'atk') return 2;
    if (item === 'deepseatooth' && species === 'clamperl' && stat === 'spa') return 2;
    if (item === 'deepseascale' && species === 'clamperl' && stat === 'spd') return 2;
    if (item === 'quickpowder' && species === 'ditto' && stat === 'spe') return 2;
    if (item === 'metalpowder' && species === 'ditto' && (stat === 'def' || stat === 'spd')) return 1.5;
    if (item === 'souldew' && ['latias', 'latios'].includes(species) && (stat === 'spa' || stat === 'spd')) return 1.2;
    if (['ironball', 'machobrace', 'powerweight', 'powerbracer', 'powerbelt', 'powerlens', 'powerband', 'poweranklet'].includes(item) && stat === 'spe') return 0.5;
    return 1;
  };
  const side = (i) => b.sides[i].pokemon.map((p) => ({
    name: p.name, species: p.species.name, gender: p.gender || 'N', nature: p.set?.nature || '',
    evs: { ...(p.set?.evs || {}) }, ivs: { ...(p.set?.ivs || {}) }, level: p.level,
    hp: p.hp, max: p.maxhp, status: p.status, fainted: p.fainted, active: p.isActive,
    types: p.getTypes(), stats: { hp: p.maxhp, ...p.storedStats },
    itemStats: Object.fromEntries(['atk', 'def', 'spa', 'spd', 'spe'].map((stat) => [stat, Math.floor(p.storedStats[stat] * itemStatMultiplier(p, stat))]).concat([['hp', p.maxhp]])),
    boosts: { ...p.boosts }, volatiles: Object.fromEntries(Object.keys(p.volatiles || {}).map((id) => [id, true])),
    ability: p.getAbility().name, item: p.item ? dex.items.get(p.item).name : '',
    moves: p.moveSlots.map((s) => { const m = dex.moves.get(s.id); return { name: m.name, type: m.type, pp: s.pp, maxpp: s.maxpp }; })
  }));
  return {
    act(choice) { if (!needs(0) || !b.choose('p1', choice)) return false; aiAct(); restorePracticeBag(); return true; },
    events() { const l = b.log.slice(cursor); cursor = b.log.length; return l; },
    state() {
      const r = req(0), live = !!r && !r.wait, a = live && r.active?.[0];
      return {
        turn: b.turn, ended: b.ended, winner: b.winner, practice, me: side(0), foe: side(1), hazards: { me: hazardList(b.sides[0]), foe: hazardList(b.sides[1]) }, sideConditions: { me: sideConditionList(b.sides[0]), foe: sideConditionList(b.sides[1]) }, weather: b.field.weather || '', terrain: b.field.terrain || '', forced: live && forced(r), canAct: needs(0),
        moves: a ? a.moves.map((m, i) => ({ slot: i + 1, name: m.move, pp: m.pp, max: m.maxpp, disabled: !!m.disabled, type: dex.moves.get(m.id).type, power: dex.moves.get(m.id).basePower, acc: dex.moves.get(m.id).accuracy === true ? 0 : dex.moves.get(m.id).accuracy, fx: effectText(dex.moves.get(m.id)) })) : [],
        canSwitch: live && !(a && a.trapped), switches: live ? benched(r).map(({ i }) => i + 1) : [],
      };
    },
  };
}


// Datos visuales para el motor 2D: cada movimiento hereda el color de su tipo y su categoría.
const MOVE_FX_COLORS = { Normal: '#d8d2bd', Fire: '#ff7138', Water: '#48b9ff', Electric: '#ffe34d', Grass: '#68d66b', Ice: '#9af4f1', Fighting: '#f05b50', Poison: '#c36be8', Ground: '#d9a34a', Flying: '#a9c5ff', Psychic: '#ff78b7', Bug: '#b7c943', Rock: '#c4ae72', Ghost: '#9a82df', Dragon: '#8b75ff', Dark: '#8b8290', Steel: '#b8c6d8', Fairy: '#ff9fd0' };
export const POKEMON_NATURES = ['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
/** Datos válidos para el editor persistente de la colección. */
/** Devuelve cuatro movimientos de la learnset Gen 9, priorizando STAB, potencia y cobertura. */
export function buildSpeciesMoveset(speciesName) {
  const species = dex.species.get(speciesName);
  const previousSpecies = previousDex.species.get(speciesName);
  if (!species.exists) throw new Error('No existe el Pokémon ' + speciesName + '.');
  const moveIds = new Set([
    ...dex.species.getMovePool(species.id),
    ...(previousSpecies.exists ? previousDex.species.getMovePool(previousSpecies.id) : []),
  ]);
  let allMoves = [...moveIds].map((id) => dex.moves.get(id)).filter((move) => move.exists && !['Unobtainable', 'LGPE'].includes(move.isNonstandard));
  // En custom game también hay especies de una sola etapa con learnsets mínimos (Ditto, Unown).
  // Para que sigan siendo utilizables, solo en esos casos se amplía al repertorio estándar de Gen 9.
  if (allMoves.length < 4) allMoves = dex.moves.all().filter((move) => move.exists && move.num > 0 && !['Unobtainable','LGPE'].includes(move.isNonstandard) && !move.isZ && !move.isMax);
  const pool = allMoves.filter((move) => move.category !== 'Status' && move.basePower >= 30
    && (move.accuracy === true || move.accuracy >= 75));
  const stats = species.baseStats || {};
  const bestAttack = Math.max(stats.atk || 0, stats.spa || 0, 1);
  const selected = [], remaining = [...pool];
  while (selected.length < 4 && remaining.length) {
    remaining.sort((a, b) => {
      const score = (move) => {
        const offense = move.category === 'Physical' ? (stats.atk || 0) : (stats.spa || 0);
        const accuracy = move.accuracy === true ? 1 : move.accuracy / 100;
        const stab = species.types.includes(move.type) ? 1.5 : 1;
        const repeatedType = selected.some((picked) => picked.type === move.type) ? 0.72 : 1;
        const repeatedCategory = selected.some((picked) => picked.category === move.category) ? 0.96 : 1;
        return move.basePower * stab * accuracy * (offense / bestAttack) * repeatedType * repeatedCategory + (move.priority || 0) * 8;
      };
      return score(b) - score(a);
    });
    selected.push(remaining.shift());
  }
  if (selected.length < 4) {
    const statusMoves = allMoves.filter((move) => move.category === 'Status').sort((a, b) => (b.basePower || 0) - (a.basePower || 0));
    for (const move of statusMoves) { if (selected.length === 4) break; selected.push(move); }
  }
  if (selected.length < 4) throw new Error('No se han podido encontrar cuatro movimientos legales para ' + speciesName + '.');
  return selected.map((move) => move.name);
}

/** Datos válidos para el editor persistente de la colección. */
export function getPokemonEditorData(speciesName) {
  const species = dex.species.get(speciesName), previousSpecies = previousDex.species.get(speciesName);
  if (!species.exists) throw new Error('Pokémon no válido para configurar.');
  const learnset = [...new Set([...(dex.species.getMovePool(species.id) || []), ...(previousSpecies.exists ? previousDex.species.getMovePool(previousSpecies.id) : [])])];
  let available = learnset.map((id) => dex.moves.get(id)).filter((move) => move.exists && move.num > 0 && move.gen <= 9 && !['Unobtainable','LGPE'].includes(move.isNonstandard) && !move.isZ && !move.isMax);
  if (available.length < 4) available = dex.moves.all().filter((move) => move.exists && move.num > 0 && !['Unobtainable','LGPE'].includes(move.isNonstandard) && !move.isZ && !move.isMax);
  const moves = available.map((move) => ({ id: move.name, name: move.name, type: move.type, category: move.category })).sort((a, b) => a.name.localeCompare(b.name));
  return { species: species.name, baseStats: { ...species.baseStats }, moves, natures: [...POKEMON_NATURES] };
}

export function moveVisual(name) {
  const move = dex.moves.get(name);
  const type = move.exists ? move.type : 'Normal';
  return { exists: move.exists, name: move.name, type, category: move.exists ? move.category : 'Physical', color: MOVE_FX_COLORS[type] || MOVE_FX_COLORS.Normal };
}
