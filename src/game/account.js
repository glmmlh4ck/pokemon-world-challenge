import { getShopCatalog, getShopItemState } from './shop.js';
import { awardEarnedAchievementRewards } from './achievements.js';
import { getHeldItemById, getHeldItemState } from './items.js';
import { getTrainerSkinById, getTrainerSkinState, isTrainerAvatarUnlocked } from './trainer-skins.js';
import { REGIONAL_TOURNAMENT_REWARD } from './regional-tournaments.js';
import { REGIONAL_GENERATIONS } from './team.js';
import { moveVisual, getPokemonEditorData, POKEMON_NATURES } from '../engine/index.js';
const SAVE_KEY = 'pwc.save';
const BACKUP_KEY = 'pwc.save.backup';
export const SAVE_VERSION = 1;


const now = () => new Date().toISOString();
const clone = (value) => JSON.parse(JSON.stringify(value));
const emptySave = () => ({
  schemaVersion: SAVE_VERSION,
  profile: null,
  wallet: { balance: 0, transactions: [] },
  collection: { pokemon: [], items: [], avatars: [], music: [] },
  progression: { regions: {}, difficulties: { easy: false, normal: false, hard: false } },
  history: { battles: [] },
  createdAt: now(),
  updatedAt: now(),
});

const storage = () => {
  try { return globalThis.localStorage; } catch { return null; }
};
const readRaw = (key = SAVE_KEY) => {
  const store = storage();
  if (!store) return null;
  try { return store.getItem(key); } catch { return null; }
};
const writeRaw = (value, key = SAVE_KEY) => {
  const store = storage();
  if (!store) throw new Error('El almacenamiento local no está disponible.');
  store.setItem(key, JSON.stringify(value));
};
const applyAchievementRewards = (save) => {
  const awarded = awardEarnedAchievementRewards(save, now());
  if (awarded.length) save.updatedAt = now();
  return awarded;
};

const writableSave = () => {
  const raw = readRaw();
  if (!raw) return emptySave();
  let value;
  try { value = JSON.parse(raw); } catch { throw new Error('La partida guardada está dañada; no se sobrescribirá. Restaura una copia válida.'); }
  try { validateSave(value); } catch { throw new Error('La partida guardada no supera la validación; no se sobrescribirá.'); }
  value.collection.items ||= [];
  value.collection.teams ||= [];
  value.collection.teamSlots = Math.max(3, Math.min(10, Number(value.collection.teamSlots) || 3));
  value.progression.difficulties ||= { easy: false, normal: false, hard: false };
  return clone(value);
};

export function validateSave(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('El archivo no contiene una partida válida.');
  if (value.schemaVersion !== SAVE_VERSION) throw new Error('Versión de partida no compatible.');
  if (!value.profile || typeof value.profile.username !== 'string' || value.profile.username.trim().length < 2 || value.profile.username.trim().length > 20 || typeof value.profile.avatarId !== 'string' || !value.profile.avatarId.trim()) throw new Error('El perfil está incompleto.');
  if (!value.wallet || !Number.isSafeInteger(value.wallet.balance) || value.wallet.balance < 0 || !Array.isArray(value.wallet.transactions)) throw new Error('El monedero no es válido.');
  if (!value.collection || !Array.isArray(value.collection.pokemon) || !Array.isArray(value.collection.avatars) || !Array.isArray(value.collection.music) || (value.collection.items !== undefined && !Array.isArray(value.collection.items))) throw new Error('La colección no es válida.');
  if (!value.progression || !value.progression.regions || typeof value.progression.regions !== 'object' || Array.isArray(value.progression.regions) || !value.history || !Array.isArray(value.history.battles)) throw new Error('El progreso de la partida no es válido.');
  const itemIds = new Set();
  for (const item of value.collection.items || []) {
    const id = String(item?.id || item || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!id || itemIds.has(id)) throw new Error('El inventario contiene objetos duplicados o inválidos.');
    itemIds.add(id);
  }
  const ids = new Set();
  for (const item of value.collection.pokemon) {
    const key = String(item?.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(key)) throw new Error('La colección contiene Pokémon duplicados o inválidos.');
    ids.add(key);
    if (item.heldItem !== undefined && typeof item.heldItem !== 'string') throw new Error('El objeto equipado no es válido.');
    if (item.pokemonConfig !== undefined) {
      const config = item.pokemonConfig;
      const stats = ['hp','atk','def','spa','spd','spe'];
      const allowedMoves = new Set(getPokemonEditorData(item.id).moves.map((move) => move.name.toLowerCase()));
      if (!config || typeof config !== 'object' || !Array.isArray(config.moves) || config.moves.length !== 4
        || new Set(config.moves.map((move) => String(move).toLowerCase())).size !== 4
        || config.moves.some((move) => !allowedMoves.has(String(move).toLowerCase()))
        || !POKEMON_NATURES.includes(config.nature)
        || !config.ivs || !config.evs
        || stats.some((stat) => !Number.isInteger(config.ivs[stat]) || config.ivs[stat] < 0 || config.ivs[stat] > 31
          || !Number.isInteger(config.evs[stat]) || config.evs[stat] < 0 || config.evs[stat] > 252)
        || stats.reduce((sum, stat) => sum + config.evs[stat], 0) > 510) throw new Error('La configuración de un Pokémon no es válida.');
    }
  }
  const txIds = new Set();
  const references = new Set();
  let total = 0;
  for (const tx of value.wallet.transactions) {
    if (!tx || typeof tx.id !== 'string' || !tx.id || txIds.has(tx.id) || !Number.isSafeInteger(tx.amount) || tx.amount <= 0 || !['credit', 'debit'].includes(tx.type) || typeof tx.reference !== 'string' || !tx.reference || references.has(tx.reference)) throw new Error('El historial de PB no es válido.');
    txIds.add(tx.id);
    references.add(tx.reference);
    total += tx.type === 'credit' ? tx.amount : -tx.amount;
  }
  if (total !== value.wallet.balance) throw new Error('El saldo no coincide con el historial de transacciones.');
  return true;
}

export function loadSave() {
  const raw = readRaw();
  if (!raw) return emptySave();
  try {
    const value = JSON.parse(raw);
    validateSave(value);
    value.collection.items ||= [];
    value.collection.teams ||= [];
    value.collection.teamSlots = Math.max(3, Math.min(10, Number(value.collection.teamSlots) || 3));
    value.progression.difficulties ||= { easy: false, normal: false, hard: false };
    return clone(value);
  } catch {
    // No se sobrescribe una partida dañada: se conserva para permitir recuperación.
    return emptySave();
  }
}

export function syncAchievementRewards() {
  const save = loadSave();
  const awarded = applyAchievementRewards(save);
  if (awarded.length) writeRaw(save);
  return clone(save);
}

export function hasSavedProfile() {
  return Boolean(loadSave().profile);
}

export function saveProfile({ username, avatarId }) {
  const name = String(username || '').trim();
  const avatar = String(avatarId || '').trim();
  if (name.length < 2 || name.length > 20) throw new Error('El nombre debe tener entre 2 y 20 caracteres.');
  if (!/^[\p{L}\p{N} _.-]+$/u.test(name)) throw new Error('El nombre contiene caracteres no permitidos.');
  if (!avatar || avatar.length > 80) throw new Error('Selecciona un avatar.');
  const save = writableSave();
  if (!isTrainerAvatarUnlocked(avatar, save)) throw new Error('Esta skin de entrenador no está desbloqueada.');
  save.profile = { username: name, avatarId: avatar, createdAt: save.profile?.createdAt || now() };
  applyAchievementRewards(save);
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}

export function getDifficultyProgress(save = loadSave()) {
  const progress = save.progression?.difficulties || {};
  const wins = { easy: Boolean(progress.easy), normal: Boolean(progress.normal), hard: Boolean(progress.hard) };
  return { wins, infernalUnlocked: wins.easy && wins.normal && wins.hard };
}

export function getSaveSummary(save = loadSave()) {
  return {
    username: save.profile?.username || '',
    balance: save.wallet.balance,
    pokemon: save.collection.pokemon.length,
    battles: save.history.battles.length,
  };
}

export function creditPB(amount, reason, reference) {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('La recompensa debe ser un número entero positivo.');
  if (!reason || !reference) throw new Error('La recompensa necesita un motivo y una referencia.');
  const save = loadSave();
  const previous = save.wallet.transactions.find((tx) => tx.reference === reference);
  if (previous) { if (previous.type === 'credit') return clone(save); throw new Error('La referencia ya se utilizó en otra operación.'); }
  const tx = { id: `credit:${reference}`, type: 'credit', amount, reason: String(reason), reference: String(reference), createdAt: now() };
  save.wallet.transactions.push(tx);
  save.wallet.balance += amount;
  applyAchievementRewards(save);
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}

export function spendPB(amount, reason, reference) {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('El gasto debe ser un número entero positivo.');
  if (!reason || !reference) throw new Error('El gasto necesita un motivo y una referencia.');
  const save = loadSave();
  if (save.wallet.transactions.some((tx) => tx.reference === reference)) throw new Error('Esta operación ya se ha procesado.');
  if (save.wallet.balance < amount) throw new Error('No tienes suficientes PB.');
  save.wallet.transactions.push({ id: `debit:${reference}`, type: 'debit', amount, reason: String(reason), reference: String(reference), createdAt: now() });
  save.wallet.balance -= amount;
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}

export function addPokemonToCollection(id, source = 'reward') {
  const pokemonId = String(id || '').trim();
  if (!pokemonId) throw new Error('Pokémon no válido.');
  const catalogItem = getShopCatalog().find((item) => item.id.toLowerCase().replace(/[^a-z0-9]/g, '') === pokemonId.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const canonicalId = catalogItem?.id || pokemonId;
  const save = loadSave();
  if (save.collection.pokemon.some((item) => item.id.toLowerCase().replace(/[^a-z0-9]/g, '') === canonicalId.toLowerCase().replace(/[^a-z0-9]/g, ''))) return { added: false, save: clone(save) };
  save.collection.pokemon.push({ id: canonicalId, source, acquiredAt: now() });
  applyAchievementRewards(save);
  save.updatedAt = now();
  writeRaw(save);
  return { added: true, save: clone(save) };
}

export function purchasePokemon(id, price, reference = `pokemon:${id}`) {
  const requestedId = String(id || '').trim();
  if (!requestedId || !Number.isSafeInteger(price) || price <= 0 || typeof reference !== 'string' || !reference.trim()) throw new Error('Artículo o precio no válido.');
  const item = getShopCatalog().find((entry) => entry.id.toLowerCase().replace(/[^a-z0-9]/g, '') === requestedId.toLowerCase().replace(/[^a-z0-9]/g, ''));
  if (!item) throw new Error('El artículo no existe en el catálogo.');
  const save = loadSave();
  const state = getShopItemState(item, save);
  if (state.owned) throw new Error('Este Pokémon ya forma parte de tu colección.');
  if (item.price !== price) throw new Error('El precio no coincide con el catálogo.');
  if (state.locked) throw new Error(`Necesitas ganar 5 veces el torneo regional completo de ${item.regionName} para comprar este Pokémon.`);
  if (save.wallet.balance < price) throw new Error('No tienes suficientes PB.');
  if (save.wallet.transactions.some((tx) => tx.reference === reference)) throw new Error('Esta compra ya se ha procesado.');
  save.wallet.transactions.push({ id: `debit:${reference}`, type: 'debit', amount: price, reason: `Compra de ${item.id}`, reference, createdAt: now() });
  save.wallet.balance -= price;
  save.collection.pokemon.push({ id: item.id, source: 'shop', acquiredAt: now() });
  applyAchievementRewards(save);
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}


export function purchaseHeldItem(id, price, reference = 'shop:item:' + id) {
  const item = getHeldItemById(id);
  if (!item || !Number.isSafeInteger(price) || price !== item.price) throw new Error('El objeto o su precio no son válidos.');
  const save = loadSave();
  const state = getHeldItemState(item, save);
  if (state.owned) throw new Error('Este objeto ya está desbloqueado.');
  if (!state.affordable) throw new Error('Te faltan ' + state.missingPB + ' PB.');
  if (save.wallet.transactions.some((tx) => tx.reference === reference)) throw new Error('Esta compra ya se ha procesado.');
  save.wallet.transactions.push({ id: 'debit:' + reference, type: 'debit', amount: price, reason: 'Compra de ' + item.name, reference, createdAt: now() });
  save.wallet.balance -= price;
  save.collection.items ||= [];
  save.collection.items.push({ id: item.id, acquiredAt: now() });
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}


export function purchaseTrainerSkin(id, price, reference = 'shop:skin:' + id) {
  const skin = getTrainerSkinById(id);
  if (!skin || !Number.isSafeInteger(price) || price !== skin.price) throw new Error('La skin o su precio no son válidos.');
  const save = writableSave();
  const state = getTrainerSkinState(skin, save);
  if (state.owned) throw new Error('Ya tienes esta skin de entrenador.');
  if (!state.affordable) throw new Error('Te faltan ' + state.missingPB + ' PB.');
  if (save.wallet.transactions.some((tx) => tx.reference === reference)) throw new Error('Esta compra ya se ha procesado.');
  save.wallet.transactions.push({ id: 'debit:' + reference, type: 'debit', amount: price, reason: 'Skin de entrenador: ' + skin.nombre, reference, createdAt: now() });
  save.wallet.balance -= price;
  save.collection.avatars ||= [];
  save.collection.avatars.push({ id: skin.id, acquiredAt: now() });
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}


export const TEAM_SLOT_PRICE = 250;
export const MAX_TEAM_SLOTS = 10;
export function getPlayerTeams() {
  const save = loadSave();
  const slots = Math.max(3, Math.min(MAX_TEAM_SLOTS, Number(save.collection.teamSlots) || 3));
  const teams = Array.isArray(save.collection.teams) ? save.collection.teams : [];
  return { slots, teams: Array.from({ length: slots }, (_, index) => {
    const team = teams[index];
    return team && typeof team === 'object' ? { name: String(team.name || 'Equipo ' + (index + 1)), pokemonIds: Array.isArray(team.pokemonIds) ? team.pokemonIds.slice(0, 6) : [] } : { name: 'Equipo ' + (index + 1), pokemonIds: [] };
  }) };
}
export function savePlayerTeam(index, pokemonIds) {
  const slot = Number(index);
  if (!Number.isInteger(slot) || slot < 0 || slot >= getPlayerTeams().slots) throw new Error('Ese espacio de equipo no está desbloqueado.');
  if (!Array.isArray(pokemonIds) || pokemonIds.length > 6 || new Set(pokemonIds.map((id) => String(id).toLowerCase().replace(/[^a-z0-9]/g, ''))).size !== pokemonIds.length) throw new Error('Un equipo puede contener hasta seis Pokémon distintos.');
  const save = writableSave();
  const owned = new Set(save.collection.pokemon.map((entry) => entry.id.toLowerCase().replace(/[^a-z0-9]/g, '')));
  if (pokemonIds.some((id) => !owned.has(String(id).toLowerCase().replace(/[^a-z0-9]/g, '')))) throw new Error('Solo puedes incluir Pokémon de tu colección.');
  save.collection.teams ||= [];
  while (save.collection.teams.length <= slot) save.collection.teams.push({ name: 'Equipo ' + (save.collection.teams.length + 1), pokemonIds: [] });
  save.collection.teams[slot] = { name: 'Equipo ' + (slot + 1), pokemonIds: [...pokemonIds] };
  save.updatedAt = now(); writeRaw(save); return clone(save);
}
export function purchaseTeamSlot() {
  const save = writableSave();
  save.collection.teams ||= [];
  const slots = Math.max(3, Math.min(MAX_TEAM_SLOTS, Number(save.collection.teamSlots) || 3));
  if (slots >= MAX_TEAM_SLOTS) throw new Error('Ya has desbloqueado el máximo de diez equipos.');
  if (save.wallet.balance < TEAM_SLOT_PRICE) throw new Error('Necesitas ' + TEAM_SLOT_PRICE + ' PB para desbloquear otro equipo.');
  const reference = 'team-slot:' + (slots + 1);
  if (save.wallet.transactions.some((tx) => tx.reference === reference)) throw new Error('Este espacio ya se ha comprado.');
  save.wallet.transactions.push({ id: 'debit:' + reference, type: 'debit', amount: TEAM_SLOT_PRICE, reason: 'Desbloquear espacio de equipo', reference, createdAt: now() });
  save.wallet.balance -= TEAM_SLOT_PRICE;
  save.collection.teamSlots = slots + 1;
  save.collection.teams[slots] = { name: 'Equipo ' + (slots + 1), pokemonIds: [] };
  save.updatedAt = now(); writeRaw(save); return clone(save);
}

export function updatePokemonConfiguration(pokemonId, configuration) {
  const save = writableSave();
  const key = String(pokemonId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const pokemon = save.collection.pokemon.find((entry) => String(entry.id).toLowerCase().replace(/[^a-z0-9]/g, '') === key);
  if (!pokemon) throw new Error('Ese Pokémon no está en tu colección.');
  const stats = ['hp','atk','def','spa','spd','spe'];
  if (!configuration || typeof configuration !== 'object') throw new Error('Configuración no válida.');
  const moves = Array.isArray(configuration.moves) ? configuration.moves.map((move) => String(move || '').trim()) : [];
  const allowedMoves = new Set(getPokemonEditorData(pokemon.id).moves.map((move) => move.name.toLowerCase()));
  if (moves.length !== 4 || moves.some((move) => !moveVisual(move).exists || !allowedMoves.has(move.toLowerCase())) || new Set(moves.map((move) => move.toLowerCase())).size !== 4) {
    throw new Error('Selecciona cuatro movimientos distintos y válidos.');
  }
  const nature = String(configuration.nature || '');
  if (!POKEMON_NATURES.includes(nature)) throw new Error('Selecciona una naturaleza válida.');
  const ivs = {}, evs = {};
  for (const stat of stats) {
    const iv = Number(configuration.ivs?.[stat]), ev = Number(configuration.evs?.[stat]);
    if (!Number.isInteger(iv) || iv < 0 || iv > 31 || !Number.isInteger(ev) || ev < 0 || ev > 252) {
      throw new Error('Los IVs deben estar entre 0 y 31 y los EVs entre 0 y 252.');
    }
    ivs[stat] = iv; evs[stat] = ev;
  }
  if (stats.reduce((sum, stat) => sum + evs[stat], 0) > 510) throw new Error('El total de EVs no puede superar 510.');
  pokemon.pokemonConfig = { moves, nature, ivs, evs };
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}

export function equipHeldItem(pokemonId, itemId = '') {
  const save = writableSave();
  const pokemon = save.collection.pokemon.find((entry) => String(entry.id).toLowerCase().replace(/[^a-z0-9]/g, '') === String(pokemonId).toLowerCase().replace(/[^a-z0-9]/g, ''));
  if (!pokemon) throw new Error('Ese Pokémon no está en tu colección.');
  if (itemId) {
    const item = getHeldItemById(itemId);
    const unlocked = (save.collection.items || []).some((entry) => String(entry.id || entry).toLowerCase().replace(/[^a-z0-9]/g, '') === String(item?.id || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
    if (!item || !unlocked) throw new Error('Primero debes desbloquear ese objeto en la tienda.');
    pokemon.heldItem = item.id;
  } else {
    delete pokemon.heldItem;
  }
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}

export function recordBattleResult({ id = '', win, trainer = '', level = 3, daily = false, tournament = false, turns = 0 }) {
  const save = loadSave();
  if (id && save.history.battles.some((battle) => battle.id === id)) return clone(save);
  const numericLevel = Number(level) || 3;
  if (win && !daily && !tournament && numericLevel >= 1 && numericLevel <= 3) {
    save.progression.difficulties ||= { easy: false, normal: false, hard: false };
    const key = ['easy', 'normal', 'hard'][numericLevel - 1];
    save.progression.difficulties[key] = true;
  }
  save.history.battles.push({ ...(id ? { id: String(id) } : {}), win: Boolean(win), trainer: String(trainer), level: numericLevel, daily: Boolean(daily), tournament: Boolean(tournament), turns: Number(turns) || 0, playedAt: now() });
  applyAchievementRewards(save);
  save.updatedAt = now();
  writeRaw(save);
  return clone(save);
}

export function getRegionalTournamentProgress(regionId = 'kanto') {
  const save = loadSave();
  const region = save.progression.regions[regionId] || {};
  return {
    currentStage: Math.max(0, Number(region.currentStage) || 0),
    completed: Boolean(region.completed),
    fullTournamentWins: Math.max(0, Number(region.fullTournamentWins) || 0),
    completedStages: Array.isArray(region.completedStages) ? [...region.completedStages] : [],
    giftedTeam: Array.isArray(region.giftedTeam) && region.giftedTeam.length === 6 ? [...region.giftedTeam] : [],
    selectedTeam: Array.isArray(region.selectedTeam) && region.selectedTeam.length === 6 ? [...region.selectedTeam] : [],
    difficulty: Number.isInteger(region.difficulty) && region.difficulty >= 1 && region.difficulty <= 4 ? region.difficulty : null,
    lastPlayedAt: region.lastPlayedAt || null,
  };
}

export function grantRegionalTournamentTeam(regionId, pokemonIds) {
  const generation = REGIONAL_GENERATIONS[regionId];
  if (!generation || !Array.isArray(pokemonIds) || pokemonIds.length !== 6
    || pokemonIds.some((id) => typeof id !== 'string' || !id.trim()) || new Set(pokemonIds).size !== 6) {
    throw new Error('El equipo de regalo del torneo regional no es válido.');
  }
  const save = writableSave();
  const previous = save.progression.regions[regionId] || {};
  if (Array.isArray(previous.giftedTeam) && previous.giftedTeam.length === 6) {
    return { gifted: false, team: [...previous.giftedTeam], save: clone(save) };
  }
  const catalog = getShopCatalog();
  for (const id of pokemonIds) {
    const pokemon = catalog.find((entry) => entry.id === id && entry.regionGeneration === generation && !entry.nfe);
    if (!pokemon) throw new Error('El equipo contiene un Pokémon que no pertenece a esta región.');
  }
  const owned = new Set(save.collection.pokemon.map((entry) => String(entry.id).toLowerCase().replace(/[^a-z0-9]/g, '')));
  for (const id of pokemonIds) {
    const key = id.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!owned.has(key)) {
      save.collection.pokemon.push({ id, source: 'regional-tournament:' + regionId, acquiredAt: now() });
      owned.add(key);
    }
  }
  save.progression.regions[regionId] = { ...previous, giftedTeam: [...pokemonIds], lastPlayedAt: now() };
  applyAchievementRewards(save);
  save.updatedAt = now();
  writeRaw(save);
  return { gifted: true, team: [...pokemonIds], save: clone(save) };
}
export function setRegionalTournamentTeam(regionId, pokemonIds) {
  const generation = REGIONAL_GENERATIONS[regionId];
  if (!generation || !Array.isArray(pokemonIds) || pokemonIds.length !== 6
    || pokemonIds.some((id) => typeof id !== 'string' || !id.trim()) || new Set(pokemonIds).size !== 6) {
    throw new Error('El equipo debe contener seis Pokémon distintos.');
  }
  const save = writableSave();
  const owned = new Set(save.collection.pokemon.map((entry) => String(entry.id).toLowerCase().replace(/[^a-z0-9]/g, '')));
  const catalog = getShopCatalog();
  for (const id of pokemonIds) {
    const key = id.toLowerCase().replace(/[^a-z0-9]/g, '');
    const pokemon = catalog.find((entry) => entry.id.toLowerCase().replace(/[^a-z0-9]/g, '') === key);
    if (!owned.has(key)) throw new Error('Solo puedes utilizar Pokémon que tengas en tu colección.');
    if (!pokemon || pokemon.regionGeneration !== generation) {
      throw new Error('Todos los Pokémon deben pertenecer a la región del torneo.');
    }
  }
  const previous = save.progression.regions[regionId] || {};
  save.progression.regions[regionId] = { ...previous, selectedTeam: [...pokemonIds], lastPlayedAt: now() };
  save.updatedAt = now();
  writeRaw(save);
  return { team: [...pokemonIds], save: clone(save) };
}

export function setRegionalTournamentDifficulty(regionId = 'kanto', difficulty) {
  if (!/^[a-z0-9-]+$/i.test(String(regionId)) || !Number.isInteger(difficulty) || difficulty < 1 || difficulty > 4) throw new Error('La dificultad del torneo regional no es válida.');
  const save = writableSave();
  const previous = save.progression.regions[regionId] || {};
  save.progression.regions[regionId] = { ...previous, difficulty, lastPlayedAt: now() };
  save.updatedAt = now();
  writeRaw(save);
  return getRegionalTournamentProgress(regionId);
}

export function abandonRegionalTournament(regionId = 'kanto') {
  if (!/^[a-z0-9-]+$/i.test(String(regionId))) throw new Error('Torneo regional no válido.');
  const save = writableSave();
  const previous = save.progression.regions[regionId] || {};
  save.progression.regions[regionId] = {
    ...previous,
    currentStage: 0,
    completed: false,
    completedStages: [],
    lastPlayedAt: now(),
  };
  save.updatedAt = now();
  writeRaw(save);
  return getRegionalTournamentProgress(regionId);
}

export function startRegionalTournament(regionId = 'kanto') {
  const save = writableSave();
  const previous = save.progression.regions[regionId] || {};
  const legacyKantoStages = new Set(['lorelei', 'bruno', 'agatha', 'lance', 'azul']);
  const hasLegacyKantoProgress = regionId === 'kanto'
    && Array.isArray(previous.completedStages)
    && previous.completedStages.some((id) => legacyKantoStages.has(id));
  if (previous.completed || hasLegacyKantoProgress) {
    save.progression.regions[regionId] = {
      ...previous,
      currentStage: 0,
      completed: false,
      completedStages: [],
      lastPlayedAt: now(),
    };
  } else {
    save.progression.regions[regionId] = {
      ...previous,
      currentStage: Math.max(0, Number(previous.currentStage) || 0),
      completed: false,
      completedStages: Array.isArray(previous.completedStages) ? previous.completedStages : [],
      lastPlayedAt: now(),
    };
  }
  save.updatedAt = now();
  writeRaw(save);
  return getRegionalTournamentProgress(regionId);
}

export function recordRegionalTournamentWin(regionId, stageId, stageIndex, totalStages) {
  if (!/^[a-z0-9-]+$/i.test(String(regionId)) || !/^[a-z0-9-]+$/i.test(String(stageId))
    || !Number.isInteger(stageIndex) || stageIndex < 0 || !Number.isInteger(totalStages) || totalStages < 1 || stageIndex >= totalStages) {
    throw new Error('Progreso del torneo no válido.');
  }
  const save = writableSave();
  const previous = save.progression.regions[regionId] || {};
  const completedStages = Array.isArray(previous.completedStages) ? [...previous.completedStages] : [];
  if (completedStages.includes(stageId)) return getRegionalTournamentProgress(regionId);
  const currentStage = Math.max(0, Number(previous.currentStage) || 0);
  if (previous.completed || currentStage !== stageIndex) return getRegionalTournamentProgress(regionId);
  completedStages.push(stageId);
  const completed = completedStages.length >= totalStages;
  const fullTournamentWins = Math.max(0, Number(previous.fullTournamentWins) || 0) + (completed ? 1 : 0);
  const progress = {
    ...previous,
    currentStage: completed ? totalStages : stageIndex + 1,
    completed,
    fullTournamentWins,
    completedStages,
    lastPlayedAt: now(),
  };
  save.progression.regions[regionId] = progress;
  let reward = 0;
  if (completed) {
    reward = REGIONAL_TOURNAMENT_REWARD;
    const reference = `tournament:${regionId}:completion:${fullTournamentWins}`;
    if (!save.wallet.transactions.some((tx) => tx.reference === reference)) {
      save.wallet.transactions.push({ id: `credit:${reference}`, type: 'credit', amount: reward, reason: `Torneo regional de ${regionId} completado`, reference, createdAt: now() });
      save.wallet.balance += reward;
    } else reward = 0;
  }
  save.updatedAt = now();
  writeRaw(save);
  return { ...getRegionalTournamentProgress(regionId), reward, justCompleted: completed };
}

export function exportSave() {
  const save = loadSave();
  if (!save.profile) throw new Error('No hay ninguna partida que exportar.');
  validateSave(save);
  return JSON.stringify(save, null, 2);
}

export function importSave(json) {
  let parsed;
  try { parsed = JSON.parse(String(json)); } catch { throw new Error('El archivo no es un JSON válido.'); }
  validateSave(parsed);
  const current = readRaw();
  if (current) {
    const store = storage();
    if (store) store.setItem(BACKUP_KEY, current);
  }
  parsed.updatedAt = now();
  applyAchievementRewards(parsed);
  writeRaw(parsed);
  return clone(parsed);
}

export function deleteSave() {
  const store = storage();
  if (!store) throw new Error('El almacenamiento local no está disponible.');
  store.removeItem(SAVE_KEY);
  store.removeItem(BACKUP_KEY);
  store.removeItem('pwc.results');
  return true;
}

export function readBackup() {
  const raw = readRaw(BACKUP_KEY);
  if (!raw) return null;
  try { const value = JSON.parse(raw); validateSave(value); return clone(value); } catch { return null; }
}
