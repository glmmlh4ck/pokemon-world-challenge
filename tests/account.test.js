// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addPokemonToCollection, creditPB, exportSave, getSaveSummary, importSave, loadSave, purchasePokemon, purchaseTrainerSkin, readBackup, saveProfile, recordBattleResult, getDifficultyProgress, spendPB, validateSave, startRegionalTournament, setRegionalTournamentDifficulty, recordRegionalTournamentWin, abandonRegionalTournament, getRegionalTournamentProgress, grantRegionalTournamentTeam, setRegionalTournamentTeam, updatePokemonConfiguration, deleteSave } from '../src/game/account.js';
import { getShopCatalog } from '../src/game/shop.js';

beforeEach(() => localStorage.clear());

describe('partida local y perfil', () => {
  it('guarda movimientos, naturaleza, IVs y EVs de un Pokémon de la colección', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    addPokemonToCollection('Pikachu', 'shop');
    const config = {
      moves: ['Thunderbolt', 'Volt Switch', 'Quick Attack', 'Protect'],
      nature: 'Timid',
      ivs: { hp: 31, atk: 0, def: 31, spa: 31, spd: 31, spe: 31 },
      evs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
    };
    updatePokemonConfiguration('Pikachu', config);
    expect(loadSave().collection.pokemon.find((pokemon) => pokemon.id === 'Pikachu').pokemonConfig).toEqual(config);
    expect(() => updatePokemonConfiguration('Pikachu', { ...config, evs: { ...config.evs, hp: 6 } })).not.toThrow();
    expect(() => updatePokemonConfiguration('Pikachu', { ...config, evs: { ...config.evs, hp: 10 } })).toThrow(/510/i);
    expect(() => updatePokemonConfiguration('Pikachu', { ...config, ivs: { ...config.ivs, hp: 32 } })).toThrow(/IVs/i);
    expect(() => updatePokemonConfiguration('Pikachu', { ...config, moves: ['Thunderbolt','Thunderbolt','Quick Attack','Protect'] })).toThrow(/cuatro movimientos/i);
    expect(() => updatePokemonConfiguration('Pikachu', { ...config, moves: ['Geomancy','Volt Switch','Quick Attack','Protect'] })).toThrow(/cuatro movimientos/i);
  });

  it('abandona una liga reiniciando el avance sin perder dificultad ni victorias anteriores', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    startRegionalTournament('kanto');
    setRegionalTournamentDifficulty('kanto', 2);
    recordRegionalTournamentWin('kanto', 'brock', 0, 13);
    recordRegionalTournamentWin('kanto', 'misty', 1, 13);
    const before = getRegionalTournamentProgress('kanto');
    const after = abandonRegionalTournament('kanto');
    expect(after.currentStage).toBe(0);
    expect(after.completedStages).toEqual([]);
    expect(after.completed).toBe(false);
    expect(after.difficulty).toBe(2);
    expect(after.fullTournamentWins).toBe(before.fullTournamentWins);
    expect(() => abandonRegionalTournament('../kanto')).toThrow(/torneo regional/i);
  });

  it('regala una sola vez seis Pokémon de la región, los añade a la colección y conserva el mismo equipo', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    const team = ['Venusaur', 'Charizard', 'Blastoise', 'Nidoking', 'Gengar', 'Dragonite'];
    const first = grantRegionalTournamentTeam('kanto', team);
    expect(first.gifted).toBe(true);
    expect(first.team).toEqual(team);
    expect(loadSave().collection.pokemon.filter((pokemon) => pokemon.source === 'regional-tournament:kanto')).toHaveLength(6);
    expect(grantRegionalTournamentTeam('kanto', ['Rattata','Pidgey','Spearow','Ekans','Sandshrew','Nidoran-F']).team).toEqual(team);
    expect(loadSave().collection.pokemon.filter((pokemon) => pokemon.source === 'regional-tournament:kanto')).toHaveLength(6);
    expect(() => grantRegionalTournamentTeam('johto', team)).toThrow(/no pertenece/i);
  });
  it('acepta evoluciones posteriores y formas regionales cuya línea original pertenece a Kanto', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    const team = ['Steelix','Scizor','Kingdra','Rhyperior','Marowak-Alola','Arcanine-Hisui'];
    expect(grantRegionalTournamentTeam('kanto', team).team).toEqual(team);
    expect(() => grantRegionalTournamentTeam('johto', team)).toThrow(/no pertenece/i);
  });

  it('permite formas regionales de líneas de Johto y rechaza líneas de otras generaciones', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    const team = ['Corsola-Galar','Typhlosion-Hisui','Overqwil','Houndoom','Ampharos','Skarmory'];
    team.forEach((id) => addPokemonToCollection(id, 'shop'));
    expect(setRegionalTournamentTeam('johto', team).team).toEqual(team);
    addPokemonToCollection('Mr. Mime-Galar', 'shop');
    expect(() => setRegionalTournamentTeam('johto', ['Mr. Mime-Galar', ...team.slice(1)])).toThrow(/pertenecer a la región/i);
  });

  it('permite mezclar los Pokémon regalados con Pokémon propios de la región y bloquea otras regiones', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    const gifted = ['Venusaur', 'Charizard', 'Blastoise', 'Nidoking', 'Gengar', 'Dragonite'];
    grantRegionalTournamentTeam('kanto', gifted);
    addPokemonToCollection('Pikachu', 'shop');
    addPokemonToCollection('Cyndaquil', 'shop');
    const chosen = ['Pikachu', 'Charizard', 'Blastoise', 'Nidoking', 'Gengar', 'Dragonite'];
    expect(setRegionalTournamentTeam('kanto', chosen).team).toEqual(chosen);
    expect(getRegionalTournamentProgress('kanto').selectedTeam).toEqual(chosen);
    expect(() => setRegionalTournamentTeam('kanto', ['Pikachu', 'Cyndaquil', 'Blastoise', 'Nidoking', 'Gengar', 'Dragonite'])).toThrow(/pertenecer a la región/i);
    expect(() => setRegionalTournamentTeam('kanto', ['Pikachu', 'Charizard', 'Blastoise', 'Nidoking', 'Gengar', 'Mewtwo'])).toThrow(/colección/i);
  });
  it('crea y conserva el perfil tras recargar el módulo', async () => {
    saveProfile({ username: 'Adri', avatarId: 'cintia' });
    expect(loadSave().profile.username).toBe('Adri');
    expect(loadSave().profile.avatarId).toBe('cintia');
  });
  it('no sobrescribe una partida local dañada al intentar crear un perfil', () => {
    localStorage.setItem('pwc.save', '{corrupto');
    expect(() => saveProfile({ username: 'Jugador', avatarId: 'azul' })).toThrow(/no se sobrescribirá/i);
    expect(localStorage.getItem('pwc.save')).toBe('{corrupto');
  });
  it('valida nombre y avatar', () => {
    expect(() => saveProfile({ username: 'A', avatarId: 'cintia' })).toThrow(/2 y 20/);
    expect(() => saveProfile({ username: 'Jugador', avatarId: '' })).toThrow(/avatar/i);
  });
  it('exporta e importa la partida completa y conserva una copia anterior', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(40, 'Prueba', 'reward:test');
    const exported = exportSave();
    saveProfile({ username: 'Otro', avatarId: 'lance' });
    importSave(exported);
    expect(loadSave().profile.username).toBe('Entrenador');
    expect(readBackup().profile.username).toBe('Otro');
    expect(getSaveSummary()).toMatchObject({ username: 'Entrenador', balance: 45 });
  });
  it('rechaza JSON corrupto, versiones desconocidas e integridad incorrecta sin tocar la partida', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    expect(() => importSave('{')).toThrow(/JSON/);
    expect(() => importSave(JSON.stringify({ schemaVersion: 999 }))).toThrow(/versión/i);
    const invalid = loadSave(); invalid.wallet.balance = 999;
    expect(() => importSave(JSON.stringify(invalid))).toThrow(/saldo/i);
    expect(loadSave().profile.username).toBe('Entrenador');
  });
});

describe('monedero y colección', () => {
  it('registra recompensas de forma idempotente y nunca permite saldo negativo', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(10, 'Victoria', 'battle:1');
    creditPB(10, 'Victoria', 'battle:1');
    expect(loadSave().wallet.balance).toBe(15);
    expect(() => spendPB(16, 'Compra', 'shop:1')).toThrow(/suficientes/);
    spendPB(4, 'Compra', 'shop:1');
    expect(loadSave().wallet.balance).toBe(11);
    expect(() => spendPB(4, 'Compra repetida', 'shop:1')).toThrow(/procesado/);
  });

  it('aplica el requisito de cinco torneos completos a los legendarios en el dominio', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(5000, 'Prueba', 'reward:legendary');
    const mewtwo = getShopCatalog().find((item) => item.id === 'Mewtwo');
    expect(() => purchasePokemon('Mewtwo', mewtwo.price)).toThrow(/5 veces/);
    const save = loadSave();
    save.progression.regions.kanto = { fullTournamentWins: 5 };
    localStorage.setItem('pwc.save', JSON.stringify(save));
    purchasePokemon('Mewtwo', mewtwo.price);
    expect(loadSave().collection.pokemon.map((item) => item.id)).toContain('Mewtwo');
  });

  it('no duplica Pokémon y compra con débito atómico', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(2000, 'Prueba', 'reward:1');
    expect(addPokemonToCollection('pikachu').added).toBe(true);
    expect(addPokemonToCollection('Pikachu').added).toBe(false);
    expect(() => purchasePokemon('pikachu', 10)).toThrow(/ya forma parte/);
    const bulbasaur = getShopCatalog().find((item) => item.id === 'Bulbasaur');
    purchasePokemon('bulbasaur', bulbasaur.price);
    expect(loadSave().wallet.balance).toBe(2035 - bulbasaur.price);
    expect(loadSave().collection.pokemon.map((p) => p.id)).toEqual(['Pikachu', 'Bulbasaur']);
    expect(() => validateSave({ ...loadSave(), collection: { ...loadSave().collection, pokemon: [{ id: 'pikachu' }, { id: 'pikachu' }] } })).toThrow(/duplicados/);
  });
});

it('desbloquea Infernal solo tras ganar en Fácil, Normal y Difícil', () => {
  saveProfile({ username: 'Entrenador', avatarId: 'azul' });
  expect(getDifficultyProgress().infernalUnlocked).toBe(false);
  recordBattleResult({ id: 'easy-win', win: true, trainer: 'Brock', level: 1 });
  expect(getDifficultyProgress()).toMatchObject({ wins: { easy: true, normal: false, hard: false }, infernalUnlocked: false });
  recordBattleResult({ id: 'normal-loss', win: false, trainer: 'Misty', level: 2 });
  recordBattleResult({ id: 'daily-hard', win: true, trainer: 'Lance', level: 3, daily: true });
  recordBattleResult({ id: 'tournament-hard', win: true, trainer: 'Brock', level: 3, tournament: true });
  expect(getDifficultyProgress().infernalUnlocked).toBe(false);
  recordBattleResult({ id: 'normal-win', win: true, trainer: 'Misty', level: 2 });
  recordBattleResult({ id: 'hard-win', win: true, trainer: 'Cintia', level: 3 });
  expect(getDifficultyProgress()).toMatchObject({ wins: { easy: true, normal: true, hard: true }, infernalUnlocked: true });
 });
 
it('registra victorias y derrotas en el guardado permanente', async () => {
  const { recordBattleResult, loadSave } = await import('../src/game/account.js');
  saveProfile({ username: 'Entrenador', avatarId: 'azul' });
  recordBattleResult({ win: true, trainer: 'Lance', level: 3, daily: true, turns: 22 });
  recordBattleResult({ win: false, trainer: 'Cintia', level: 3, turns: 17 });
  expect(loadSave().history.battles).toHaveLength(2);
  expect(loadSave().history.battles.filter((battle) => battle.win)).toHaveLength(1);
});


describe('progreso de la Liga Pokémon regional', () => {
  it('guarda la dificultad elegida para reanudar la misma campaña', async () => {
    const { getRegionalTournamentProgress, startRegionalTournament, setRegionalTournamentDifficulty } = await import('../src/game/account.js');
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    startRegionalTournament('kanto');
    setRegionalTournamentDifficulty('kanto', 2);
    expect(getRegionalTournamentProgress('kanto').difficulty).toBe(2);
    expect(loadSave().progression.regions.kanto.difficulty).toBe(2);
    expect(() => setRegionalTournamentDifficulty('kanto', 5)).toThrow(/dificultad/i);
  });

  it('guarda el avance combate a combate y entrega el premio final una sola vez', async () => {
    const { getRegionalTournamentProgress, recordRegionalTournamentWin, startRegionalTournament } = await import('../src/game/account.js');
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    startRegionalTournament('kanto');
    expect(getRegionalTournamentProgress('kanto')).toMatchObject({ currentStage: 0, completed: false, fullTournamentWins: 0 });
    expect(recordRegionalTournamentWin('kanto', 'bruno', 1, 5).currentStage).toBe(0);
    recordRegionalTournamentWin('kanto', 'brock', 0, 13);
    expect(getRegionalTournamentProgress('kanto')).toMatchObject({ currentStage: 1, completedStages: ['brock'] });
    recordRegionalTournamentWin('kanto', 'brock', 0, 13);
    expect(getRegionalTournamentProgress('kanto').completedStages).toEqual(['brock']);
    const stages = ['misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni', 'lorelei', 'bruno', 'agatha', 'lance'];
    stages.forEach((id, offset) => recordRegionalTournamentWin('kanto', id, offset + 1, 13));
    const final = recordRegionalTournamentWin('kanto', 'azul', 12, 13);
    expect(final).toMatchObject({ currentStage: 13, completed: true, fullTournamentWins: 1, reward: 150, justCompleted: true });
    expect(loadSave().wallet.balance).toBe(150);
    expect(loadSave().wallet.transactions.filter((tx) => tx.reference.startsWith('tournament:kanto:completion:'))).toHaveLength(1);
    recordRegionalTournamentWin('kanto', 'azul', 4, 5);
    expect(loadSave().wallet.balance).toBe(150);
  });

  it('permite repetir una liga completada sin borrar el contador histórico de victorias', async () => {
    const { getRegionalTournamentProgress, recordRegionalTournamentWin, startRegionalTournament } = await import('../src/game/account.js');
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    startRegionalTournament('kanto');
    ['brock','misty','surge','erika','koga','sabrina','blaine','giovanni','lorelei','bruno','agatha','lance','azul'].forEach((id, index) => recordRegionalTournamentWin('kanto', id, index, 13));
    const replay = startRegionalTournament('kanto');
    expect(replay).toMatchObject({ currentStage: 0, completed: false, fullTournamentWins: 1, completedStages: [] });
    expect(getRegionalTournamentProgress('kanto').fullTournamentWins).toBe(1);
  });
});


describe('compra y equipamiento de skins de entrenador', () => {
  it('desbloquea una skin una sola vez y permite equiparla en el perfil', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(1000, 'Saldo de prueba', 'reward:skins');
    purchaseTrainerSkin('skin-red', 600);
    expect(loadSave().collection.avatars.map((skin) => skin.id)).toContain('skin-red');
    expect(loadSave().wallet.balance).toBe(425);
    saveProfile({ username: 'Entrenador', avatarId: 'skin-red' });
    expect(loadSave().profile.avatarId).toBe('skin-red');
    expect(() => purchaseTrainerSkin('skin-red', 600, 'shop:skin:red:again')).toThrow(/ya tienes/i);
  });

  it('rechaza equipar skins que no se han comprado y precios manipulados', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    expect(() => saveProfile({ username: 'Entrenador', avatarId: 'skin-red' })).toThrow(/no está desbloqueada/i);
    creditPB(1000, 'Saldo de prueba', 'reward:skins-price');
    expect(() => purchaseTrainerSkin('skin-red', 1)).toThrow(/precio/i);
    expect(loadSave().collection.avatars).toHaveLength(0);
  });
});


describe('borrado de partida', () => {
  it('elimina la partida, la copia de seguridad y el historial de resultados', () => {
    localStorage.setItem('pwc.save', JSON.stringify({ profile: { username: 'Test' } }));
    localStorage.setItem('pwc.save.backup', JSON.stringify({ profile: { username: 'Backup' } }));
    localStorage.setItem('pwc.results', JSON.stringify([{ win: true }]));
    deleteSave();
    expect(localStorage.getItem('pwc.save')).toBeNull();
    expect(localStorage.getItem('pwc.save.backup')).toBeNull();
    expect(localStorage.getItem('pwc.results')).toBeNull();
    expect(loadSave().profile).toBeNull();
  });
});

it('desbloquea hasta diez equipos con PB y guarda equipos de hasta seis Pokémon propios', () => {
  const { addPokemonToCollection, purchaseTeamSlot, savePlayerTeam, getPlayerTeams, TEAM_SLOT_PRICE } = require('../src/game/account.js');
  saveProfile({ username: 'Entrenador', avatarId: 'azul' });
  ['Pikachu','Bulbasaur','Charmander','Squirtle','Eevee','Gengar','Dragonite'].forEach(id=>addPokemonToCollection(id,'test'));
  expect(getPlayerTeams().slots).toBe(3);
  expect(getPlayerTeams().teams).toHaveLength(3);
  expect(()=>savePlayerTeam(0,['Pikachu','Pikachu'])).toThrow();
  expect(()=>savePlayerTeam(0,['Mewtwo'])).toThrow(/colección/i);
  savePlayerTeam(0,['Pikachu','Bulbasaur','Charmander','Squirtle','Eevee','Gengar']);
  expect(getPlayerTeams().teams[0].pokemonIds).toHaveLength(6);
  creditPB(TEAM_SLOT_PRICE*7,'PB de prueba','teams:test-credit');
  for(let i=0;i<7;i++) purchaseTeamSlot();
  expect(getPlayerTeams().slots).toBe(10);
  expect(()=>purchaseTeamSlot()).toThrow(/máximo/i);
});
