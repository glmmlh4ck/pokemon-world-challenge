import { describe, it, expect } from 'vitest';
import { applyFx } from '../src/game/playback.js';
import { translate } from '../src/engine/log.js';
import { createBattle } from '../src/engine/index.js';

const makeState = () => ({
  turn: 4,
  me: { species: 'Gengar', hp: 100, max: 100, item: 'Lum Berry', volatiles: {}, boosts: {} },
  foe: { species: 'Snorlax', hp: 200, max: 200, item: 'Leftovers', volatiles: {}, boosts: {} },
  fb: {},
});
const look = () => ({});

describe('regresión de mecánicas y reproducción visual', () => {
  it('la confusión no desaparece en el mismo turno en que se aplica', () => {
    const d = makeState();
    applyFx(d, ['-start', 'p1a: Gengar', 'move: Confusion'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion'], look);
    expect(d.me.volatiles.confusion).toBeDefined();
    applyFx(d, ['turn', '', '5'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion'], look);
    expect(d.me.volatiles.confusion).toBeUndefined();
  });

  it('una baya puede curar la confusión inmediatamente', () => {
    const d = makeState();
    applyFx(d, ['-start', 'p1a: Gengar', 'move: Confusion'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion', '[from] item: Lum Berry'], look);
    expect(d.me.volatiles.confusion).toBeUndefined();
  });

  it('Desarme actualiza el objeto y conserva cuál se ha perdido', () => {
    const d = makeState();
    applyFx(d, ['-enditem', 'p2a: Snorlax', 'Leftovers', '[from] move: Knock Off'], look);
    expect(d.foe.item).toBe('');
    expect(d.foe.removedItem).toBe('Leftovers');
  });

  it('el historial identifica el objeto quitado con Desarme', () => {
    const [entry] = translate(['|-enditem|p2a: Snorlax|Leftovers|[from] move: Knock Off'], 'Cintia');
    expect(entry.txt).toMatch(/perdió/i);
    expect(entry.txt).toMatch(/Leftovers/i);
    expect(entry.txt).toMatch(/Desarme|Knock Off/i);
  });
});


describe('formato del historial y cálculo de daño', () => {
  it('identifica al Pokémon rival con el nombre de su entrenador', () => {
    const entries = translate([
      '|switch|p2a: Alakazam|Alakazam, L50|100/100',
      '|move|p2a: Alakazam|Psychic|p1a: Snorlax',
    ], 'Azul');
    expect(entries.find((entry) => entry.cls === 'rival-action').txt).toBe('Alakazam de Azul usó Psíquico.');
  });

  it('añade al movimiento el porcentaje de PS perdido por el objetivo', () => {
    const entries = translate([
      '|switch|p2a: Alakazam|Alakazam, L50|100/100',
      '|switch|p1a: Snorlax|Snorlax, L50|200/200',
      '|move|p2a: Alakazam|Psychic|p1a: Snorlax',
      '|-damage|p1a: Snorlax|140/200',
    ], 'Azul');
    expect(entries.find((entry) => entry.cls === 'rival-action').txt).toContain('Quitó un 30% de PS.');
  });

  it('suma el daño de todos los impactos de un movimiento múltiple', () => {
    const entries = translate([
      '|switch|p2a: Cloyster|Cloyster, L50|100/100',
      '|switch|p1a: Snorlax|Snorlax, L50|200/200',
      '|move|p2a: Cloyster|Icicle Spear|p1a: Snorlax',
      '|-damage|p1a: Snorlax|180/200',
      '|-damage|p1a: Snorlax|160/200',
      '|-damage|p1a: Snorlax|140/200',
      '|-hitcount|p1a: Snorlax|3',
    ], 'Azul');
    expect(entries.find((entry) => entry.cls === 'rival-action').txt).toContain('Quitó un 30% de PS.');
  });
});


  it('calcula el porcentaje también cuando el historial empieza a mitad del combate', () => {
    const entries = translate([
      '|move|p1a: Gengar|Shadow Ball|p2a: Snorlax',
      '|-damage|p2a: Snorlax|150/200',
    ], 'Azul', {
      me: [{ active: true, name: 'Gengar', hp: 100, max: 100 }],
      foe: [{ active: true, name: 'Snorlax', hp: 200, max: 200 }],
    });
    expect(entries.find((entry) => entry.cls === 'player-action').txt).toContain('Quitó un 25% de PS.');
  });


  it('la reproducción refleja la transformación de Ditto', () => {
    const d = makeState();
    d.me.species = 'Ditto';
    const lookUp = (side, species) => side === 'foe' && species === 'Rhydon'
      ? { species: 'Rhydon', types: ['Ground', 'Rock'], moves: [{ name: 'Earthquake' }] }
      : {};
    applyFx(d, ['-transform', 'p1a: Ditto', 'p2a: Rhydon'], lookUp);
    expect(d.me.species).toBe('Rhydon');
    expect(d.me.types).toEqual(['Ground', 'Rock']);
  });


describe('Paradoja: Paleosíntesis y Carga Cuark (simulador real)', () => {
  const paradox = (species, ability, item = '') => ({
    species, ability, item, level: 50, moves: ['Tackle'],
    nature: 'Serious', ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  });
  const setter = (species, ability) => ({
    species, ability, level: 50, moves: ['Tackle'],
    nature: 'Serious', ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  });
  const battle = (lead, support = setter('Pikachu', 'Static')) => createBattle({
    playerTeam: [lead, setter('Pikachu', 'Static'), setter('Pikachu', 'Static'), setter('Pikachu', 'Static'), setter('Pikachu', 'Static'), setter('Pikachu', 'Static')],
    foeTeam: [support, setter('Pikachu', 'Static'), setter('Pikachu', 'Static'), setter('Pikachu', 'Static'), setter('Pikachu', 'Static'), setter('Pikachu', 'Static')],
    names: ['Prueba', 'Rival'],
  });
  const activation = (b) => b.events().join('\n');

  it('Paleosíntesis NO se activa sin sol ni Energía Potenciadora', () => {
    const b = battle(paradox('Great Tusk', 'Protosynthesis'));
    expect(activation(b)).not.toMatch(/Protosynthesis/i);
    expect(b.state().me[0].item).toBe('');
  });

  it('Paleosíntesis se activa con sol y no consume objeto', () => {
    const b = battle(paradox('Great Tusk', 'Protosynthesis'), setter('Torkoal', 'Drought'));
    expect(activation(b)).toMatch(/Protosynthesis/i);
    expect(b.state().me[0].item).toBe('');
  });

  it('Paleosíntesis se activa con Energía Potenciadora y la consume', () => {
    const b = battle(paradox('Great Tusk', 'Protosynthesis', 'Booster Energy'));
    expect(activation(b)).toMatch(/Protosynthesis/i);
    expect(b.state().me[0].item).toBe('');
  });

  it('Carga Cuark NO se activa sin campo eléctrico ni Energía Potenciadora', () => {
    const b = battle(paradox('Iron Bundle', 'Quark Drive'));
    expect(activation(b)).not.toMatch(/Quark Drive/i);
    expect(b.state().me[0].item).toBe('');
  });

  it('Carga Cuark se activa con campo eléctrico y no consume objeto', () => {
    const b = battle(paradox('Iron Bundle', 'Quark Drive'), setter('Pincurchin', 'Electric Surge'));
    expect(activation(b)).toMatch(/Quark Drive/i);
    expect(b.state().me[0].item).toBe('');
  });

  it('Carga Cuark se activa con Energía Potenciadora y la consume', () => {
    const b = battle(paradox('Iron Bundle', 'Quark Drive', 'Booster Energy'));
    expect(activation(b)).toMatch(/Quark Drive/i);
    expect(b.state().me[0].item).toBe('');
  });
});


describe('mensajes de habilidades Paradoja', () => {
  it('no anuncia el fin de Paleosíntesis si nunca se activó', () => {
    const log = translate(['|-end|p2a: Great Tusk|Protosynthesis', '|faint|p2a: Great Tusk'], 'Rival');
    expect(log.map((x) => x.txt).join(' ')).not.toContain('Paleosíntesis');
  });
  it('solo anuncia el fin después de una activación real', () => {
    const log = translate(['|-activate|p2a: Great Tusk|ability: Protosynthesis|atk', '|-end|p2a: Great Tusk|Protosynthesis'], 'Rival');
    expect(log.map((x) => x.txt).join(' ')).toContain('Terminó la activación de Paleosíntesis');
  });
});


describe('mensajes de habilidades, objetos, clima y terrenos', () => {
  it('muestra la activación de Intimidación y el descenso de Ataque causado por ella', () => {
    const log = translate([
      '|-ability|p1a: Incineroar|Intimidate|boost',
      '|-unboost|p2a: Gengar|atk|1|[from] ability: Intimidate|[of] p1a: Incineroar',
    ], 'Rival');
    expect(log.map((x) => x.txt).join(' ')).toContain('Intimidación');
    expect(log.map((x) => x.txt).join(' ')).toMatch(/Ataque.*baja.*Intimidación/i);
  });
  it('identifica Sequía, Llovizna y los terrenos', () => {
    const log = translate([
      '|-weather|SunnyDay|[from] ability: Drought|[of] p1a: Torkoal',
      '|-weather|RainDance|[from] ability: Drizzle|[of] p2a: Pelipper',
      '|-fieldstart|move: Electric Terrain',
      '|-fieldend|move: Electric Terrain',
      '|-weather|Snow',
    ], 'Rival').map((x) => x.txt).join(' ');
    expect(log).toContain('Sequía');
    expect(log).toContain('Llovizna');
    expect(log).toContain('Campo eléctrico');
    expect(log).toContain('Terminó Campo eléctrico');
    expect(log).toContain('nieve');
  });
  it('traduce Cambio Táctico al cambiar de forma', () => {
    const log = translate(['|-formechange|p1a: Aegislash|Aegislash-Blade|[from] ability: Stance Change'], 'Rival');
    expect(log[0].txt).toContain('Cambio Táctico');
  });
  it('distingue consumir una baya de perder un objeto por Desarme', () => {
    const [entry] = translate(['|-enditem|p1a: Gengar|Sitrus Berry|[eat]'], 'Rival');
    expect(entry.txt).toMatch(/consumió/i);
    expect(entry.txt).toMatch(/Baya Zidra|Sitrus Berry/i);
  });
  it('reproduce el clima y el terreno como estado persistente', () => {
    const d = makeState();
    applyFx(d, ['-weather', 'RainDance'], look);
    applyFx(d, ['-fieldstart', 'move: Electric Terrain'], look);
    expect(d.weather).toBe('RainDance');
    expect(d.terrain).toBe('Electric');
    applyFx(d, ['-weather', 'none'], look);
    applyFx(d, ['-fieldend', 'move: Electric Terrain'], look);
    expect(d.weather).toBe('');
    expect(d.terrain).toBe('');
  });
});
