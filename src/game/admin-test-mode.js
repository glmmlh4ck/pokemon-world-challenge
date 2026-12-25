import { generateRegionalGiftTeam, REGIONAL_GENERATIONS } from './team.js';
import { getRegionalLeague } from './regional-tournaments.js';

const SAVE_KEY = 'pwc.save';
const BACKUP_KEY = 'pwc.adminTest.backup';
const TEST_KEY = 'pwc.adminTest.save';
const ACTIVE_KEY = 'pwc.adminTest.active';
const clone = (value) => JSON.parse(JSON.stringify(value));
const store = () => globalThis.localStorage;

export const isAdminTestMode = () => store()?.getItem(ACTIVE_KEY) === '1';

export function initializeAdminTestMode() {
  const local = store();
  if (!local || !isAdminTestMode()) return false;
  const testSave = local.getItem(TEST_KEY);
  if (!testSave) {
    const backup = local.getItem(BACKUP_KEY);
    if (backup === null) local.removeItem(SAVE_KEY);
    else local.setItem(SAVE_KEY, backup);
    local.removeItem(ACTIVE_KEY);
    local.removeItem(BACKUP_KEY);
    return false;
  }
  local.setItem(SAVE_KEY, testSave);
  return true;
}

export function enterAdminTestMode() {
  const local = store();
  if (!local) throw new Error('El almacenamiento local no está disponible.');
  if (isAdminTestMode()) return true;
  const realSave = local.getItem(SAVE_KEY);
  local.setItem(BACKUP_KEY, realSave ?? '');
  const testSave = local.getItem(TEST_KEY) || realSave;
  if (!testSave) throw new Error('Primero crea tu perfil normal para iniciar el modo de pruebas.');
  local.setItem(TEST_KEY, testSave);
  local.setItem(SAVE_KEY, testSave);
  local.setItem(ACTIVE_KEY, '1');
  return true;
}

export function exitAdminTestMode() {
  const local = store();
  if (!local || !isAdminTestMode()) return false;
  const testSave = local.getItem(SAVE_KEY);
  if (testSave) local.setItem(TEST_KEY, testSave);
  const backup = local.getItem(BACKUP_KEY);
  if (backup === null || backup === '') local.removeItem(SAVE_KEY);
  else local.setItem(SAVE_KEY, backup);
  local.removeItem(ACTIVE_KEY);
  local.removeItem(BACKUP_KEY);
  return true;
}

export function resetAdminTestSave() {
  const local = store();
  if (!local || !isAdminTestMode()) throw new Error('El modo de pruebas no está activo.');
  const backup = local.getItem(BACKUP_KEY);
  if (!backup) throw new Error('No existe una partida base para restaurar.');
  local.setItem(TEST_KEY, backup);
  local.setItem(SAVE_KEY, backup);
  return true;
}

export function setAdminTestPB(balance) {
  const local = store();
  if (!local || !isAdminTestMode()) throw new Error('El modo de pruebas no está activo.');
  const amount = Number(balance);
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > 999999) throw new Error('Introduce una cantidad de PB entre 0 y 999999.');
  const save = JSON.parse(local.getItem(SAVE_KEY));
  save.wallet.balance = amount;
  save.wallet.transactions = amount ? [{
    id: 'admin-test-balance',
    type: 'credit',
    amount,
    reason: 'Saldo de pruebas',
    reference: 'admin-test-balance',
    createdAt: new Date().toISOString(),
  }] : [];
  save.updatedAt = new Date().toISOString();
  const raw = JSON.stringify(save);
  local.setItem(SAVE_KEY, raw);
  local.setItem(TEST_KEY, raw);
  return amount;
}

export function prepareAdminRegionalTest(regionId, stageIndex = 0, difficulty = 3) {
  const local = store();
  if (!local || !isAdminTestMode()) throw new Error('El modo de pruebas no está activo.');
  const generation = REGIONAL_GENERATIONS[regionId];
  const stages = getRegionalLeague(regionId);
  const index = Number(stageIndex);
  const level = Number(difficulty);
  if (!generation || !stages || !Number.isInteger(index) || index < 0 || index >= stages.length) throw new Error('Selecciona una región y un combate válidos.');
  if (![1, 2, 3, 4].includes(level)) throw new Error('Selecciona una dificultad válida.');

  const save = JSON.parse(local.getItem(SAVE_KEY));
  save.progression ||= { regions: {}, difficulties: {} };
  save.progression.regions ||= {};
  save.progression.difficulties = { ...(save.progression.difficulties || {}), easy: true, normal: true, hard: true };
  const regions = ['kanto','johto','hoenn','sinnoh','teselia','kalos','alola','galar','paldea'];
  for (const id of regions) {
    const league = getRegionalLeague(id);
    if (id === regionId) break;
    if (!league) continue;
    const previous = save.progression.regions[id] || {};
    save.progression.regions[id] = {
      ...previous,
      currentStage: league.length,
      completed: true,
      completedStages: league.map((stage) => stage.id),
      fullTournamentWins: Math.max(1, Number(previous.fullTournamentWins) || 0),
    };
  }

  const previous = save.progression.regions[regionId] || {};
  let team = Array.isArray(previous.giftedTeam) && previous.giftedTeam.length === 6
    ? [...previous.giftedTeam]
    : generateRegionalGiftTeam(regionId);
  if (new Set(team).size !== 6) team = generateRegionalGiftTeam(regionId);
  save.collection ||= { pokemon: [], items: [], avatars: [], music: [] };
  save.collection.pokemon ||= [];
  const owned = new Set(save.collection.pokemon.map((entry) => String(entry.id).toLowerCase().replace(/[^a-z0-9]/g, '')));
  for (const species of team) {
    const key = species.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!owned.has(key)) {
      save.collection.pokemon.push({ id: species, source: 'admin-test:' + regionId, acquiredAt: new Date().toISOString() });
      owned.add(key);
    }
  }
  save.progression.regions[regionId] = {
    ...previous,
    currentStage: index,
    completed: false,
    completedStages: stages.slice(0, index).map((stage) => stage.id),
    fullTournamentWins: Math.max(0, Number(previous.fullTournamentWins) || 0),
    giftedTeam: team,
    selectedTeam: team,
    difficulty: level,
  };
  save.updatedAt = new Date().toISOString();
  const raw = JSON.stringify(save);
  local.setItem(SAVE_KEY, raw);
  local.setItem(TEST_KEY, raw);
  return { regionId, stageIndex: index, difficulty: level, team: [...team] };
}
