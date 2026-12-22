import { it, expect } from 'vitest';
import { Dex } from '@pkmn/sim';
import { createBattle } from '../src/engine/index.js';
import { decide, LEVELS } from '../src/ai/index.js';
import { newPlayerTeam } from '../src/game/team.js';
import { TRAINERS, trainerTeam } from '../src/data/trainers/index.js';
import { translate } from '../src/engine/log.js';
import { snap, applyFx } from '../src/game/playback.js';
const norm = (o) => JSON.stringify(Object.entries(o).sort());
const act = (a) => a.find((p) => p.active) || a[0];
const baseSpecies = (name) => Dex.forGen(9).species.get(name).baseSpecies;
it('la reproducción por pasos termina cada turno en el mismo estado que el motor', () => {
  const bad = [];
  for (let g = 0; g < 6; g++) {
    const b = createBattle({ playerTeam: newPlayerTeam(), foeTeam: trainerTeam(TRAINERS[0], 4), decide, level: LEVELS[3] });
    b.events(); let n = 0;
    while (!b.state().ended && n++ < 300) {
      const before = b.state();
      b.act(before.forced ? `switch ${before.switches[0]}` : `move ${Math.max(1, before.moves.findIndex((m) => !m.disabled) + 1)}`);
      const after = b.state(), D = snap(before), look = (side, sp) => after[side].find((p) => p.species === sp);
      translate(b.events(), 'Cintia').forEach((st) => applyFx(D, st.fx, look));
      const am = act(after.me), af = act(after.foe);
      const meIsIllusion = am.ability === 'Illusion' && baseSpecies(D.me.species) !== baseSpecies(am.species);
      const meBothFainted = D.me.hp <= 0 && am.hp <= 0;
      if ((!meBothFainted && !meIsIllusion && baseSpecies(D.me.species) !== baseSpecies(am.species)) || D.me.hp !== am.hp) bad.push(`tuyo t${after.turn}: ${D.me.species} ${D.me.hp} / motor ${am.species} ${am.hp}`);
      const foeIsIllusion = af.ability === 'Illusion' && baseSpecies(D.foe.species) !== baseSpecies(af.species);
      if ((!foeIsIllusion && baseSpecies(D.foe.species) !== baseSpecies(af.species)) || Math.abs(D.foe.hp / D.foe.max - af.hp / af.max) > 0.011) bad.push(`rival t${after.turn}: ${D.foe.species} ${D.foe.hp}/${D.foe.max} / motor ${af.species} ${af.hp}/${af.max}`);
      if (norm(D.fb) !== norm(Object.fromEntries(after.foe.map((p) => [p.species, p.fainted])))) bad.push(`bolitas t${after.turn}`);
    }
  }
  expect(bad.slice(0, 5)).toEqual([]);
});


it('conserva las pantallas defensivas al iniciar y terminar Reflejo, Pantalla de Luz y Velo Aurora', () => {
  const D = snap({
    turn: 1, weather: '', terrain: '',
    sideConditions: { me: [], foe: [] },
    me: [{ active: true, hp: 100, max: 100, boosts: {}, volatiles: {} }],
    foe: [{ active: true, hp: 100, max: 100, boosts: {}, volatiles: {} }],
  });
  applyFx(D, ['-sidestart', 'p1: Jugador', 'move: Reflect']);
  applyFx(D, ['-sidestart', 'p1: Jugador', 'move: Light Screen']);
  applyFx(D, ['-sidestart', 'p2: Rival', 'move: Aurora Veil']);
  expect(D.sideConditions.me.map((x) => x.id)).toEqual(['reflect', 'lightscreen']);
  expect(D.sideConditions.foe.map((x) => x.id)).toEqual(['auroraveil']);
  applyFx(D, ['-sideend', 'p1: Jugador', 'move: Reflect']);
  expect(D.sideConditions.me.map((x) => x.id)).toEqual(['lightscreen']);
  expect(D.sideConditions.foe.map((x) => x.id)).toEqual(['auroraveil']);
});


it('el traductor conserva los eventos de inicio y fin de Reflejo para animar la barrera', () => {
  const events = translate([
    '|-sidestart|p1: Jugador|move: Reflect',
    '|-sideend|p1: Jugador|move: Reflect',
  ], 'Rival');
  expect(events[0].txt).toContain('Reflejo');
  expect(events[0].fx).toEqual(['-sidestart', 'p1: Jugador', 'move: Reflect']);
  expect(events[1].fx).toEqual(['-sideend', 'p1: Jugador', 'move: Reflect']);
});


it('el estado real del combate expone Reflejo activo en el lado correcto', () => {
  const set = (species, moves) => ({
    species, level: 50, ability: 'Soundproof', nature: 'Serious', moves,
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  });
  const battle = createBattle({
    playerTeam: [set('Mr. Mime', ['Reflect', 'Light Screen', 'Aurora Veil'])],
    foeTeam: [set('Pikachu', ['Tackle'])],
    decide, level: LEVELS[3],
  });
  expect(battle.state().sideConditions.me).toEqual([]);
  expect(battle.act('move 1')).toBe(true);
  expect(battle.events().some((line) => line.includes('|-sidestart|p1:'))).toBe(true);
  expect(battle.state().sideConditions.me.map((entry) => entry.id)).toContain('reflect');
});

it('activa y retira el sprite de Sustituto durante la reproducción', () => {
  const D = snap({
    turn: 1, weather: '', terrain: '', sideConditions: { me: [], foe: [] },
    me: [{ active: true, hp: 100, max: 100, boosts: {}, volatiles: {} }],
    foe: [{ active: true, hp: 100, max: 100, boosts: {}, volatiles: {} }],
  });
  applyFx(D, ['-start', 'p1a: Pikachu', 'Substitute']);
  expect(D.me.volatiles.substitute).toBeTruthy();
  applyFx(D, ['-end', 'p1a: Pikachu', 'Substitute']);
  expect(D.me.volatiles.substitute).toBeUndefined();
});

it('detecta el número de golpes de un movimiento múltiple para repetir su coreografía', () => {
  const steps = translate([
    '|move|p1a: Pikachu|Fury Attack|p2a: Snorlax',
    '|-damage|p2a: Snorlax|90/100',
    '|-damage|p2a: Snorlax|80/100',
    '|-damage|p2a: Snorlax|70/100',
    '|-damage|p2a: Snorlax|60/100',
    '|faint|p2a: Snorlax',
    '|-hitcount|p2a: Snorlax|4',
  ], 'Rival');
  expect(steps.find((step) => step.fx[0] === 'move')?.hits).toBe(4);
});

it('el estado del motor conserva Sustituto después de resolver el turno', () => {
  const set = (species, moves) => ({
    species, level: 50, ability: 'Static', nature: 'Serious', moves,
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  });
  const battle = createBattle({
    playerTeam: [set('Pikachu', ['Substitute'])],
    foeTeam: [set('Snorlax', ['Splash'])],
    decide, level: LEVELS[3],
  });
  expect(battle.act('move 1')).toBe(true);
  expect(battle.state().me[0].volatiles.substitute).toBe(true);
});
