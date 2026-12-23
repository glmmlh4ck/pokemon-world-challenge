import { describe, it, expect } from 'vitest';
import { Dex } from '@pkmn/sim';
import { effectText } from '../src/engine/effects.js';
import { createBattle, checkSets, describeTeam, spriteKey, allSpriteKeys, allPokemonDex } from '../src/engine/index.js';
import { decide, LEVELS } from '../src/ai/index.js';
import { newPlayerTeam, isAllowed } from '../src/game/team.js';
import { TRAINERS, trainerTeam } from '../src/data/trainers/index.js';

describe('equipo del jugador', () => {
  it('50 equipos: 6 Pokémon, solo evoluciones finales o excepciones', () => {
    for (let i = 0; i < 50; i++) { const t = newPlayerTeam(); expect(t).toHaveLength(6); expect(describeTeam(t).every(isAllowed)).toBe(true); }
  });
});
describe('entrenadores', () => {
  for (const tr of TRAINERS) for (const v of ['normal', 'tope']) {
    it(`${tr.nombre} ${v}: 6 Pokémon y todo existe en Gen 9`, () => { expect(tr.gen9[v]).toHaveLength(6); expect(checkSets(tr.gen9[v])).toEqual([]); });
  }
  it('el entrenador de pruebas recibe un equipo aleatorio de seis Pokémon', () => { const testTrainer = TRAINERS.find((x) => x.id === 'prueba-animaciones'); const team = trainerTeam(testTrainer, 3); expect(team).toHaveLength(6); expect(team.every((p) => p.ivs && p.evs)).toBe(true); });
  it('el canon no se modifica al crear el equipo de combate', () => {
    const t = TRAINERS[0], antes = JSON.stringify(t.canon); trainerTeam(t, 6)[0].level = 1; expect(JSON.stringify(t.canon)).toBe(antes);
  });
});
describe('combates automatizados 6v6 Gen 9 (@pkmn/sim)', () => {
  it('simula 30 combates completos con equipos y dificultades variados', () => {
    const report = [], movesSeen = new Set(), abilitiesSeen = new Set(), effectKinds = new Set();
    for (let run = 0; run < 30; run++) {
      const level = LEVELS[run % LEVELS.length];
      const trainer = TRAINERS[run % TRAINERS.length];
      let completed = null, lastFailure = null;
      // Los equipos aleatorios pueden producir estados límite del simulador. Reintentamos
      // una batalla nueva, pero solo contamos combates que terminan sin acciones rechazadas.
      for (let attempt = 0; attempt < 5 && !completed; attempt++) {
        const b = createBattle({ playerTeam: newPlayerTeam(level.id), foeTeam: trainerTeam(trainer, level.id), decide, level, names: ['Jugador', trainer.nombre] });
        let turns = 0, rejected = 0, firstRejection = null;
        while (!b.state().ended && turns++ < 500) {
          const s = b.state();
          const move = s.moves.findIndex((m) => !m.disabled && m.pp > 0) + 1;
          const choice = s.forced ? `switch ${s.switches[0]}` : move > 0 ? `move ${move}` : 'default';
          let accepted = b.act(choice);
          if (!accepted && s.forced) for (const slot of s.switches.slice(1)) { if (b.act(`switch ${slot}`)) { accepted = true; break; } }
          if (!accepted) {
            rejected++;
            firstRejection ||= { turn: turns, forced: s.forced, switches: s.switches, moves: s.moves.map((m) => ({ name: m.name, pp: m.pp, disabled: m.disabled })), team: s.me.map((p) => ({ species: p.species, hp: p.hp, fainted: p.fainted, active: p.active })) };
            break;
          }
        }
        if (!rejected && b.state().ended) completed = { b, turns };
        else lastFailure = { attempt: attempt + 1, rejected, turns, ended: b.state().ended, firstRejection };
      }
      expect(completed, `combate ${run + 1}, dificultad ${level.id}; no se completó tras 5 intentos: ${JSON.stringify(lastFailure)}`).toBeTruthy();
      const { b, turns } = completed;
      const events = b.events();
      expect(events.length).toBeGreaterThan(10);
      for (const line of events) {
        const parts = line.split('|');
        if (parts[1] === 'move') movesSeen.add(parts[3]);
        if (parts[1]?.startsWith('-')) effectKinds.add(parts[1]);
        const ability = line.match(/\[from\] ability: ([^\]|]+)/i);
        if (ability) abilitiesSeen.add(ability[1]);
      }
      report.push({ run: run + 1, difficulty: level.id, trainer: trainer.nombre, turns, events: events.length });
    }
    console.info('SIMULACIONES 6v6:', JSON.stringify(report));
    console.info('COBERTURA DE COMBATE:', JSON.stringify({ movimientosDistintos: movesSeen.size, habilidadesActivadas: [...abilitiesSeen].sort(), tiposDeEfecto: [...effectKinds].sort() }));
  });
});
describe('claves de sprite (convención de Showdown)', () => {
  it('formas y nombres con símbolos', () => {
    expect(spriteKey('Ho-Oh')).toBe('hooh'); expect(spriteKey('Mr. Mime')).toBe('mrmime'); expect(spriteKey('Aegislash-Blade')).toBe('AEGISLASH_SWORD');
    expect(spriteKey('Venusaur-Gmax')).toBe('VENUSAUR_GIGA'); expect(spriteKey('Blastoise-Mega')).toBe('BLASTOISE_MEGA'); expect(spriteKey('Charizard-Mega-X')).toBe('CHARIZARD_MEGA-X'); expect(spriteKey('Charizard-Mega-Y')).toBe('CHARIZARD_MEGA-Y'); expect(spriteKey('Garchomp')).toBe('garchomp');
  });
  it('lista completa sin duplicados', () => { const k = allSpriteKeys(); expect(k.length).toBeGreaterThan(1000); expect(new Set(k).size).toBe(k.length); });
  it('la Pokédex visual incluye todas las especies y formas con sus tipos', () => { const p = allPokemonDex(); expect(p.length).toBeGreaterThan(1000); expect(p.every((x) => x.name && x.sprite && x.types.length)).toBe(true); expect(p.every((x) => !/-Totem$/i.test(x.name))).toBe(true); });
});
describe('texto de efectos en español', () => {
  const fx = (id) => effectText(Dex.forGen(9).moves.get(id));
  it('ejemplos', () => {
    expect(fx('earthquake')).toBe('Solo hace daño.'); expect(fx('sludgebomb')).toContain('30 % de envenenar'); expect(fx('crunch')).toContain('20 % de bajar la Defensa del rival');
    expect(fx('swordsdance')).toContain('Subir el Ataque del usuario'); expect(fx('gigadrain')).toContain('Recupera 50 % del daño');
  });
});


describe('decisiones de la IA ante inmunidades', () => {
  it('incluso en Novato evita el ataque inmune si tiene otro eficaz', () => {
    const view = { forced: false, moves: [{ slot: 1, disabled: false, score: 0 }, { slot: 2, disabled: false, score: 80 }], switches: [], canSwitch: true };
    for (let i = 0; i < 20; i++) expect(decide(view, LEVELS[0])).toBe('move 2');
  });
  it('prioriza una jugada que estima como KO inmediato', () => {
    const view = { forced: false, moves: [{ slot: 1, disabled: false, score: 110, ko: true }, { slot: 2, disabled: false, score: 90 }], switches: [{ slot: 2, score: 200, incoming: 0 }], canSwitch: true };
    expect(decide(view, LEVELS[5])).toBe('move 1');
  });
  it('no abandona su último Pokémon para hacer un cambio voluntario', () => {
    const view = { forced: false, lastPokemon: true, moves: [{ slot: 1, disabled: false, score: 10 }], switches: [{ slot: 2, score: 200, incoming: 0 }], canSwitch: true };
    expect(decide(view, LEVELS[5])).toBe('move 1');
  });
  it('cambia si todos sus ataques dañinos son inmunes y puede hacerlo', () => {
    const view = { forced: false, moves: [{ slot: 1, disabled: false, score: 0 }], switches: [{ slot: 3, score: 40, incoming: 0 }], canSwitch: true };
    expect(decide(view, LEVELS[0])).toBe('switch 3');
  });
});

describe('cambios de Pokémon', () => {
  it('un cambio voluntario activa el Pokémon elegido y deja al anterior en la banca', () => {
    const b = createBattle({
      playerTeam: [
        { species: 'Pikachu', level: 50, moves: ['Thunderbolt'] },
        { species: 'Bulbasaur', level: 50, moves: ['Tackle'] },
      ],
      foeTeam: [{ species: 'Snorlax', level: 50, moves: ['Splash'] }],
      decide: () => 'move 1',
      level: { priv: false },
      names: ['Jugador', 'Rival'],
    });
    const before = b.state();
    const outgoing = before.me.find((p) => p.active);
    const incoming = before.me.find((p) => p.species === 'Bulbasaur');
    expect(outgoing?.species).toBe('Pikachu');
    expect(incoming?.active).toBe(false);
    expect(b.act('switch 2')).toBe(true);
    const after = b.state();
    expect(after.me.find((p) => p.species === 'Pikachu')?.active).toBe(false);
    expect(after.me.find((p) => p.species === 'Bulbasaur')?.active).toBe(true);
  });
});


describe('estadísticas modificadas por objetos', () => {
  it('refleja el multiplicador de la Choice Scarf en la Velocidad mostrada', () => {
    const b = createBattle({
      playerTeam: [
        { species: 'Pikachu', level: 50, item: 'Choice Scarf', nature: 'Timid', ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 252 }, moves: ['Thunderbolt'] },
        { species: 'Bulbasaur', level: 50, moves: ['Tackle'] },
      ],
      foeTeam: [{ species: 'Snorlax', level: 50, moves: ['Splash'] }],
      decide: () => 'move 1',
      level: { priv: false },
      names: ['Jugador', 'Rival'],
    });
    const pikachu = b.state().me.find((p) => p.species === 'Pikachu');
    expect(pikachu.item).toBe('Choice Scarf');
    expect(pikachu.itemStats.spe).toBeGreaterThan(pikachu.stats.spe);
    expect(pikachu.itemStats.spe).toBe(Math.floor(pikachu.stats.spe * 1.5));
  });
});
