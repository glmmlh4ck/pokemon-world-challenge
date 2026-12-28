import { t, nm } from '../i18n/index.js';
import { TRAINERS, trainerTeam } from '../data/trainers/index.js';
import { LEVELS, decide } from '../ai/index.js';
import { newPlayerTeam, generateRegionalGiftTeam, buildRegionalGiftTeam, REGIONAL_GENERATIONS } from '../game/team.js';
import { describeTeam, createBattle, spriteKey, allSpriteKeys, allPokemonDex, moveVisual, prepareTeamStats, getPokemonEditorData, buildSpeciesMoveset } from '../engine/index.js';
import { BASE, idOf } from '../services/sprites.js';
import { translate } from '../engine/log.js';
import { saveResult, loadResults } from '../game/storage.js';
import { loadSave, saveProfile as persistProfile, exportSave as exportPlayerSave, importSave as importPlayerSave, deleteSave as deletePlayerSave, validateSave, getSaveSummary, getDifficultyProgress, abandonRegionalTournament, purchasePokemon, purchaseHeldItem, purchaseTrainerSkin, equipHeldItem, updatePokemonConfiguration, creditPB, recordBattleResult, syncAchievementRewards, getPlayerTeams, savePlayerTeam, purchaseTeamSlot } from '../game/account.js';
import { getDailyChallenge, millisecondsUntilMadridReset } from '../game/daily.js';
import { STANDARD_BATTLE_WIN_PB, DAILY_CHALLENGE_WIN_PB } from '../game/rewards.js';
import { getAchievementStates } from '../game/achievements.js';
import { getRegionalTournamentProgress, startRegionalTournament, setRegionalTournamentDifficulty, recordRegionalTournamentWin, grantRegionalTournamentTeam, setRegionalTournamentTeam } from '../game/account.js';
import { getRegionalLeague, REGIONAL_TOURNAMENT_REWARD } from '../game/regional-tournaments.js';
import { getShopCatalog, getShopItemState } from '../game/shop.js';
import { getHeldItemCatalog, getHeldItemState } from '../game/items.js';
import { getTrainerSkinCatalog, getTrainerSkinState, getTrainerAvatarById, isTrainerAvatarUnlocked } from '../game/trainer-skins.js';
import { snap, applyFx } from '../game/playback.js';
import { loadSettings, saveSettings, applyTheme } from '../services/settings.js';
import { createBattleAudio } from '../services/battle-audio.js';
import { getTrainerMusic } from '../services/battle-music.js';
import { isAdminTestMode, initializeAdminTestMode, enterAdminTestMode, exitAdminTestMode, resetAdminTestSave, setAdminTestPB, prepareAdminRegionalTest } from '../game/admin-test-mode.js';
import { loadAnimationCatalog, animationForMove, playAnimationTimings } from '../engine/animations.js';
import { playShowdownMoveAnimation, SHOWDOWN_ANIMATED_MOVE_IDS } from '../engine/showdown-renderer.js';

const TC = { Normal: '#a8a77a', Fire: '#ee8130', Water: '#6390f0', Electric: '#d9b100', Grass: '#5fa83a', Ice: '#5fb8b4', Fighting: '#c22e28', Poison: '#a33ea1', Ground: '#c9a04a', Flying: '#8d74e8', Psychic: '#f95587', Bug: '#8a9a10', Rock: '#9a8a2c', Ghost: '#735797', Dragon: '#6f35fc', Dark: '#705746', Steel: '#8d8da8', Fairy: '#d685ad' };
const TES = { Normal: 'Normal', Fire: 'Fuego', Water: 'Agua', Electric: 'Eléctrico', Grass: 'Planta', Ice: 'Hielo', Fighting: 'Lucha', Poison: 'Veneno', Ground: 'Tierra', Flying: 'Volador', Psychic: 'Psíquico', Bug: 'Bicho', Rock: 'Roca', Ghost: 'Fantasma', Dragon: 'Dragón', Dark: 'Siniestro', Steel: 'Acero', Fairy: 'Hada' };
const STN = { atk: 'Ataque', def: 'Defensa', spa: 'At. Esp.', spd: 'Def. Esp.', spe: 'Velocidad', accuracy: 'Precisión', evasion: 'Evasión' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const S = { route: 'home', profileTab: 'general', selectedAchievement: null, tournamentMode: false, tournamentStage: 0, tournamentRegion: 'kanto', dailyMode: false, dailyDate: null, profile: null, profileName: '', avatarSelection: null, pendingImport: null, showDeleteSave: false, dexSearch: '', shopSearch: '', collectionSearch: '', teamEditingIndex: null, editingPokemonId: null, shopGeneration: 'all', shopFilter: 'all', shopPage: 0, shopTab: 'pokemon', shopSkinSearch: '', shopItemSearch: '', shopItemCategory: 'all', shopItemPage: 0, shopMessage: '', practiceSearch: '', practice: false, practiceMove: '', teamSelection: null, selectedRegionalTeam: null, selectedRegionalSlot: null, regionalTeamMessage: '', showTournamentDifficulty: false, selectedTournamentDifficulty: null, regionalRosterEditing: false, regionalRosterDraft: null, showAbandonTournament: false, showExitBattle: false, tournamentLevel: 3, trainer: null, level: 1, team: null, foeTeam: null, battle: null, log: [], result: null, peek: null, inspect: null, foeMovesUsed: {}, ashBond: { me: null, foe: null }, anim: null, fainting: null, play: null, cfg: loadSettings(), showCfg: false, animationCatalog: [], stopAnimationAudio: null, stopAnimationVisual: null, renderedAnimationKey: null, activeMoveAnimation: null, battleAudio: createBattleAudio({ baseUrl: import.meta.env.BASE_URL }) };
const toID = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const POKEMON_CRY_NUMBERS = new Map(allPokemonDex().map((p) => [toID(p.name), p.num]));
const cryNumber = (species) => POKEMON_CRY_NUMBERS.get(toID(species)) || POKEMON_CRY_NUMBERS.get(toID(String(species).split('-')[0])) || 0;
const playPokemonCry = (species) => { const num = cryNumber(species); if (num) S.battleAudio.playCry(num, S.cfg.cryVolume); };
const startBattleSound = () => {
  S.battleAudio.setVolumes(S.cfg);
  S.battleAudio.startMusic(getTrainerMusic(S.trainer));
  const state = S.battle.state();
  const me = state.me.find((p) => p.active) || state.me[0], foe = state.foe.find((p) => p.active) || state.foe[0];
  if (me) playPokemonCry(me.species);
  if (foe) setTimeout(() => { if (S.route === 'battle') playPokemonCry(foe.species); }, 450);
};
const BATTLE_BACKGROUNDS = ['battlebgBosque.png', 'battlebgBosqueLila.png', 'battlebgCuevaCristales.png', 'battlebgCuevaSubarina.png', 'battlebgDesierto.jpg', 'battlebgEstadio.png', 'battlebgPlaya.jpg', 'battlebgSnow.png', 'battlebgTemplo.png', 'battlebgVolcan.png'];
const randomBattleBackground = (previous) => {
  const options = BATTLE_BACKGROUNDS.filter((name) => name !== previous);
  return options[Math.floor(Math.random() * options.length)];
};
let root, timer = null, dailyClock = null;

const emb = (types, txt, big) => `<span class="emb ${big ? 'big' : ''}" style="--a:${TC[types[0]] || '#667'};--b:${TC[types[1] || types[0]] || '#667'}">${esc(txt)}</span>`;
const tags = (ty) => ty.map((x) => `<i style="background:${TC[x]}">${TES[x] || x}</i>`).join('');
const pct = (p) => (p.max ? Math.round((100 * p.hp) / p.max) : 0);
const bar = (p) => `<div class="bar"><b class="${pct(p) < 20 ? 'low' : pct(p) < 50 ? 'mid' : ''}" style="width:${pct(p)}%"></b></div>`;
const genderMark = (g) => g === 'M' ? '♂' : g === 'F' ? '♀' : '';
const genderBadge = (g) => genderMark(g) ? `<small class="gender-mark">${genderMark(g)}</small>` : '';
const genderName = (g) => g === 'M' ? 'Macho' : g === 'F' ? 'Hembra' : '';
const teamList = (sets) => `<ul class="team-preview">${describeTeam(sets).map((p) => `<li>${pk(p.species, p.types, 'minis')}<div><b class="team-name" title="${esc(nm('species', p.species))}">${esc(nm('species', p.species))} ${genderBadge(p.gender)}</b><small>Nv ${p.level}</small><span class="team-types team-types-vertical">${tags(p.types)}</span><small class="team-extra">${esc(nm('abilities', p.ability))}${p.item ? ' · ' + ico(p.item) + esc(p.item) : ''}</small></div></li>`).join('')}</ul>`;
const editableTeamList = (sets) => `<p class="team-order-hint">👆 Toca un Pokémon y después otro para intercambiar sus posiciones. El de la posición 1 saldrá primero.</p><ul class="team-preview team-preview-editable">${describeTeam(sets).map((p, i) => `<li class="team-touch-slot ${S.teamSelection === i ? 'selected' : ''}" data-team-slot="${i}" data-team-species="${esc(p.species)}" role="button" tabindex="0" aria-pressed="${S.teamSelection === i}" aria-label="Posición ${i+1}: ${esc(nm('species',p.species))}">${pk(p.species,p.types,'minis')}<div><b class="team-name" title="${esc(nm('species',p.species))}"><span class="team-position">${i+1}º</span> ${esc(nm('species',p.species))} ${genderBadge(p.gender)}</b><small>Nv ${p.level}</small><span class="team-types team-types-vertical">${tags(p.types)}</span><small class="team-extra">${esc(nm('abilities',p.ability))}${p.item ? ' · '+ico(p.item)+esc(p.item):''}</small></div></li>`).join('')}</ul>`;
// Sprites locales (ver services/sprites.js). Si falta el archivo, el espacio queda vacío.
const spriteFile = (kind, key) => {
  if (kind === 'trainers') return key;
  if (kind === 'minis') return String(key).replace(/[_-].*$/, '').toUpperCase();
  const aliases = {
    'AEGISLASH_SHIELD': kind === 'pokemon-back' ? 'AEGISLASH_shield' : 'AEGISLASH-SHIELD',
    'AEGISLASH_SWORD': kind === 'pokemon-back' ? 'AEGISLASH-sword' : 'AEGISLASH_SWORD',
    'EISCUE_ICE-FACE': kind === 'pokemon-back' ? 'EISCUE_Ice-face' : 'EISCUE',
    'EISCUE_NOICE-FACE': 'EISCUE_Noice-Face',
    'LYCANROC': 'LYCANROC_DIURNO',
    'LYCANROC-MIDDAY': 'LYCANROC_DIURNO',
    'LYCANROC-DUSK': 'LYCANROC_CREPUSCULAR',
    'OINKOLOGNE-FEMALE': 'OINKOLOGNE_female',
    'OINKOLOGNE-MALE': 'OINKOLOGNE',
    'INDEEDEE-FEMALE': 'INDEEDEE_female',
    'INDEEDEE-MALE': 'INDEEDEE',
    'BASCULEGION-FEMALE': 'BASCULEGION_female',
    'BASCULEGION-MALE': 'BASCULEGION',
    'MEOWSTIC-F': 'MEOWSTIC_female',
    'MEOWSTIC-M': 'MEOWSTIC_male',
    'INDEEDEE-F': 'INDEEDEE_female',
    'INDEEDEE-M': 'INDEEDEE',
    'OINKOLOGNE-F': 'OINKOLOGNE_female',
    'OINKOLOGNE-M': 'OINKOLOGNE',
    'BASCULEGION-F': 'BASCULEGION_female',
    'BASCULEGION-M': 'BASCULEGION',
    'NECROZMA-DUSK-MANE': 'NECROZMA',
    'NECROZMA-DUSKMANE': 'NECROZMA'
  };
  const normalized = String(key).toUpperCase();
  return aliases[normalized] || normalized;
};
const FEMALE_SPRITES = new Set('ABOMASNOW AIPOM ALAKAZAM AMBIPOM BASCULEGION BEAUTIFLY BIBAREL BIDOOF BLAZIKEN BUIZEL BUTTERFREE CACTURNE CAMERUPT COMBEE COMBUSKEN CROAGUNK DODRIO DODUO DONPHAN DUSTOX FINNEON FLOATZEL FRILLISH GABITE GARCHOMP GIBLE GIRAFARIG GLIGAR GLOOM GOLBAT GOLDEEN GULPIN GYARADOS HERACROSS HIPPOPOTAS HIPPOWDON HOUNDOOM HYPNO INDEEDEE JELLICENT KADABRA KRICKETOT KRICKETUNE LEDIAN LEDYBA LUDICOLO LUMINEON LUXIO LUXRAY MAGIKARP MAMOSWINE MEDICHAM MEDITITE MEGANIUM MEOWSTIC MILOTIC MURKROW NUMEL NUZLEAF OCTILLERY OINKOLOGNE PACHIRISU PIKACHU PILOSWINE POLITOED PYROAR QUAGSIRE RAICHU RATICATE RATTATA RELICANTH RHYDON RHYHORN RHYPERIOR ROSELIA ROSERADE SCIZOR SCYTHER SEAKING SHIFTRY SHINX SNEASEL_HISUI SNEASEL SNOVER STARAPTOR STARAVIA STARLY STEELIX SUDOWOODO SWALOT TANGROWTH TORCHIC TOXICROAK UNFEZANT URSARING VENUSAUR VILEPLUME WEAVILE WOBBUFFET WOOPER XATU ZUBAT'.split(' '));
const im = (kind, key, fb, cls = '', gender = '') => {
  let file = spriteFile(kind, key);
  if (kind !== 'minis' && gender === 'F' && FEMALE_SPRITES.has(file)) file += '_female';
  else if (kind !== 'minis' && gender === 'M' && file === 'MEOWSTIC') file += '_male';
  const fallback = kind === 'minis' ? `data-fallback="${BASE}pokemon/${esc(spriteFile('pokemon', key))}.png"` : '';
  return `<span class="av ${cls}"><img loading="${kind === 'items' ? 'eager' : 'lazy'}" decoding="async" src="${BASE}${kind}/${esc(file)}.png" ${fallback} alt="" onload="this.parentNode.classList.add('ok')"></span>`;
};
const av = (x, big) => im('trainers', x.sprite || x.id, emb(['Ghost', 'Dragon'], x.nombre[0], big), big ? 'big' : '');
const pk = (sp, types, kind, big, gender = '') => im(kind, spriteKey(sp), emb(types, sp.slice(0, 2), !!big), big === true ? 'big' : big || '', gender);
const substituteSprite = (side) => {
  const folder = side === 'me' ? 'gen5-back' : 'gen5';
  const src = `https://play.pokemonshowdown.com/sprites/substitutes/${folder}/substitute.png`;
  return `<span class="av xl substitute-sprite"><img loading="eager" decoding="async" src="${src}" alt="Sustituto" onload="this.parentNode.classList.add('ok')" onerror="this.parentNode.classList.add('img-error')"></span>`;
};
const ico = (item) => im('items', idOf(item), '', 'ico');
const logo = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff"/><path d="M2 20a18 18 0 0 1 36 0z" fill="#e0312d"/><path d="M2 20h36" stroke="#1a1d29" stroke-width="3"/><circle cx="20" cy="20" r="6" fill="#fff" stroke="#1a1d29" stroke-width="3"/></svg>`;

const REGIONAL_TOURNAMENTS = [
  { id: 'kanto', name: 'Kanto', generation: 'Primera generación', number: '01', emblem: '🏙️', tagline: 'Donde comienza tu aventura', available: true },
  { id: 'johto', name: 'Johto', generation: 'Segunda generación', number: '02', emblem: '🛕', tagline: 'Una nueva región te espera', available: false },
  { id: 'hoenn', name: 'Hoenn', generation: 'Tercera generación', number: '03', emblem: '🌊', tagline: 'Tierra, mar y grandes desafíos', available: false },
  { id: 'sinnoh', name: 'Sinnoh', generation: 'Cuarta generación', number: '04', emblem: '🏔️', tagline: 'Misterios en la cima del mundo', available: false },
  { id: 'teselia', name: 'Teselia', generation: 'Quinta generación', number: '05', emblem: '🌆', tagline: 'Una región llena de contrastes', available: false },
  { id: 'kalos', name: 'Kalos', generation: 'Sexta generación', number: '06', emblem: '🗼', tagline: 'Elegancia y nuevos vínculos', available: false },
  { id: 'alola', name: 'Alola', generation: 'Séptima generación', number: '07', emblem: '🌺', tagline: 'Un viaje entre islas', available: false },
  { id: 'galar', name: 'Galar', generation: 'Octava generación', number: '08', emblem: '🏟️', tagline: 'El espectáculo de los grandes estadios', available: false },
  { id: 'paldea', name: 'Paldea', generation: 'Novena generación', number: '09', emblem: '🏫', tagline: 'Tu propia aventura por descubrir', available: false },
];

const regionalTimeline = (regionId = S.tournamentRegion || 'kanto', progress = getRegionalTournamentProgress(regionId), activeIndex = progress.currentStage) => {
  const stages = getRegionalLeague(regionId) || [];
  const region = REGIONAL_TOURNAMENTS.find((entry) => entry.id === regionId);
  const name = region?.name || regionId;
  const doneCount = progress.completedStages.length;
  const percent = progress.completed ? 100 : Math.round((doneCount / stages.length) * 100);
  const renderStage = (stage, index) => {
    const complete = progress.completedStages.includes(stage.id);
    const current = !progress.completed && index === activeIndex;
    return `<li class="kanto-stage ${complete ? 'is-done' : current ? 'is-current' : 'is-upcoming'}" ${current ? 'aria-current="step"' : ''}>
      <span class="kanto-stage-marker">${complete ? '✓' : index + 1}</span>
      ${im('trainers', stage.trainer.sprite || stage.trainer.id, '', 'kanto-stage-sprite')}
      <span class="kanto-stage-copy"><small>${stage.label}</small><b>${esc(stage.title)}</b><em>${esc(stage.subtitle)}</em></span>
      <span class="kanto-stage-status">${complete ? 'SUPERADO' : current ? 'AHORA' : 'PENDIENTE'}</span>
    </li>`;
  };
  const groupTitle = regionId === 'galar' ? '🏟️ Copa de Campeones y final' : regionId === 'alola' ? '👑 Alto Mando y Campeón' : '👑 Alto Mando y Campeón';
  const progressText = progress.completed ? '¡Región completada! Has conquistado el desafío regional.' : `Has superado ${doneCount} de ${stages.length} combates · Te quedan ${stages.length - doneCount}.`;
  return `<section class="kanto-timeline card" aria-label="Progreso del desafío regional de ${esc(name)}">
    <div class="kanto-timeline-head"><div><span class="regional-kicker">TU CAMINO A LA VICTORIA</span><h2>🏆 Desafío de ${esc(name)}</h2></div><b>${doneCount}/${stages.length}<small> combates</small></b></div>
    <div class="kanto-progress-track"><span style="width:${percent}%"></span></div>
    <p class="kanto-progress-caption">${progressText}</p>
    <section class="kanto-stage-group kanto-gym-stages"><h3>${regionId === 'alola' ? '🌴 Grandes Pruebas' : regionId === 'galar' ? '🏟️ Estadios' : '🏅 Líderes de Gimnasio'}</h3><ol class="kanto-stage-list">${stages.slice(0, 8).map(renderStage).join('')}</ol></section>
    <section class="kanto-stage-group kanto-elite-stages"><h3>${groupTitle}</h3><ol class="kanto-stage-list">${stages.slice(8).map((stage, index) => renderStage(stage, index + 8)).join('')}</ol></section>
  </section>`;
};
const heldEquipmentPanel = (save) => {
  const unlocked = getHeldItemCatalog().filter((item) => getHeldItemState(item, save).owned);
  const options = unlocked.map((item) => '<option value="' + esc(item.id) + '">' + esc(item.name) + '</option>').join('');
  return '<section class="held-equipment card"><div class="profile-section-intro"><div><h2>🎒 Objetos equipados</h2><p>Desbloquea cada objeto una vez y equípalo a tantos Pokémon de tu colección como quieras.</p></div><b>' + unlocked.length + ' objetos</b></div>' +
    (save.collection.pokemon.length ? '<div class="held-equipment-list">' + save.collection.pokemon.map((pokemon) => '<label class="held-equipment-row"><span><b>' + esc(nm('species', pokemon.id) || pokemon.id) + '</b><small>' + (pokemon.heldItem ? 'Equipado: ' + esc(pokemon.heldItem) : 'Sin objeto equipado') + '</small></span><select data-equip-pokemon="' + esc(pokemon.id) + '" aria-label="Objeto de ' + esc(pokemon.id) + '"' + (unlocked.length ? '' : ' disabled') + '><option value="">Sin objeto</option>' + options.replace('value="' + esc(pokemon.heldItem || '') + '"', 'value="' + esc(pokemon.heldItem || '') + '" selected') + '</select></label>').join('') + '</div>' : '<p class="mut">Consigue Pokémon para poder equiparles objetos.</p>') +
    (!unlocked.length ? '<p class="held-empty">Todavía no has desbloqueado objetos. <button class="lnk" data-act="itemsShop">Visita la tienda de objetos →</button></p>' : '') + '</section>';
};
const attachCollectionItems = (team) => {
  const owned = new Map(loadSave().collection.pokemon.map((entry) => [toID(entry.id), entry]));
  return team.map((pokemon) => {
    const entry = owned.get(toID(pokemon.species)), config = entry?.pokemonConfig;
    return {
      ...pokemon,
      item: entry?.heldItem || pokemon.item || '',
      ...(config ? { moves: [...config.moves], nature: config.nature, ...(S.level === 4 ? {} : { ivs: { ...config.ivs }, evs: { ...config.evs } }) } : {}),
    };
  });
};
const regionalTrainerTeam = (trainer, difficulty, regionId = S.tournamentRegion || 'kanto') => trainer ? trainerTeam({ ...trainer, id: `${trainer.id}-${regionId}` }, difficulty) : [];
const pokemonEditorPanel = (pokemon) => {
  if (!pokemon) return '';
  const data = getPokemonEditorData(pokemon.id);
  const config = pokemon.pokemonConfig || {
    moves: buildSpeciesMoveset(pokemon.id),
    nature: 'Serious',
    ivs: { hp:31, atk:31, def:31, spa:31, spd:31, spe:31 },
    evs: { hp:0, atk:0, def:0, spa:0, spd:0, spe:0 },
  };
  const stats = [['hp','PS'],['atk','Ataque'],['def','Defensa'],['spa','At. Esp.'],['spd','Def. Esp.'],['spe','Velocidad']];
  const moveOptions = (selected) => data.moves.map((move) => '<option value="'+esc(move.name)+'"'+(move.name===selected?' selected':'')+'>'+esc(nm('moves',move.name)||move.name)+' · '+esc(TES[move.type]||move.type)+' · '+esc(move.category)+'</option>').join('');
  return '<div class="pokemon-editor-backdrop" role="presentation"><section class="pokemon-editor card" role="dialog" aria-modal="true" aria-labelledby="pokemon-editor-title"><div class="profile-section-intro"><div><span class="regional-kicker">PREPARACIÓN DEL EQUIPO</span><h2>Configurar '+esc(nm('species',pokemon.id)||pokemon.id)+'</h2><p>Los cambios se guardan en tu colección y se aplican al elegirlo en el Torneo Regional.</p></div><button class="btn sec" data-act="pokemonEditorCancel">Cerrar</button></div>'+
    '<div class="pokemon-editor-moves"><h3>Movimientos</h3>'+[0,1,2,3].map((index)=>'<label>Movimiento '+(index+1)+'<select id="pokemon-config-move-'+index+'">'+moveOptions(config.moves[index])+'</select></label>').join('')+'</div>'+
    '<label class="pokemon-editor-nature">Naturaleza<select id="pokemon-config-nature">'+data.natures.map((nature)=>'<option value="'+nature+'"'+(nature===config.nature?' selected':'')+'>'+nature+'</option>').join('')+'</select></label>'+
    '<div class="pokemon-editor-stats"><section><h3>IVs <small>0–31</small></h3>'+stats.map(([key,label])=>'<label>'+label+'<input type="number" min="0" max="31" step="1" id="pokemon-config-iv-'+key+'" value="'+config.ivs[key]+'"></label>').join('')+'</section><section><h3>EVs <small>0–252 · máximo 510</small></h3>'+stats.map(([key,label])=>'<label>'+label+'<input type="number" min="0" max="252" step="1" id="pokemon-config-ev-'+key+'" value="'+config.evs[key]+'"></label>').join('')+'</section></div>'+
    '<p class="pokemon-editor-message" role="status">'+esc(S.pokemonEditorMessage||'')+'</p><div class="pokemon-editor-actions"><button class="btn" data-act="pokemonEditorSave">Guardar configuración</button><button class="btn sec" data-act="pokemonEditorCancel">Cancelar</button></div></section></div>';
};

const VIEWS = {
  profile: () => {
    syncAchievementRewards();
    const current=S.profile, save=loadSave(), selected=S.avatarSelection||current?.avatarId||TRAINERS[0]?.id;
    const tab=['general','collection','achievements'].includes(S.profileTab)?S.profileTab:'general';
    const achievements=getAchievementStates(save), earned=achievements.filter(x=>x.earned).length;
    const dexOrder=new Map(allPokemonDex().map((p,i)=>[toID(p.name),i]));
    const catalog=new Map(getShopCatalog().map(item=>[toID(item.id),item]));
    const owned=save.collection.pokemon.map(entry=>{const item=catalog.get(toID(entry.id));return item?{...item}: {id:entry.id,name:entry.id,types:[],generation:0};})
      .sort((a,b)=>(dexOrder.get(toID(a.name))??Number.MAX_SAFE_INTEGER)-(dexOrder.get(toID(b.name))??Number.MAX_SAFE_INTEGER)||a.name.localeCompare(b.name,'es'));
    const selectedAchievement=achievements.find(x=>x.id===S.selectedAchievement);
    const avatarOptions=[...TRAINERS,...getTrainerSkinCatalog().filter((skin)=>getTrainerSkinState(skin,save).owned)];
    const tabs=current?'<div class="profile-tabs" role="tablist" aria-label="Apartados del perfil"><button class="profile-tab '+(tab==='general'?'active':'')+'" role="tab" aria-selected="'+(tab==='general')+'" data-act="profileTab:general">👤 General</button><button class="profile-tab '+(tab==='collection'?'active':'')+'" role="tab" aria-selected="'+(tab==='collection')+'" data-act="profileTab:collection">📦 Colección <small>'+save.collection.pokemon.length+'</small></button><button class="profile-tab '+(tab==='achievements'?'active':'')+'" role="tab" aria-selected="'+(tab==='achievements')+'" data-act="profileTab:achievements">🏆 Logros <small>'+earned+'/'+achievements.length+'</small></button></div>':'';
    let content='';
    if(!current||tab==='general'){
      content='<div class="card profile-form"><label for="profile-name">Nombre de entrenador</label><input id="profile-name" maxlength="20" minlength="2" autocomplete="nickname" placeholder="Tu nombre" value="'+esc(S.profileName||current?.username||'')+'"><small>Entre 2 y 20 caracteres.</small><h2>Elige tu avatar</h2><div class="avatar-picker">'+avatarOptions.map(trainer=>'<button type="button" class="avatar-option '+(selected===trainer.id?'selected':'')+'" data-act="avatar:'+trainer.id+'" aria-pressed="'+(selected===trainer.id)+'" aria-label="Elegir '+esc(trainer.nombre)+'">'+av(trainer,true)+'<span>'+esc(trainer.nombre)+'</span>'+(trainer.price?'<small>Skin desbloqueada</small>':'')+'</button>').join('')+'</div><p class="profile-error" role="alert" aria-live="polite">'+esc(S.profileError||'')+'</p><button class="btn profile-save" data-act="profileSave">'+(current?'Guardar cambios':'Crear partida')+'</button></div>'+
      (current?'<section class="card save-tools"><h2>Tu partida</h2><p>Guarda una copia o restaura tu progreso en otro navegador o dispositivo.</p><div class="save-actions"><button class="btn sec" data-act="exportSave">⬇ Exportar partida JSON</button><label class="btn sec import-label" for="save-import">⬆ Importar partida JSON</label><input id="save-import" type="file" accept=".json,application/json" hidden></div><button class="btn danger save-delete-button" data-act="deleteSaveRequest">🗑 Borrar partida</button>'+(S.pendingImport?'<div class="import-preview"><b>Partida encontrada</b><p>Entrenador: '+esc(S.pendingImport.summary.username)+' · '+S.pendingImport.summary.balance+' PB · '+S.pendingImport.summary.pokemon+' Pokémon · '+S.pendingImport.summary.battles+' combates.</p><p>Al confirmar, sustituirá tu partida actual. Se conservará una copia de seguridad.</p><button class="btn" data-act="confirmImport">Confirmar importación</button> <button class="btn sec" data-act="cancelImport">Cancelar</button></div>':'')+'<p class="profile-error" role="alert">'+esc(S.importError||'')+'</p></section>':'');
    }else if(tab==='collection'){
      const manager=getPlayerTeams();
      const dexNumber=item=>item.num!==undefined?Number(item.num):(dexOrder.get(toID(item.name))??Number.MAX_SAFE_INTEGER);
      const ownedDex=[...owned].sort((a,b)=>dexNumber(a)-dexNumber(b)||a.name.localeCompare(b.name));
      const teamMarkup=manager.teams.map((team,index)=>'<article class="manager-team '+(S.teamEditingIndex===index?'editing':'')+'"><div class="manager-team-head"><b>'+esc(team.name)+'</b><small>'+team.pokemonIds.length+'/6 Pokémon</small></div><div class="manager-team-sprites">'+(team.pokemonIds.length?team.pokemonIds.map(id=>{const mon=catalog.get(toID(id));return mon?pk(mon.name,mon.types,'minis'):'<span>?</span>';}).join(''):'<span class="manager-team-empty">＋</span>')+'</div><button class="btn sec" data-act="managerTeamEdit:'+index+'">'+(S.teamEditingIndex===index?'Cerrar editor':'Editar equipo')+'</button></article>').join('');
      const editTeam=S.teamEditingIndex===null?null:manager.teams[S.teamEditingIndex];
      content='<section class="profile-collection"><div class="manager-heading"><div><h2>Mi colección</h2><p>Mini sprites ordenados por número de Pokédex.</p></div><b>'+owned.length+' Pokémon</b></div><input id="profile-collection-filter" class="dex-filter" type="search" placeholder="Buscar Pokémon…" value="'+esc(S.collectionSearch)+'" autocomplete="off">'+
      (owned.length?'<div class="manager-dex-grid">'+ownedDex.map(item=>'<button type="button" class="manager-dex-mon" data-profile-pokemon data-search="'+esc(toID(item.name+' '+(nm('species',item.name)||item.name)))+'" data-act="managerPokemon:'+encodeURIComponent(item.id)+'" title="'+esc(nm('species',item.name)||item.name)+'">'+pk(item.name,item.types,'minis')+'<small>#'+String(item.num||dexOrder.get(toID(item.name))+1).padStart(3,'0')+'</small></button>').join('')+'</div>':'<div class="collection-empty card"><span>📦</span><h2>Tu colección está vacía</h2><p>Cuando consigas Pokémon, aparecerán aquí.</p><button class="btn" data-act="go:shop">Explorar la tienda</button></div>')+
      '<section class="manager-teams"><div class="manager-teams-title"><div><h2>👥 Mis equipos</h2><p>Prepara hasta seis Pokémon por equipo.</p></div><b>'+manager.slots+' / 10</b></div><div class="manager-team-grid">'+teamMarkup+'</div><div class="manager-team-actions">'+(manager.slots<10?'<button class="btn" data-act="managerBuySlot">＋ Desbloquear equipo · 250 PB</button>':'<span>Has desbloqueado los diez espacios disponibles.</span>')+'</div>'+
      (editTeam?'<div class="manager-team-editor"><h3>Editar '+esc(editTeam.name)+'</h3><p>Selecciona hasta seis Pokémon de tu colección. Pulsa de nuevo para quitarlos.</p><div class="manager-team-picker">'+ownedDex.map(item=>'<button type="button" class="manager-picker-mon '+(editTeam.pokemonIds.some(id=>toID(id)===toID(item.id))?'selected':'')+'" data-act="managerTeamToggle:'+S.teamEditingIndex+':'+encodeURIComponent(item.id)+'" aria-pressed="'+editTeam.pokemonIds.some(id=>toID(id)===toID(item.id))+'">'+pk(item.name,item.types,'minis')+'<small>'+esc(nm('species',item.name)||item.name)+'</small></button>').join('')+'</div><button class="btn" data-act="managerTeamSave:'+S.teamEditingIndex+'">Guardar equipo</button></div>':'')+'</section></section>'+heldEquipmentPanel(save);
    }else{
      content='<section class="profile-achievements"><div class="profile-section-intro"><div><h2>Logros</h2><p>Completa retos para llenar tu vitrina de medallas.</p></div><b>'+earned+' / '+achievements.length+'</b></div><div class="achievement-grid">'+achievements.map(item=>'<button class="achievement-card '+(item.earned?'is-earned':'is-locked')+(item.ranks?' tier-'+item.tier:'')+'" data-act="achievement:'+item.id+'" aria-label="'+esc(item.title)+'. '+(item.earned?esc(item.tierName):'Bloqueado')+'. Ver cómo conseguirlo"><span class="achievement-icon">'+item.icon+'</span><b>'+esc(item.title)+'</b>'+(item.ranks?'<strong class="achievement-rank">'+(item.earned?esc(item.tierName):'Sin rango')+'</strong>':'<small>'+(item.earned?'¡Conseguido!':'Por conseguir')+'</small>')+(item.nextTarget?'<span class="achievement-progress">'+item.current+'/'+item.nextTarget+'</span>':'')+'</button>').join('')+'</div>'+
      (selectedAchievement?'<div class="achievement-detail card" role="status"><button class="lnk achievement-close" data-act="achievementClose" aria-label="Cerrar">✕</button><span class="achievement-icon">'+selectedAchievement.icon+'</span><div><b>'+esc(selectedAchievement.title)+' · '+(selectedAchievement.ranks?esc(selectedAchievement.tierName):(selectedAchievement.earned?'Completado':'Bloqueado'))+'</b><p>'+esc(selectedAchievement.description)+'</p>'+(selectedAchievement.ranks?'<small>Progreso: '+selectedAchievement.current+' / '+(selectedAchievement.nextTarget||selectedAchievement.current)+' · '+(selectedAchievement.next?'Siguiente rango: '+esc(selectedAchievement.next.name):'Rango máximo alcanzado')+'</small>':selectedAchievement.target?'<small>Progreso: '+selectedAchievement.current+' / '+selectedAchievement.target+'</small>':'')+'<small class="achievement-reward">'+(selectedAchievement.ranks?(selectedAchievement.next?'Siguiente recompensa: +'+selectedAchievement.nextReward+' PB':'Todos los rangos completados.'):(selectedAchievement.reward?(selectedAchievement.rewardClaimed?'Recompensa entregada: +':'Recompensa: +')+selectedAchievement.reward+' PB':'Logro honorífico: sin recompensa PB.'))+'</small>'+'</div></div>':'')+'</section>';
    }
    return '<section class="profile-screen"><div class="profile-heading"><span class="regional-kicker">TU IDENTIDAD DE ENTRENADOR</span><h1>'+(current?'Mi perfil':'Comienza tu aventura')+'</h1><p>'+(current?'Gestiona tu identidad, tus Pokémon y tus logros.':'Crea tu partida para empezar tu viaje por el mundo Pokémon.')+'</p></div>'+tabs+content+'</section>';
  },
  home: () => {
    const rs = loadResults();
    const save = loadSave();
    const daily = getDailyChallenge();
    const completed = save.wallet.transactions.some((tx) => tx.reference === `daily:${daily.dateKey}` && tx.type === 'credit');
    return `<section class="card home-player-card"><div>${av(getTrainerAvatarById(save.profile?.avatarId) || TRAINERS[0], true)}<div><b>${esc(save.profile?.username || 'Entrenador')}</b><small>Tu aventura · ${save.wallet.balance} PB</small></div></div><button class="btn sec" data-act="go:profile">Mi perfil</button></section>
    <section class="daily-entry card" aria-labelledby="daily-entry-title" data-daily-date="${daily.dateKey}">
      <div class="daily-entry-copy"><span class="regional-kicker">DESAFÍO GLOBAL · HOY</span><h2 id="daily-entry-title">🏆 Desafío Diario</h2>
      <div class="daily-opponent">${av(daily.trainer, true)}<div><b>${esc(daily.trainer.nombre)}</b><small>${esc(daily.trainer.clase || daily.trainer.region || 'Entrenador Pokémon')}</small></div></div>
      <p>El mismo equipo aleatorio de seis Pokémon para todos. Dificultad difícil · Recompensa: <b>50 PB</b>.</p>
      <div class="daily-countdown-line"><span>${completed ? '✓ Recompensa conseguida hoy' : 'Tiempo para el siguiente desafío'}</span><b id="daily-countdown">--:--:--</b></div>
      <button class="btn daily-entry-button" data-act="daily">${completed ? 'Volver a combatir' : 'Aceptar desafío'} <span aria-hidden="true">→</span></button></div>
      <div class="daily-entry-mark" aria-hidden="true"><span>🏆</span><small>DIARIO</small></div>
    </section>
    <section class="regional-entry card" aria-labelledby="regional-entry-title">
      <div class="regional-entry-copy"><span class="regional-kicker">TU AVENTURA COMIENZA AQUÍ</span><h2 id="regional-entry-title">🏆 Torneo Regional</h2><p>Recorre las nueve regiones Pokémon, conquista sus Ligas y escribe tu propia historia.</p><button class="btn regional-entry-button" data-act="go:regional">Explorar torneos <span aria-hidden="true">→</span></button></div>
      <div class="regional-entry-mark" aria-hidden="true"><span>🏆</span><small>9 REGIONES</small></div>
    </section>
    ${rs.length ? `<h2 style="margin-top:1.4rem">${t('home.recent')}</h2><div class="grid">${rs.slice(0, 6).map((r) => `<div class="card"><b class="${r.win ? 'win' : 'lose'}">${r.win ? t('res.win') : t('res.lose')}</b> vs ${esc(r.trainer)}<br><small>${t('lvl.' + r.level)} · ${r.turns} turnos</small></div>`).join('')}</div>` : ''}`;
  },
  regional: () => {
    const progressByRegion = Object.fromEntries(REGIONAL_TOURNAMENTS.map((region) => [region.id, getRegionalTournamentProgress(region.id)]));
    const completedRegions = REGIONAL_TOURNAMENTS.filter((region) => progressByRegion[region.id].fullTournamentWins > 0).length;
    return `
    <section class="regional-heading">
      <button class="regional-back" data-act="go:home" aria-label="Volver al inicio">← <span>Inicio</span></button>
      <div class="regional-heading-title"><span class="regional-kicker">CAMPAÑA PRINCIPAL</span><h1>🏆 Torneos Regionales</h1><p>Recorre las nueve regiones, supera sus desafíos y conviértete en el mejor entrenador.</p></div>
      <div class="regional-progress"><b>${completedRegions} <small>/ 9</small></b><span>REGIONES COMPLETADAS</span></div>
    </section>
    <div class="regional-grid" aria-label="Torneos regionales">
      ${REGIONAL_TOURNAMENTS.map((region, index) => {
        const progress = progressByRegion[region.id];
        const unlocked = index === 0 || progressByRegion[REGIONAL_TOURNAMENTS[index - 1].id].fullTournamentWins > 0;
        const status = progress.completed ? 'LIGA COMPLETADA' : unlocked ? progress.currentStage ? 'EN CURSO · ' + progress.currentStage + '/13' : progress.fullTournamentWins ? 'DESBLOQUEADA' : 'DISPONIBLE' : 'COMPLETA ' + REGIONAL_TOURNAMENTS[index - 1].name.toUpperCase() + ' PARA DESBLOQUEAR';
        return `<article class="regional-card ${unlocked ? 'is-available' : 'is-locked'}" data-region="${region.id}" ${unlocked ? '' : 'aria-disabled="true"'}>
          <div class="regional-card-top"><span class="regional-number">${region.number}</span>${progress.completed ? '<span class="regional-status">COMPLETADA</span>' : unlocked ? '<span class="regional-status">DISPONIBLE</span>' : '<span class="regional-lock" aria-label="Bloqueado">🔒</span>'}</div>
          <div class="regional-emblem" aria-hidden="true">${region.emblem}</div>
          <div class="regional-card-copy"><span class="regional-generation">${region.generation}</span><h2>${region.name}</h2><p>${region.tagline}</p></div>
          <div class="regional-card-bottom"><span>${status}</span><span aria-hidden="true">${unlocked ? '✦' : '🔒'}</span></div>
          ${unlocked ? '<button class="regional-card-action" data-act="regionalEnter:' + region.id + '" aria-label="Entrar en el torneo de ' + region.name + '"> ' + (progress.completed ? 'REPETIR DESAFÍO →' : progress.currentStage ? 'CONTINUAR DESAFÍO →' : 'EMPEZAR DESAFÍO →') + '</button>' : ''}
        </article>`;
      }).join('')}
    </div>
    <p class="regional-footnote">Cada liga completada desbloquea la siguiente región y otorga 150 PB adicionales.</p>`;
  },
  regionalTournament: () => {
    const regionId = S.tournamentRegion || 'kanto';
    const region = REGIONAL_TOURNAMENTS.find((entry) => entry.id === regionId) || REGIONAL_TOURNAMENTS[0];
    const stages = getRegionalLeague(regionId) || [];
    const progress = getRegionalTournamentProgress(regionId);
    const stage = stages[Math.min(progress.currentStage, stages.length - 1)];
    const stageTrainer = stage?.trainer;
    const finalTrainer = stages[stages.length - 1]?.trainer;
    const selectedTeam = progress.selectedTeam?.length === 6 ? progress.selectedTeam : progress.giftedTeam;
    const tournamentTeam = selectedTeam?.length === 6 ? attachCollectionItems(buildRegionalGiftTeam(selectedTeam, progress.difficulty || 3, regionId)) : [];
    const opponentTeam = stageTrainer ? regionalTrainerTeam(stageTrainer, progress.difficulty || 3, regionId) : [];
    return `<section class="regional-heading">
      <button class="regional-back" data-act="go:regional" aria-label="Volver a torneos regionales">← <span>Torneos</span></button>
      <div class="regional-heading-title"><span class="regional-kicker">REGIÓN DE ${region.name.toUpperCase()} · DESAFÍO REGIONAL</span><h1>🏆 Desafío de ${region.name}</h1><p>Supera todos los combates de la región y conquista su título de campeón.</p></div>
      <div class="regional-progress"><b>${progress.fullTournamentWins}<small>×</small></b><span>LIGAS GANADAS</span></div>
    </section>
    ${S.showTournamentDifficulty ? (() => { const difficultyProgress = getDifficultyProgress(); const selected = LEVELS.find((level) => level.id === S.selectedTournamentDifficulty); return `<div class="tournament-difficulty-backdrop"><section class="card tournament-difficulty-modal" role="dialog" aria-modal="true" aria-labelledby="tournament-difficulty-title"><span class="regional-kicker">ANTES DE EMPEZAR</span><h2 id="tournament-difficulty-title">Elige la dificultad</h2><p>Selecciona el reto al que quieres enfrentarte. La dificultad se mantendrá durante toda la liga.</p>
       <div class="tournament-difficulty-options">${LEVELS.map((level) => { const ball = ['POKEBALL.png','GREATBALL.png','ULTRABALL.png','MASTERBALL.png'][level.id - 1]; const locked = level.id === 4 && !difficultyProgress.infernalUnlocked; return `<button type="button" class="difficulty-choice ${level.id === 4 ? 'inf' : ''} ${locked ? 'locked' : ''} ${S.selectedTournamentDifficulty === level.id ? 'selected' : ''}" data-act="tournamentDifficultyPick:${level.id}" aria-pressed="${S.selectedTournamentDifficulty === level.id}" ${locked ? 'disabled title="Gana en Fácil, Normal y Difícil para desbloquear Infernal"' : ''}><img src="${BASE}sprites/items/${ball}" alt=""><b>${t('lvl.' + level.id)}</b>${locked ? '<span class="difficulty-lock">🔒</span>' : ''}</button>`; }).join('')}</div>
       ${selected ? `<div class="tournament-difficulty-description"><b>${t('lvl.' + selected.id)}</b><p>${t('lvl.d' + selected.id)}</p></div>` : '<div class="tournament-difficulty-description is-empty">Selecciona una dificultad para ver sus características.</div>'}
       <button class="btn tournament-difficulty-confirm" data-act="tournamentDifficultyConfirm" ${selected ? '' : 'disabled'}>Seleccionar dificultad</button><small class="difficulty-note">${difficultyProgress.infernalUnlocked ? '¡Dificultad Infernal desbloqueada!' : 'Infernal se desbloquea al ganar una vez en Fácil, Normal y Difícil.'}</small><button class="btn sec tournament-difficulty-cancel" data-act="tournamentDifficultyCancel">Ahora no</button></section></div>`; })() : ''}
    <div class="regional-selected-difficulty"><span>DIFICULTAD ACTIVA</span><b>${t('lvl.' + (progress.difficulty || S.tournamentLevel || 3))}</b><small>Equipo bloqueado durante el torneo</small></div>
    ${(progress.currentStage > 0 || progress.difficulty) && !progress.completed ? '<button class="btn sec regional-abandon" data-act="abandonTournamentPrompt">Abandonar torneo</button>' : ''}
    ${regionalTimeline(regionId, progress)}
    ${progress.completed ? `<section class="kanto-champion-card card"><div class="kanto-champion-copy"><span class="regional-kicker">CAMPEÓN DE ${region.name.toUpperCase()}</span><h2>¡${region.name} es tuya!</h2><p>Has conquistado el desafío regional y has ganado <b>${REGIONAL_TOURNAMENT_REWARD} PB</b> extra.</p><button class="btn" data-act="tournamentReplay">Volver a disputar el desafío</button> <button class="btn sec" data-act="go:regional">Ver regiones</button></div>${av(finalTrainer, true)}</section>` : `<section class="kanto-next-opponent card">
      <div class="kanto-next-art">${av(stageTrainer, true)}</div>
      <div class="kanto-next-copy"><span class="regional-kicker">SIGUIENTE COMBATE · ${stage.label.toUpperCase()}</span><h2>${esc(stage.title)}</h2><p>${esc(stage.subtitle)}</p><div class="kanto-next-meta"><span>⚔️ Combate individual 6 contra 6</span><span>🪙 20 PB por victoria + 150 PB al completar la región</span></div><button class="btn" data-act="tournamentFight">Empezar combate →</button></div>
    </section>
    <section class="teams regional-tournament-teams">
      <div class="card"><h2>🟦 Tu equipo</h2>${teamList(tournamentTeam)}</div>
      <div class="card"><h2>🟥 Equipo rival</h2>${teamList(opponentTeam)}</div>
    </section>`}`;
  },

  trainers: () => `<h1>${t('tr.title')}</h1><div class="trainer-grid">${TRAINERS.map((x) => `<button class="trainer-card" data-act="pick:${x.id}" aria-label="Desafiar a ${esc(x.nombre)}" title="${esc(x.nombre)}">${av(x, true)}</button>`).join('')}</div>`,
  practice: () => {
    const moves = SHOWDOWN_ANIMATED_MOVE_IDS.map((id) => ({ id, ...moveVisual(id) })).filter((m) => m.exists).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const query = toID(S.practiceSearch);
    const filtered = query ? moves.filter((m) => toID(m.name + ' ' + m.id).includes(query)) : moves;
    return `<section class="practice-heading"><div><h1>🥊 Saco de boxeo</h1><p>Elige cualquier movimiento con coreografía de Showdown. Pikachu lo ejecutará contra un rival inmortal que solo usa Salpicadura.</p></div><b>${moves.length} movimientos animados</b></section><input id="practice-filter" class="dex-filter" type="search" placeholder="Buscar movimiento…" value="${esc(S.practiceSearch)}" autocomplete="off"><div class="practice-moves">${filtered.map((m) => `<button class="practice-move" data-act="practiceMove:${m.id}" style="--move-color:${TC[m.type] || '#777'}"><b>${esc(nm('moves', m.name))}</b><small>${TES[m.type] || m.type} · ${m.category === 'Status' ? 'Estado' : m.category === 'Physical' ? 'Físico' : 'Especial'}</small></button>`).join('') || '<p class="mut">No se han encontrado movimientos.</p>'}</div>`;
  },
  shop: () => {
    const save = loadSave();
    const shopTabs = '<div class="shop-tabs"><button class="btn sec ' + (S.shopTab === 'pokemon' ? 'on' : '') + '" data-act="shopTab:pokemon">🐾 Pokémon</button><button class="btn sec ' + (S.shopTab === 'items' ? 'on' : '') + '" data-act="shopTab:items">🎒 Objetos</button><button class="btn sec ' + (S.shopTab === 'skins' ? 'on' : '') + '" data-act="shopTab:skins">🎭 Skins de entrenador</button></div>';
    if (S.shopTab === 'skins') {
      const skins = getTrainerSkinCatalog();
      const query = toID(S.shopSkinSearch);
      const filtered = skins.filter((skin) => !query || toID(skin.nombre + ' ' + skin.region + ' ' + skin.rarity).includes(query));
      return shopTabs + '<section class="shop-heading"><div><span class="regional-kicker">PERSONALIZA TU IDENTIDAD</span><h1>🎭 Skins de entrenador</h1><p>Desbloquea personajes y trajes alternativos para representar tu perfil. Cada skin se compra una sola vez.</p></div><div class="shop-balance"><small>TU SALDO</small><b>' + save.wallet.balance + ' PB</b></div></section>' +
        '<div class="shop-notice">Las skins son cosméticas y permanentes. Una vez compradas, podrás equiparlas desde aquí o desde Mi perfil; no afectan a los combates.</div>' +
        '<div class="shop-toolbar"><input id="shop-skin-filter" class="dex-filter" type="search" placeholder="Buscar entrenador o región…" value="' + esc(S.shopSkinSearch) + '" autocomplete="off"></div>' +
        '<p class="shop-count">Mostrando ' + filtered.length + ' de ' + skins.length + ' skins · ' + skins.filter((skin) => getTrainerSkinState(skin, save).owned).length + ' desbloqueadas</p>' +
        '<p class="profile-error shop-message" role="status">' + esc(S.shopMessage) + '</p><div class="shop-grid trainer-skin-grid">' +
        (filtered.map((skin) => {
          const state = getTrainerSkinState(skin, save);
          const equipped = save.profile?.avatarId === skin.id;
          const button = state.owned ? (equipped ? 'En uso' : 'Equipar') : !state.affordable ? 'Faltan ' + state.missingPB + ' PB' : 'Comprar · ' + skin.price + ' PB';
          const action = state.owned ? 'shopSkinEquip:' + skin.id : 'shopSkinBuy:' + skin.id;
          return '<article class="shop-card trainer-skin-card ' + (state.owned ? 'is-owned' : '') + '" data-shop-card><div class="shop-card-top"><span>' + esc(skin.region) + '</span><b class="shop-skin-rarity rarity-' + toID(skin.rarity) + '">' + esc(skin.rarity) + '</b></div><div class="trainer-skin-preview">' + av(skin, true) + '</div><h3>' + esc(skin.nombre) + '</h3><div class="shop-card-bottom"><b>' + skin.price + ' PB</b><button class="btn ' + (state.owned ? 'sec' : '') + '" data-act="' + action + '"' + (!state.canPurchase && !state.owned ? ' disabled' : '') + '>' + button + '</button></div></article>';
        }).join('') || '<p class="mut shop-empty">No se han encontrado skins con esa búsqueda.</p>') + '</div>';
    }
    if (S.shopTab === 'items') {
      const itemCatalog = getHeldItemCatalog();
      const query = toID(S.shopItemSearch);
      const filteredItems = itemCatalog.filter((item) => (S.shopItemCategory === 'all' || item.category === S.shopItemCategory)
        && (!query || toID(item.name + ' ' + item.description + ' ' + item.category).includes(query)));
      const pageSize = 40, pages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
      const page = Math.min(S.shopItemPage, pages - 1);
      const shown = filteredItems.slice(page * pageSize, (page + 1) * pageSize);
      const categoryName = { mega: 'Megapiedras', berries: 'Bayas', competitive: 'Competitivos', other: 'Otros objetos' };
      return shopTabs + '<section class="shop-heading"><div><span class="regional-kicker">EQUIPA A TUS COMPAÑEROS</span><h1>🎒 Tienda de objetos</h1><p>Compra cada objeto una sola vez: quedará desbloqueado para equiparlo a todos los Pokémon que quieras.</p></div><div class="shop-balance"><small>TU SALDO</small><b>' + save.wallet.balance + ' PB</b></div></section>' +
        '<div class="shop-notice">Los objetos comprados se pueden reutilizar en varios Pokémon de tu colección. Sus efectos de combate se aplican mediante el simulador. Las megapiedras se pueden desbloquear y equipar, pero la megaevolución todavía no está habilitada en el formato de combate actual.</div>' +
        '<div class="shop-toolbar"><input id="shop-item-filter" class="dex-filter" type="search" placeholder="Buscar objeto…" value="' + esc(S.shopItemSearch) + '" autocomplete="off"></div>' +
        '<div class="shop-filters held-item-filters"><button class="btn sec ' + (S.shopItemCategory === 'all' ? 'on' : '') + '" data-act="shopItemCategory:all">Todos</button>' +
        ['mega','berries','competitive','other'].map((key) => '<button class="btn sec ' + (S.shopItemCategory === key ? 'on' : '') + '" data-act="shopItemCategory:' + key + '">' + categoryName[key] + '</button>').join('') + '</div>' +
        '<p class="shop-count">Mostrando ' + (filteredItems.length ? page * pageSize + 1 : 0) + '–' + Math.min((page + 1) * pageSize, filteredItems.length) + ' de ' + filteredItems.length + ' objetos · Página ' + (page + 1) + '/' + pages + '</p>' +
        '<p class="profile-error shop-message" role="status">' + esc(S.shopMessage) + '</p><div class="shop-grid held-item-grid">' +
        (shown.map((item) => {
          const state = getHeldItemState(item, save);
          const category = categoryName[item.category] || 'Objeto';
          const button = state.owned ? 'Desbloqueado' : !state.affordable ? 'Faltan ' + state.missingPB + ' PB' : 'Comprar · ' + item.price + ' PB';
          return '<article class="shop-card held-item-card ' + (state.owned ? 'is-owned' : '') + '" data-shop-card><div class="shop-card-top"><span>' + category + '</span>' + (item.isMegaStone ? '<b class="shop-legendary">MEGAPIEDRA</b>' : '') + '</div><div class="held-item-icon">' + ico(item.name) + '</div><h3>' + esc(item.name) + '</h3><p class="held-item-description">' + esc(item.description) + '</p>' +
            (item.megaSpecies ? '<small class="shop-species-name">Compatible con ' + esc(item.megaSpecies) + '</small>' : '') +
            '<div class="shop-card-bottom"><b>' + item.price + ' PB</b><button class="btn ' + (state.owned ? 'sec' : '') + '" data-act="shopItemBuy:' + encodeURIComponent(item.id) + '"' + (!state.canPurchase ? ' disabled' : '') + '>' + button + '</button></div></article>';
        }).join('') || '<p class="mut shop-empty">No se han encontrado objetos con esos filtros.</p>') + '</div>' +
        '<div class="shop-pagination"><button class="btn sec" data-act="shopItemPage:prev" ' + (page <= 0 ? 'disabled' : '') + '>← Anterior</button><button class="btn sec" data-act="shopItemPage:next" ' + (page >= pages - 1 ? 'disabled' : '') + '>Siguiente →</button></div>' +
        '<p class="shop-footnote"><button class="lnk" data-act="go:collection">Equipar mis objetos →</button></p>';
    }
    const catalog = getShopCatalog();
    const ownedIds = new Set(save.collection.pokemon.map((entry) => entry.id.toLowerCase().replace(/[^a-z0-9]/g, '')));
    const query = toID(S.shopSearch);
    const filtered = catalog.filter((item) => {
      const owned = ownedIds.has(toID(item.id));
      if (S.shopFilter === 'owned' && !owned) return false;
      if (S.shopFilter === 'available' && owned) return false;
      if (S.shopFilter === 'legendary' && !item.legendary) return false;
      if (S.shopGeneration !== 'all' && String(item.generation) !== S.shopGeneration) return false;
      return !query || toID(item.name + ' ' + item.regionName + ' ' + item.types.join(' ')).includes(query);
    });
    const pageSize = 48;
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const page = Math.min(S.shopPage, pages - 1);
    const shown = filtered.slice(page * pageSize, (page + 1) * pageSize);
    return shopTabs + `<section class="shop-heading"><div><span class="regional-kicker">TU SIGUIENTE COMPAÑERO</span><h1>🛒 Tienda Pokémon</h1><p>Explora especies y formas de todas las generaciones. Cada una solo se puede adquirir una vez.</p></div><div class="shop-balance"><small>TU SALDO</small><b>${save.wallet.balance} PB</b></div></section>
    <div class="shop-notice">Los precios se ajustan a la fuerza base y rareza de cada especie. Los Pokémon legendarios requieren 5 victorias del torneo regional completo de su generación.</div>
    <div class="shop-toolbar"><input id="shop-filter" class="dex-filter" type="search" placeholder="Buscar Pokémon o forma…" value="${esc(S.shopSearch)}" autocomplete="off"><select id="shop-generation-filter" aria-label="Filtrar por generación"><option value="all" ${S.shopGeneration === 'all' ? 'selected' : ''}>Todas las generaciones</option>${Array.from({ length: 9 }, (_, i) => i + 1).map((gen) => `<option value="${gen}" ${S.shopGeneration === String(gen) ? 'selected' : ''}>Generación ${gen}</option>`).join('')}</select></div>
    <div class="shop-filters"><button class="btn sec ${S.shopFilter === 'all' ? 'on' : ''}" data-act="shopFilter:all">Todos</button><button class="btn sec ${S.shopFilter === 'available' ? 'on' : ''}" data-act="shopFilter:available">No adquiridos</button><button class="btn sec ${S.shopFilter === 'owned' ? 'on' : ''}" data-act="shopFilter:owned">Adquiridos</button><button class="btn sec ${S.shopFilter === 'legendary' ? 'on' : ''}" data-act="shopFilter:legendary">Legendarios</button></div>
    <p class="shop-count">Mostrando ${filtered.length ? page * pageSize + 1 : 0}–${Math.min((page + 1) * pageSize, filtered.length)} de ${filtered.length} Pokémon y formas · Página ${page + 1}/${pages}</p>
    <p class="profile-error shop-message" role="status">${esc(S.shopMessage)}</p>
    <div class="shop-grid">${shown.map((item) => {
      const state = getShopItemState(item, save);
      const label = nm('species', item.name) || item.name;
      const button = state.owned ? 'Adquirido' : state.locked ? `Bloqueado · ${state.wins}/5` : !state.affordable ? `Faltan ${state.missingPB} PB` : `Comprar · ${item.price} PB`;
      const disabled = !state.canPurchase ? 'disabled' : '';
      return `<article class="shop-card ${state.owned ? 'is-owned' : ''} ${state.locked ? 'is-locked' : ''}" data-shop-card data-search="${esc(toID(item.name + ' ' + label + ' ' + item.regionName + ' ' + item.types.join(' ')))}">
        <div class="shop-card-top"><span>GEN ${item.generation}</span>${item.legendary ? '<b class="shop-legendary">★ LEGENDARIO</b>' : ''}</div>
        <div class="shop-mon">${pk(item.name, item.types, 'minis')}</div>
        <h3>${esc(label)}</h3><small class="shop-species-name">${esc(item.name)}</small>
        <div class="shop-types">${tags(item.types)}</div>
        <div class="shop-region">${esc(item.regionName)}</div>
        <div class="shop-card-bottom"><b>${item.price} PB</b><button class="btn ${state.owned ? 'sec' : ''}" data-act="shopBuy:${encodeURIComponent(item.id)}" ${disabled}>${button}</button></div>
      </article>`;
    }).join('') || '<p class="mut shop-empty">No se han encontrado Pokémon con esos filtros.</p>'}</div>
    <div class="shop-pagination"><button class="btn sec" data-act="shopPage:prev" ${page <= 0 ? 'disabled' : ''}>← Anterior</button><button class="btn sec" data-act="shopPage:next" ${page >= pages - 1 ? 'disabled' : ''}>Siguiente →</button></div>
    <p class="shop-footnote"><button class="lnk" data-act="go:collection">Ver mi colección →</button></p>`;
  },
  collection: () => {
    const save = loadSave();
    const catalog = new Map(getShopCatalog().map((item) => [toID(item.id), item]));
    const query = toID(S.collectionSearch);
    const editingPokemon = save.collection.pokemon.find((entry) => toID(entry.id) === toID(S.editingPokemonId));
    const owned = save.collection.pokemon.map((entry) => {
      const item = catalog.get(toID(entry.id));
      return item ? { ...item, acquiredAt: entry.acquiredAt, source: entry.source } : { id: entry.id, name: entry.id, types: [], generation: 0, regionName: 'Colección', acquiredAt: entry.acquiredAt, source: entry.source };
    }).filter((item) => !query || toID(item.name + ' ' + item.regionName + ' ' + item.types.join(' ')).includes(query));
    return `${pokemonEditorPanel(editingPokemon)}<section class="shop-heading"><div><span class="regional-kicker">TUS COMPAÑEROS</span><h1>📦 Mi colección</h1><p>Todos los Pokémon que has conseguido quedan guardados en tu partida.</p></div><div class="shop-balance"><small>POKÉMON</small><b>${save.collection.pokemon.length}</b></div></section>
    <div class="collection-toolbar"><input id="collection-filter" class="dex-filter" type="search" placeholder="Buscar en tu colección…" value="${esc(S.collectionSearch)}" autocomplete="off"><button class="btn sec" data-act="go:shop">Ir a la tienda</button></div>
    ${owned.length ? `<div class="shop-grid collection-grid">${owned.map((item) => `<article class="shop-card is-owned"><div class="shop-card-top"><span>${item.generation ? `GEN ${item.generation}` : 'POKÉMON'}</span><b class="collection-owned">✓ ADQUIRIDO</b></div><div class="shop-mon">${pk(item.name, item.types, 'minis')}</div><h3>${esc(nm('species', item.name) || item.name)}</h3><small class="shop-species-name">${esc(item.name)}</small><div class="shop-types">${tags(item.types)}</div><div class="shop-region">${esc(item.regionName)}</div><button class="btn sec pokemon-configure" data-act="pokemonEditorOpen:${encodeURIComponent(item.id)}">⚙️ Configurar</button></article>`).join('')}</div>` : `<div class="collection-empty card"><span>📦</span><h2>Tu colección está vacía</h2><p>Cuando compres Pokémon en la tienda, aparecerán aquí y permanecerán guardados en tu partida.</p><button class="btn" data-act="go:shop">Explorar la tienda</button></div>`}
    <p class="shop-count">Mostrando ${owned.length} Pokémon de ${save.collection.pokemon.length} en tu colección.</p>` + heldEquipmentPanel(save);
  },
  dex: () => {
    const list = allPokemonDex();
    return `<section class="dex-heading"><div><h1>Pokédex de sprites</h1><p>Comprueba de un vistazo los sprites frontales, traseros y mini de cada Pokémon y sus formas.</p></div><b>${list.length} entradas</b></section>
    <input id="dex-filter" class="dex-filter" type="search" placeholder="Buscar Pokémon o forma…" value="${esc(S.dexSearch)}" autocomplete="off">
    <div class="dex-legend"><span>Frontal</span><span>Espalda</span><span>Mini</span></div>
    <div class="dex-list">${list.map((p) => {
      const label = nm('species', p.name) || p.name;
      const fallback = emb(p.types, p.name.slice(0, 2), false);
      const search = toID(p.name + ' ' + label);
      return `<article class="dex-row" data-search="${esc(search)}"><div class="dex-title"><small>#${String(p.num).padStart(4, '0')}</small><b>${esc(label)}</b><small>${esc(p.name !== label ? p.name : p.types.join(' / '))}</small></div><div class="dex-sprite-cell"><small>Frontal</small>${im('pokemon', p.sprite, fallback, 'dex-av')}</div><div class="dex-sprite-cell"><small>Espalda</small>${im('pokemon-back', p.sprite, fallback, 'dex-av')}</div><div class="dex-sprite-cell"><small>Mini</small>${im('minis', p.sprite, fallback, 'dex-av')}</div></article>`;
    }).join('')}</div>`;
  },
  setup: () => {
    const x = S.trainer;
    const dailyIntro = S.dailyMode ? '<div class="shop-notice daily-rules"><b>Desafío global de hoy</b><br>Equipo temporal idéntico para todos · Dificultad difícil · 50 PB por la primera victoria.</div>' : '';
    const tournamentIntro = '';
    const difficultyProgress = getDifficultyProgress();
    const regionalRoster = S.tournamentMode ? (() => {
      const regionId = S.tournamentRegion || 'kanto';
      const generation = REGIONAL_GENERATIONS[regionId];
      const progress = getRegionalTournamentProgress(regionId);
      const catalog = getShopCatalog().filter((item) => item.regionGeneration === generation);
      const owned = new Set(loadSave().collection.pokemon.map((entry) => toID(entry.id)));
      const selected = S.selectedRegionalTeam || progress.selectedTeam || progress.giftedTeam || [];
      const editing = S.regionalRosterEditing;
      const draft = S.regionalRosterDraft || selected;
      const regionName = REGIONAL_TOURNAMENTS.find((entry) => entry.id === regionId)?.name || 'esta región';
      if (editing) return `<section class="regional-roster-picker card">
        <div class="regional-roster-title"><div><span class="regional-kicker">CAMBIAR EQUIPO</span><h2>Elige tus seis Pokémon</h2><p>Toca los sprites para añadir o quitar Pokémon. Solo puedes seleccionar los que ya tienes en tu colección de ${regionName}. Los demás aparecen bloqueados.</p></div><b>${draft.length}/6</b></div>
        <div class="regional-roster-grid">${catalog.map((item) => {
          const isOwned = owned.has(toID(item.id));
          const active = draft.includes(item.name);
          const disabled = !isOwned || (!active && draft.length >= 6);
          return `<button type="button" class="regional-roster-pokemon ${active ? 'selected' : ''} ${!isOwned ? 'locked' : ''}" data-act="regionalRosterToggle:${encodeURIComponent(item.id)}" aria-pressed="${active}" ${disabled ? 'disabled' : ''} title="${esc(nm('species', item.name) || item.name)}">
            ${pk(item.name, item.types, 'minis')}
            <b>${esc(nm('species', item.name) || item.name)}</b>
            <small>${active ? '✓ En tu equipo' : isOwned ? 'Añadir' : '🔒 No adquirido'}</small>
          </button>`;
        }).join('')}</div>
        <p class="regional-roster-hint">${draft.length === 6 ? '¡Equipo completo! Puedes guardar tu selección.' : 'Te faltan ' + (6 - draft.length) + ' Pokémon para completar el equipo.'}</p>
        <div class="regional-roster-actions"><button type="button" class="btn sec" data-act="regionalRosterCancel">Volver</button><button type="button" class="btn" data-act="regionalRosterSave" ${draft.length !== 6 ? 'disabled' : ''}>Guardar equipo (6/6)</button></div>
        ${S.regionalTeamMessage ? '<p class="regional-roster-message">' + esc(S.regionalTeamMessage) + '</p>' : ''}
      </section>`;
      const team = selected.map((name) => {
        const item = catalog.find((entry) => entry.name === name);
        return item ? `<div class="regional-gift-pokemon">${pk(item.name, item.types, 'minis')}<b>${esc(nm('species', item.name) || item.name)}</b></div>` : '';
      }).join('');
      return `<section class="regional-gift-team card">
        <div class="regional-gift-heading"><div><span class="regional-kicker">${S.regionalGiftNotice ? 'REGALO DE BIENVENIDA' : 'TU EQUIPO ACTUAL'}</span><h2>${S.regionalGiftNotice ? 'Tus seis Pokémon de bienvenida' : 'Tu equipo para el torneo'}</h2><p>${S.regionalGiftNotice ? '¡Es tu primera vez en el desafío de ' + regionName + '! Te regalamos estos seis Pokémon para que puedas empezar sin tener que comprar un equipo. Ya son tuyos y forman parte de tu colección.' : 'Este es el equipo que has elegido para disputar el torneo. Puedes cambiarlo antes de confirmar el inicio.'}</p></div><b>6/6</b></div>
        <div class="regional-gift-roster">${team}</div>
        <div class="regional-roster-actions"><button type="button" class="btn sec" data-act="regionalRosterOpen">Cambiar equipo</button><button type="button" class="btn" data-act="regionalTeamConfirm">${S.showTournamentDifficulty ? 'Confirmar dificultad y equipo →' : 'Confirmar equipo →'}</button></div>
        ${S.regionalTeamMessage ? '<p class="regional-roster-message">' + esc(S.regionalTeamMessage) + '</p>' : ''}
      </section>`;
    })() : '';
    const difficulty = S.tournamentMode && S.showTournamentDifficulty ? (() => { const selected = LEVELS.find((level) => level.id === S.selectedTournamentDifficulty); return `<section class="card regional-setup-difficulty"><span class="regional-kicker">ANTES DE EMPEZAR</span><h2>1. Selecciona la dificultad</h2><p>La dificultad elegida se mantendrá durante toda la liga.</p><div class="tournament-difficulty-options">${LEVELS.map((level) => { const ball = ['POKEBALL.png','GREATBALL.png','ULTRABALL.png','MASTERBALL.png'][level.id - 1]; const locked = level.id === 4 && !difficultyProgress.infernalUnlocked; return `<button type="button" class="difficulty-choice ${level.id === 4 ? 'inf' : ''} ${locked ? 'locked' : ''} ${S.selectedTournamentDifficulty === level.id ? 'selected' : ''}" data-act="tournamentDifficultyPick:${level.id}" aria-pressed="${S.selectedTournamentDifficulty === level.id}" ${locked ? 'disabled title="Gana en Fácil, Normal y Difícil para desbloquear Infernal"' : ''}><img src="${BASE}sprites/items/${ball}" alt=""><b>${t('lvl.' + level.id)}</b>${locked ? '<span class="difficulty-lock">🔒</span>' : ''}</button>`; }).join('')}</div>${selected ? `<div class="tournament-difficulty-description"><b>${t('lvl.' + selected.id)}</b><p>${t('lvl.d' + selected.id)}</p></div>` : '<div class="tournament-difficulty-description is-empty">Selecciona una dificultad para ver sus características.</div>'}<small class="difficulty-note">${difficultyProgress.infernalUnlocked ? '¡Dificultad Infernal desbloqueada!' : 'Infernal se desbloquea al ganar una vez en Fácil, Normal y Difícil.'}</small></section>`; })() : S.tournamentMode ? '<div class="card difficulty-card"><b>Desafío regional · Nivel 50</b><p>La dificultad está fijada para que todos los combates del torneo mantengan las mismas condiciones.</p></div>' : S.dailyMode ? '<div class="card difficulty-card"><b>Dificultad: Difícil</b><p>La dificultad y los equipos son iguales para todos.</p></div>' : `<div class="card difficulty-card"><h3>${t('set.diff')}</h3><div class="difficulty-description"><b>${t('lvl.' + S.level)}</b><span>${t('lvl.d' + S.level)}</span></div><div class="lvls">${LEVELS.map((l) => { const ball = ['POKEBALL.png', 'GREATBALL.png', 'ULTRABALL.png', 'MASTERBALL.png'][l.id - 1]; const locked = l.id === 4 && !difficultyProgress.infernalUnlocked; return `<button class="difficulty-choice ${l.id === 4 ? 'inf' : ''} ${l.id === S.level ? 'on' : ''} ${locked ? 'locked' : ''}" data-act="lvl:${l.id}" aria-label="${t('lvl.' + l.id)}" aria-pressed="${l.id === S.level}" ${locked ? 'disabled title="Gana en Fácil, Normal y Difícil para desbloquear Infernal"' : ''}><img src="${BASE}sprites/items/${ball}" alt=""><small>${t('lvl.' + l.id)}</small>${l.id < 4 ? `<span class="difficulty-check">${difficultyProgress.wins[['easy','normal','hard'][l.id - 1]] ? '✓' : ''}</span>` : locked ? '<span class="difficulty-lock">🔒</span>' : '<span class="difficulty-check">✓</span>'}</button>`; }).join('')}</div><small class="difficulty-note">${difficultyProgress.infernalUnlocked ? '¡Dificultad Infernal desbloqueada!' : `Victorias para desbloquear Infernal: ${Object.values(difficultyProgress.wins).filter(Boolean).length}/3 (una en cada dificultad).`} Todos los Pokémon combatirán al nivel 50.</small></div>`;
    return `<h1>${S.tournamentMode ? '🏆 Desafío regional de ' + (REGIONAL_TOURNAMENTS.find((region) => region.id === S.tournamentRegion)?.name || 'Kanto') : S.dailyMode ? '🏆 Desafío Diario' : t('set.title')}</h1>${tournamentIntro}${dailyIntro}${difficulty}${S.tournamentMode && S.showTournamentDifficulty ? '<h2 class=\"regional-setup-team-heading\">2. Tu equipo</h2>' : ''}${regionalRoster}
    ${S.tournamentMode ? '' : `<div class="teams" style="margin-top:1rem"><div class="card"><div class="row"><h3 style="flex:1">${S.dailyMode ? 'Tu equipo diario (temporal)' : t('set.mine')}</h3>${S.dailyMode ? '' : `<button class="btn sec" data-act="reroll">${t('set.reroll')}</button>`}</div>${S.dailyMode ? teamList(S.team) : editableTeamList(S.team)}</div><div class="card"><h3>${t('set.foe')}: ${esc(x.nombre)}</h3>${teamList(S.foeTeam || trainerTeam(x, S.level))}</div></div>`}
    <p style="text-align:center">${S.tournamentMode || S.dailyMode ? '' : `<button class="btn" data-act="start">${t('set.go')}</button>`} ${S.dailyMode ? '<button class="btn sec" data-act="go:home">Volver</button>' : ''}</p>`;
  },
  battle: () => {
    const s = S.battle.state(), P = S.play, ac = (a) => a.find((p) => p.active) || a[0];
    const activeScreens = P?.D.sideConditions || s.sideConditions || { me: [], foe: [] };
    const activeMe = s.me.find((p) => p.active), activeFoe = s.foe.find((p) => p.active), me = P ? (!P.D.me.fainted || S.fainting === 'me' ? P.D.me : null) : (activeMe && !activeMe.fainted && activeMe.hp > 0 ? activeMe : null), foe = P ? (!P.D.foe.fainted || S.fainting === 'foe' ? P.D.foe : null) : (activeFoe && !activeFoe.fainted && activeFoe.hp > 0 ? activeFoe : null), fb = P ? Object.values(P.D.fb) : s.foe.map((p) => p.fainted);
    if (!P) {
      if (S.ashBond.me && me.name === S.ashBond.me) me.ash = true;
      if (S.ashBond.foe && foe.name === S.ashBond.foe) foe.ash = true;
    }
    const kos = fb.filter(Boolean).length, rec = Math.max(0, ...loadResults().map((r) => r.kos || 0));
    const st = (p) => ({ psn: 'poisoned', tox: 'poisoned', par: 'paralyzed', frz: 'frozen', brn: 'burned', slp: 'sleep' }[p.status] || '');
    const hp = (p, side, key = 'active') => { const value = S.practice && side === 'foe' ? 100 : pct(p); return `<div class="bar" data-hp-key="${side}:${esc(key)}" data-hp-value="${value}"><b class="${value < 20 ? 'low' : value < 50 ? 'mid' : ''}" style="width:${value}%"></b></div>`; };
    const statusNames = { psn: 'ENVENENADO', tox: 'ENV. GRAVE', par: 'PARALIZADO', frz: 'CONGELADO', brn: 'QUEMADO', slp: 'DORMIDO' };
    const volatileNames = { substitute: 'SUSTITUTO', encore: 'OTRA VEZ · 3T', perish: 'CANTO MORTAL', taunt: 'MOFA', confusion: 'CONFUSIÓN', leechseed: 'DRENADORAS', yawn: 'BOSTEZO', disable: 'ANULADO', torment: 'TORMENTO', nightmare: 'PESADILLA', attract: 'ENAMORADO', trapped: 'ATRAPADO' };
    const sb = (p) => (p.status ? `<span class="sb state-${st(p)}">${statusNames[p.status] || p.status.toUpperCase()}</span>` : '') + Object.entries(p.volatiles || {}).map(([k, v]) => `<span class="sb volatile">${k === 'encore' ? `OTRA VEZ · ${v.turns || 0}T` : volatileNames[k] || esc(v.label || k.toUpperCase())}${k === 'perish' && v.count ? ` · ${v.count}` : ''}</span>`).join('') + Object.entries(p.boosts || {}).filter(([, n]) => n).map(([k, n]) => `<span class="sb ${n > 0 ? 'up' : 'dn'}">${STN[k] || k} ${n > 0 ? '+' : '−'}${Math.abs(n)}</span>`).join('');
    const hazardNames = { stealthrock: 'Trampa Rocas', spikes: 'Púas', toxicspikes: 'Púas Tóxicas', stickyweb: 'Red Viscosa' };
    const weatherId = toID(P ? P.D.weather : s.weather);
    const terrainId = toID(P ? P.D.terrain : s.terrain).replace(/terrain$/, '');
    const weatherNames = { raindance: 'Lluvia', sunnyday: 'Sol', desolateland: 'Sol abrasador', primordialsea: 'Lluvia torrencial', sandstorm: 'Tormenta de arena', hail: 'Granizo', snow: 'Nieve', snowscape: 'Nieve', deltastream: 'Vientos fuertes' };
    const terrainNames = { electric: 'Campo eléctrico', grassy: 'Campo de hierba', psychic: 'Campo psíquico', misty: 'Campo de niebla' };
    const weatherIcons = { raindance: '🌧️', sunnyday: '☀️', desolateland: '☀️', primordialsea: '🌊', sandstorm: '🌪️', hail: '🧊', snow: '❄️', snowscape: '❄️', deltastream: '🌬️' };
    const terrainIcons = { electric: '⚡', grassy: '🌿', psychic: '🧠', misty: '🌫️' };
    const atmosphere = weatherId || terrainId ? `<div class="field-atmosphere" aria-label="${[weatherNames[weatherId], terrainNames[terrainId]].filter(Boolean).join(' y ')}">${weatherId ? `<span title="${weatherNames[weatherId] || 'Clima'}">${weatherIcons[weatherId] || '☁️'}</span>` : ''}${terrainId ? `<span title="${terrainNames[terrainId] || 'Terreno'}">${terrainIcons[terrainId] || '✨'}</span>` : ''}</div>` : '';
    const hazardChips = (side) => { const hs = s.hazards?.[side] || []; return hs.length ? `<div class="hazard-side"><b>Trampas en su campo</b>${hs.map((h) => `<span class="hazard-chip">${hazardNames[h.id] || h.id}${h.id === 'spikes' || h.id === 'toxicspikes' ? ` ×${h.layers}` : ''}</span>`).join('')}</div>` : ''; };
    const screenNames = { reflect: 'Reflejo', lightscreen: 'Pantalla de Luz', auroraveil: 'Velo Aurora', safeguard: 'Pantalla de protección', mist: 'Neblina', tailwind: 'Viento Afín', wideguard: 'Vastaguardia', quickguard: 'Anticipo', craftyshield: 'Truco Defensa', matblock: 'Velo Defensa' };
    const screenBarrier = (side, present) => {
      if (!present) return '';
      const entries = (activeScreens[side] || []).filter((entry) => screenNames[entry.id]);
      if (!entries.length) return '';
      return '<div class="screen-barrier ' + side + '" aria-label="' + entries.map((entry) => screenNames[entry.id]).join(', ') + '">' +
        entries.map((entry, index) => '<i class="screen-plane ' + entry.id + '" style="--screen-index:' + index + '" title="' + screenNames[entry.id] + '"></i>').join('') + '</div>';
    };
    const fieldHazards = (side) => {
      const hs = s.hazards?.[side] || [];
      if (!hs.length) return '';
      return '<div class="field-hazards ' + side + '" aria-hidden="true">' + hs.map((h) => {
        const layers = h.id === 'spikes' || h.id === 'toxicspikes' ? Math.max(1, Math.min(3, h.layers || 1)) : 1;
        return '<div class="field-hazard ' + h.id + '" data-layers="' + layers + '">' +
          Array.from({ length: layers }, (_, n) => '<i style="--n:' + n + '"></i>').join('') + '</div>';
      }).join('') + '</div>';
    };
    const balls = `<div class="balls">${fb.map((f) => `<span class="ball${f ? ' ko' : ''}"></span>`).join('')}</div>`;
    const card = (p, n) => {
      const selectable = s.switches.includes(n) && !p.fainted && p.hp > 0;
      const inner = `${pk(p.species, p.types, 'minis', 'md', p.gender)}<div><b>${esc(nm('species', p.species))} ${genderBadge(p.gender)}</b><small>${p.fainted || p.hp <= 0 ? 'Debilitado' : `PS ${p.hp}/${p.max}`}</small><small>${esc(nm('abilities', p.ability) || p.ability || '—')} · ${p.item ? esc(nm('items', p.item) || p.item) : 'Sin objeto'}</small></div>`;
      return `<button class="pc ${selectable ? '' : 'ko'}" data-act="inspect:me-${n - 1}" aria-label="Consultar ${esc(nm('species', p.species))} antes de cambiar">${inner}</button>`;
    };
    const slot = (p, n) => {
      const inner = pk(p.species, p.types, 'minis') + hp(p, 'me', 'team-' + n);
      const classes = 'sl' + (p.active ? ' on' : '') + (p.fainted || p.hp <= 0 ? ' ko' : '');
      return '<div class="sl-wrap" data-slot="' + n + '" data-active="' + (p.active ? 'true' : 'false') + '"><button class="' + classes + '" data-act="inspect:me-' + (n - 1) + '" aria-label="Ver estadísticas de ' + esc(nm('species', p.species)) + '">' + inner + '</button></div>';
    };
    const pe = S.peek && s.me[S.peek - 1];
    const inspectingMe = S.inspect === 'me' || S.inspect?.startsWith('me-');
    const inspectedSlot = S.inspect?.startsWith('me-') ? Number(S.inspect.slice(3)) : -1;
    const inspected = S.inspect === 'me' ? me : S.inspect === 'foe' ? foe : inspectedSlot >= 0 ? s.me[inspectedSlot] : null;
    const inspectedCanSwitch = inspectingMe && inspectedSlot >= 0 && !P && s.switches.includes(inspectedSlot + 1) && !inspected?.fainted && inspected?.hp > 0;
    const statNames = [['hp','PS'],['atk','Ataque'],['def','Defensa'],['spa','At. Esp.'],['spd','Def. Esp.'],['spe','Velocidad']];
    const ashStats = [['hp','PS',72],['atk','Ataque',145],['def','Defensa',67],['spa','At. Esp.',153],['spd','Def. Esp.',71],['spe','Velocidad',132]];
    const effectiveStat = (value, stage = 0) => {
      const n = Math.max(-6, Math.min(6, Number(stage) || 0));
      return Math.floor((Number(value) || 0) * (n >= 0 ? (2 + n) / 2 : 2 / (2 - n)));
    };
    const statRows = (p) => (p.ash ? ashStats : statNames.map(([k,n]) => [k,n,p.stats?.[k]])).map(([k,n,base]) => {
      const itemBase = p.itemStats?.[k] ?? base;
      const itemChanged = k !== 'hp' && Number.isFinite(Number(itemBase)) && Number.isFinite(Number(base)) && Number(itemBase) !== Number(base);
      const stage = k === 'hp' ? 0 : Number(p.boosts?.[k] || 0);
      const value = effectiveStat(itemBase, stage);
      const color = stage > 0 ? '#22a447' : stage < 0 ? '#e04444' : itemChanged ? '#16834a' : 'inherit';
      return `<span>${n}<b style="color:${color}" title="${itemChanged ? 'Estadística modificada por el objeto equipado' : ''}">${value ?? '—'}${itemChanged ? ' <small>OBJ</small>' : ''}${stage ? ` <small>${stage > 0 ? '▲' : '▼'}${Math.abs(stage)}</small>` : ''}</b></span>`;
    }).join('');
    const spreadRows = (values) => statNames.map(([key,label]) => `<span>${label}<b>${Number(values?.[key] ?? 0)}</b></span>`).join('');
    const inspectPanel = inspected ? `<div class="inspect-backdrop" data-act="closeinspect"><section class="card inspect-panel" data-act="noop"><button class="lnk inspect-close" data-act="closeinspect">✕</button><div class="row">${pk(inspected.ash ? 'Greninja-Ash' : inspected.species, inspected.types, 'pokemon', 'md', inspected.gender)}<div><h3>${esc(inspected.ash ? 'Greninja Ash' : nm('species', inspected.species))} ${genderBadge(inspected.gender)}</h3>${genderName(inspected.gender) ? `<small>${genderName(inspected.gender)}</small>` : ''}${tags(inspected.types)}<small>Nv. ${inspected.level} · ${inspected.hp}/${inspected.max} PS</small></div></div><p><b>Habilidad:</b> ${esc(nm('abilities', inspected.ability) || inspected.ability || '—')}${inspectingMe ? `<br><b>Objeto:</b> ${inspected.item ? `${ico(inspected.item)}${esc(nm('items', inspected.item) || inspected.item)}` : 'Ninguno'}${inspected.removedItem ? `<br><b>Objeto perdido:</b> ${esc(nm('items', inspected.removedItem) || inspected.removedItem)}` : ''}` : ''}</p><div class="inspect-layout"><div class="inspect-main"><section class="inspect-section"><h4>Estadísticas de combate</h4><div class="inspect-stats">${statRows(inspected)}</div></section><section class="inspect-section"><h4>IVs</h4><div class="inspect-stats">${spreadRows(inspected.ivs)}</div><h4>EVs</h4><div class="inspect-stats">${spreadRows(inspected.evs)}</div><p class="inspect-nature"><b>Naturaleza:</b> ${esc(inspected.nature || '—')}</p></section></div><section class="inspect-section inspect-moves"><h4>${inspectingMe ? 'Movimientos' : 'Movimientos que ha utilizado'}</h4><div class="mvl">${inspectingMe ? (inspected.moves || []).map((m) => `<span style="background:${TC[m.type]}">${esc(nm('moves',m.name))}${m.pp !== undefined ? ` · ${m.pp}/${m.maxpp} PP` : ''}</span>`).join('') : (S.foeMovesUsed[toID(inspected.species)] || []).length ? S.foeMovesUsed[toID(inspected.species)].map((m) => `<span style="background:${TC[m.type] || '#555'}">${esc(nm('moves',m.name))}</span>`).join('') : '<small>Aún no ha mostrado ningún movimiento.</small>'}</div></section></div> ${inspectedCanSwitch ? `<div class="inspect-actions"><button class="btn" data-act="sw:${inspectedSlot + 1}">Cambiar Pokémon</button></div>` : ''}</section></div>` : '';
    const panel = pe ? `<div class="card peek"><div class="row">${pk(pe.species, pe.types, 'pokemon', 'md')}<div><h3>${esc(nm('species', pe.species))}</h3>${tags(pe.types)}<br><small>${pe.hp}/${pe.max} PS · ${esc(nm('abilities', pe.ability))} · ${pe.item ? esc(pe.item) : 'Sin objeto'}</small></div></div><div class="mvl">${pe.moves.map((m) => `<span style="background:${TC[m.type]}">${esc(nm('moves', m.name))}</span>`).join('')}</div><div class="row">${s.switches.includes(S.peek) ? `<button class="btn" data-act="sw:${S.peek}">${t('b.out')} ${esc(nm('species', pe.species))}</button>` : ''}<button class="btn sec" data-act="unpeek">${t('b.back')}</button></div></div>` : '';
    const msg = P ? 'Resolviendo el turno…' : s.ended ? t('b.over') : s.forced ? t('b.pick') : `¿Qué debería hacer ${nm('species', me.species)}?`;
    let ctl;
    if (P) ctl = `<div class="card turn-pending"><b>Resolviendo el turno…</b></div>`;
    else if (s.ended) ctl = `<div class="card"><button class="btn" data-act="result" ${P ? 'disabled' : ''}>${t('b.result')}</button></div>`;
    else if (s.forced) ctl = `<div class="pgrid forced-pick">${s.me.map((p, i) => ({ p, n: i + 1 })).map(({ p, n }) => card(p, n)).join('')}</div>`;
    else ctl = `<div class="acts">${s.moves.map((m) => `<button class="mv" style="background:${TC[m.type]}" data-act="mv:${m.slot}" ${m.disabled || P ? 'disabled' : ''}><b>${esc(nm('moves', m.name))}</b><br><i>${TES[m.type] || m.type}</i><small>PP ${m.pp}/${m.max}${m.power ? ` · potencia ${m.power}` : ''}${m.acc ? ` · acierta ${m.acc} %` : ''}</small><small>${esc(m.fx || '')}</small></button>`).join('')}</div><div class="strip">${s.me.map((p, i) => slot(p, i + 1)).join('')}</div>`;
    if (S.practice) ctl += `<div class="practice-controls"><button class="btn sec" data-act="choosePractice">Elegir otro movimiento</button></div>`;
    return `<div class="top"><button class="lnk" data-act="exitBattlePrompt">${t('b.exit')}</button><div class="row trainer-top">${av(S.trainer, false)}<b>${esc(S.trainer.nombre)}</b></div>${S.tournamentMode ? `<span class="battle-difficulty">${t('lvl.' + (getRegionalTournamentProgress(S.tournamentRegion || 'kanto').difficulty || S.tournamentLevel || S.level))}</span><button class="lnk tournament-abandon-link" data-act="abandonTournamentPrompt">Abandonar</button>` : ''}<span class="cnt">${S.practice ? '∞' : `${kos}/6`}</span><span><b>${S.practice ? 'PS infinitos' : 'tumbados'}</b><br><small>${S.practice ? 'Modo de pruebas' : `${t('b.record')}: ${rec}`}</small></span><button class="lnk${S.cfg.speed === 2 ? ' on' : ''}" data-act="speed:${S.cfg.speed === 2 ? 1 : 2}">x2</button><button class="lnk" data-act="cfg" aria-label="Sonido" title="Sonido">◖))</button></div>${S.showCfg ? cfgPanel() : ''}
    <div class="field" style="background-image:linear-gradient(#251c3340,#8f84a340 45%,#e6e1ee40),url('${BASE}backgrounds/${S.background}');background-size:cover;background-position:center">${atmosphere}<div class="plat f"></div><div class="plat m"></div>${fieldHazards('foe')}${fieldHazards('me')}${foe ? `<div class="spr f inspect-mon ${S.fainting === 'foe' ? 'fainting' : ''} ${st(foe) ? `state-${st(foe)}` : ''}" data-act="inspect:foe" title="Ver movimientos revelados del rival">${foe.volatiles?.substitute ? substituteSprite('foe') : pk(foe.ash ? 'Greninja-Ash' : foe.species, foe.types, 'pokemon', 'xl', foe.gender)}</div>` : ''}${me ? `<div class="spr m inspect-mon ${S.fainting === 'me' ? 'fainting' : ''} ${st(me) ? `state-${st(me)}` : ''}" data-act="inspect:me" title="Ver estadísticas de tu Pokémon">${me.volatiles?.substitute ? substituteSprite('me') : pk(me.ash ? 'Greninja-Ash' : me.species, me.types, 'pokemon-back', 'xl', me.gender)}</div>` : ''}${screenBarrier('foe', !!foe)}${screenBarrier('me', !!me)}${S.anim ? `<div class="battle-fx type-${S.anim.type.toLowerCase()} mode-${S.anim.mode} move-${S.anim.move || ''} ability-${S.anim.ability || ''} side-${S.anim.side}" data-animation-id="${S.anim.animationId}" style="--fx-color:${S.anim.color}" key="${S.anim.key}"><span class="fx-projectile"></span><span class="fx-impact"></span><span class="fx-spark"></span></div>` : ''}
    ${foe ? `<div class="box f">${balls}<b>${esc(nm('species', foe.species))} ${genderBadge(foe.gender)}</b>${S.practice ? '<small class="practice-infinite">PS ∞ · No puede debilitarse</small>' : hp(foe, 'foe', 'active-' + (s.foe.indexOf(foe) + 1))}<div>${tags(foe.types)}</div>${sb(foe)}${hazardChips('foe')}</div>` : ''}
    ${me ? `<div class="box m"><b>${esc(nm('species', me.species))} ${genderBadge(me.gender)}</b>${hp(me, 'me', 'active-' + (s.me.indexOf(activeMe || me) + 1))}<div class="hpn">${me.hp}/${me.max}</div>${sb(me)}${hazardChips('me')}</div>` : ''}</div>
    <div class="msgb" id="log">${S.log.slice(-80).map((l) => `<p class="${l.cls}">${esc(l.txt)}</p>`).join('')}${P ? '<button class="play-skip lnk" data-act="skip">Saltar turno</button>' : `<p class="q">${esc(msg)}</p>`}</div>${panel + ctl}${inspectPanel}`;
  },
  settings: () => `<section class="settings-screen"><div class="profile-heading"><span class="regional-kicker">TU PARTIDA</span><h1>⚙️ Ajustes</h1><p>Personaliza la experiencia y gestiona tus datos.</p></div><div class="card settings-links"><button class="btn sec" data-act="go:profile">👤 Mi perfil y guardado</button><button class="btn sec" data-act="go:dex">📖 Pokédex de sprites</button><button class="btn sec" data-act="practice">🥊 Saco de boxeo</button></div><h2>Preferencias</h2>${cfgPanel()}</section>`,
  sprites: () => { setTimeout(runAudit, 0); return `<h1>Comprobación de sprites</h1><div class="card" id="audit">Comprobando…</div><p><small>Carpeta: ${BASE}</small></p>`; },
  result: () => {
    const r = S.result, victors = r.win ? (r.team || []) : [];
    const tournamentActions = S.tournamentMode ? `<section class="kanto-result-progress">${regionalTimeline(S.tournamentRegion)}
      ${r.win ? (r.tournament?.completed ? '<p class="daily-result-reward">🏆 ¡Has conquistado ' + (REGIONAL_TOURNAMENTS.find((region) => region.id === S.tournamentRegion)?.name || 'Kanto') + '! Has ganado 150 PB extra por completar la región.</p>' : '<p class="daily-result-reward">¡Siguiente rival desbloqueado! Vuelve al panel del torneo para preparar el siguiente combate.</p>') : '<p class="daily-result-reward">💔 Has sido eliminado del torneo. Tu progreso se ha reiniciado y tendrás que empezar desde el primer combate.</p>'}
      <button class="btn" data-act="go:regionalTournament">Volver al torneo</button><button class="btn sec" data-act="abandonTournamentPrompt">Abandonar torneo</button></section>` : `<button class="btn" data-act="again">${S.dailyMode ? 'Repetir desafío' : t('res.again')}</button> <button class="btn sec" data-act="go:home">${t('res.home')}</button>`;
    return `<div class="card res"><h1 class="${r.win ? 'win' : 'lose'}">${r.win ? t('res.win') : t('res.lose')}</h1>${r.win ? `<div class="victory-trainer">${av(S.trainer, true)}<div><h2>${esc(S.trainer.nombre)}</h2><b class="victory-difficulty">${S.tournamentMode ? 'Desafío regional de ' + (REGIONAL_TOURNAMENTS.find((region) => region.id === S.tournamentRegion)?.name || 'Kanto') : S.dailyMode ? 'Desafío diario · Difícil' : t('lvl.' + r.level)}</b><small>Entrenador derrotado</small></div></div><h3 class="victory-title">¡Equipo ganador!</h3><div class="victory-team">${victors.length ? victors.map((p) => `<div class="victory-mon">${pk(p.species, p.types || [], 'minis')}<b>${esc(nm('species', p.species))}</b></div>`).join('') : '<small>¡Victoria!</small>'}</div>` : `<p>${esc(S.trainer.nombre)} · ${S.tournamentMode ? 'Desafío regional de ' + (REGIONAL_TOURNAMENTS.find((region) => region.id === S.tournamentRegion)?.name || 'Kanto') : S.dailyMode ? 'Desafío diario · Difícil' : t('lvl.' + r.level)}</p>`}${S.tournamentMode ? (r.win ? `<p class="daily-result-reward">🪙 +${r.pbReward || STANDARD_BATTLE_WIN_PB} PB por la victoria${r.tournament?.reward ? ' · 🏆 +' + r.tournament.reward + ' PB por completar la región' : ''}</p>` : '') : S.dailyMode ? `<p class="daily-result-reward">${r.dailyReward ? `🎉 ¡Has conseguido los ${DAILY_CHALLENGE_WIN_PB} PB de hoy!` : r.win ? 'Ya habías conseguido la recompensa diaria. ¡Puedes volver a intentarlo!' : `Vuelve a intentarlo cuando quieras. La recompensa es de ${DAILY_CHALLENGE_WIN_PB} PB por la primera victoria.`}</p>` : (!S.practice && r.win ? `<p class="daily-result-reward">🪙 ¡Has conseguido ${r.pbReward || STANDARD_BATTLE_WIN_PB} PB por la victoria!</p>` : '')}<div class="stats"><div><b>${r.turns}</b><small>Turnos</small></div><div><b>${r.kos}/6</b><small>Rivales vencidos</small></div><div><b>${r.left}/6</b><small>Tus Pokémon en pie</small></div></div>${tournamentActions}</div>`;
  },

};

async function runAudit() {
  const box = document.getElementById('audit'); if (!box) return;
  const probe = (url) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => ok(false); i.src = url; });
  const keys = allSpriteKeys(), out = [];
  for (const [kind, list] of [['pokemon', keys], ['pokemon-back', keys], ['minis', keys], ['trainers', TRAINERS.map((x) => x.sprite || x.id)]]) {
    const miss = [];
    for (let i = 0; i < list.length; i += 100) (await Promise.all(list.slice(i, i + 100).map((k) => probe(`${BASE}${kind}/${spriteFile(kind, k)}.png`)))).forEach((o, j) => { if (!o) miss.push(list[i + j]); });
    if (document.getElementById('audit') !== box) return;
    out.push(`<h3>${kind}: ${list.length - miss.length} de ${list.length}</h3>${miss.length ? `<details><summary>Faltan ${miss.length}</summary><small>${miss.slice(0, 400).join(', ')}${miss.length > 400 ? '…' : ''}</small></details>` : ''}`);
    box.innerHTML = out.join('');
  }
}
VIEWS.adminTest = () => `<section class="regional-heading admin-test-heading"><div class="regional-heading-title"><span class="regional-kicker">HERRAMIENTAS INTERNAS</span><h1>🧪 Panel de pruebas</h1><p>Salta directamente a cualquier combate regional. Los cambios se guardan en una partida de pruebas independiente.</p></div></section><section class="card admin-test-panel"><label>Región<select id="admin-test-region">${REGIONAL_TOURNAMENTS.map((region) => `<option value="${region.id}">${region.name}</option>`).join('')}</select></label><label>Combate<select id="admin-test-stage">${(getRegionalLeague('kanto') || []).map((stage,i)=>`<option value="${i}">${i+1}. ${stage.title}</option>`).join('')}</select></label><label>Dificultad<select id="admin-test-difficulty"><option value="1">Fácil · Poké Ball</option><option value="2">Normal · Super Ball</option><option value="3" selected>Difícil · Ultra Ball</option><option value="4">Infernal · Master Ball</option></select></label><button class="btn" data-act="adminLaunch">Ir directamente al combate →</button><div class="admin-test-pb"><label>PB de prueba<input id="admin-test-pb" type="number" min="0" max="999999" value="${loadSave().wallet.balance}"></label><button class="btn sec" data-act="adminSetPB">Aplicar PB</button></div><button class="btn sec" data-act="adminReset">Reiniciar datos de prueba</button><p class="admin-test-warning">GitHub Pages es una web estática: el acceso oculto sirve como atajo, pero no es una autenticación segura frente a alguien que inspeccione el navegador.</p></section>`;
function render() {
  const previousBars = new Map([...root.querySelectorAll('.bar[data-hp-key]')].map((el) => [el.dataset.hpKey, el.dataset.hpValue]));
  // Conserva los nodos IMG que siguen representando el mismo sprite. Así una
  // acción no destruye y vuelve a crear cientos de imágenes ya cargadas.
  const reusableSprites = new Map();
  root.querySelectorAll('.av img').forEach((img) => {
    const src = img.getAttribute('src');
    if (!src) return;
    if (!reusableSprites.has(src)) reusableSprites.set(src, []);
    reusableSprites.get(src).push({ img, loaded: img.complete && img.naturalWidth > 0, failed: img.parentNode?.classList.contains('img-error') });
  });
  const account = loadSave();
  const nav = account.profile ? [['home', 'Inicio', 'home'], ['trainers', 'Combates', 'trainers'], ['shop', 'Tienda', 'shop']] : [];
  root.innerHTML = `<header class="app-header"><div class="header-main"><button class="logo" data-act="go:home" data-admin-tap="true">${logo}<span>Pokémon World Challenge<small>GEN 9</small></span></button><div class="header-account">${account.profile ? `<button class="header-player" data-act="go:profile" title="Mi perfil" aria-label="Abrir mi perfil">${esc(account.profile.username)}</button><b class="header-pb">${account.wallet.balance} PB</b>` : ''}<button class="settings-button" data-act="go:settings" aria-label="Abrir ajustes" title="Ajustes">⚙</button></div></div><nav class="main-nav">${nav.map(([r, k, route]) => `<button class="${S.route === route || (route === 'trainers' && ['trainers','setup','battle','result'].includes(S.route)) ? 'on' : ''}" data-act="go:${r}">${k}</button>`).join('')}</nav></header>${isAdminTestMode() ? '<div class="admin-test-banner"><b>🧪 MODO DE PRUEBAS</b><span>Progreso y PB aislados de tu partida.</span><button data-act="adminPanel">Panel</button><button data-act="adminExit">Salir</button></div>' : ''}<main>${VIEWS[S.route]()}</main>${S.showAbandonTournament && S.tournamentMode ? '<div class="tournament-abandon-backdrop"><section class="card tournament-abandon-modal" role="dialog" aria-modal="true" aria-labelledby="tournament-abandon-title"><span class="regional-kicker">ABANDONAR CAMPAÑA</span><h2 id="tournament-abandon-title">¿Seguro que quieres abandonar?</h2><p>Perderás el progreso de esta liga y tendrás que empezar desde el primer combate. Tus PB, Pokémon, objetos y ligas completadas anteriormente se conservarán.</p><div class="tournament-abandon-actions"><button class="btn sec" data-act="abandonTournamentCancel">Seguir jugando</button><button class="btn danger" data-act="abandonTournamentConfirm">Sí, abandonar torneo</button></div></section></div>' : ''}${S.showDeleteSave ? '<div class="tournament-abandon-backdrop"><section class="card tournament-abandon-modal save-delete-modal" role="dialog" aria-modal="true" aria-labelledby="save-delete-title"><span class="regional-kicker">BORRAR PARTIDA</span><h2 id="save-delete-title">¿Seguro que quieres borrar tu partida?</h2><p>Se eliminarán tu perfil, Pokémon, PB, objetos, skins, progreso de torneos y resultados guardados en este dispositivo. Esta acción no se puede deshacer. Si quieres conservar tu progreso, exporta antes una copia JSON.</p><div class="tournament-abandon-actions"><button class="btn sec" data-act="deleteSaveCancel">Cancelar</button><button class="btn danger" data-act="deleteSaveConfirm">Sí, borrar partida</button></div></section></div>' : ''}${S.showExitBattle && S.route === 'battle' ? '<div class="tournament-abandon-backdrop"><section class="card tournament-abandon-modal battle-exit-modal" role="dialog" aria-modal="true" aria-labelledby="battle-exit-title"><span class="regional-kicker">SALIR DEL COMBATE</span><h2 id="battle-exit-title">¿Seguro que quieres salir?</h2><p>Si abandonas ahora, el combate contará como una derrota. No recibirás PB y, si estás en un Torneo Regional, quedarás eliminado y tendrás que empezar desde el primer combate.</p><div class="tournament-abandon-actions"><button class="btn sec" data-act="exitBattleCancel">Seguir combatiendo</button><button class="btn danger" data-act="exitBattleConfirm">Salir y contar como derrota</button></div></section></div>' : ''}<footer><small>Proyecto de fans, sin relación con Nintendo, Game Freak ni The Pokémon Company. · <button class="lnk" data-act="go:sprites">Comprobar sprites</button></small></footer>`;
  root.querySelectorAll('.av img').forEach((fresh) => {
    const src = fresh.getAttribute('src');
    const queue = reusableSprites.get(src);
    const cached = queue?.shift();
    if (cached) {
      fresh.replaceWith(cached.img);
      if (cached.loaded) cached.img.parentNode.classList.add('ok');
      else if (cached.failed) cached.img.parentNode.classList.add('img-error');
    } else if (fresh.complete) {
      fresh.parentNode.classList.add(fresh.naturalWidth > 0 ? 'ok' : 'img-error');
    }
  });
  const showdownLayer = root.querySelector('.battle-fx');
  if (showdownLayer && S.anim?.move && S.renderedAnimationKey !== S.anim.key) {
    S.stopAnimationVisual?.();
    S.stopAnimationVisual = playShowdownMoveAnimation(showdownLayer, S.anim.move, S.anim.side, 1);
    S.renderedAnimationKey = S.anim.key;
  } else if (!showdownLayer || !S.anim?.move) {
    S.stopAnimationVisual?.(); S.stopAnimationVisual = null; S.renderedAnimationKey = null;
  }
  const l = root.querySelector('#log'); if (l) l.scrollTop = l.scrollHeight;
  for (const el of root.querySelectorAll('.bar[data-hp-key]')) {
    const fill = el.querySelector('b'), before = previousBars.get(el.dataset.hpKey), target = el.dataset.hpValue;
    if (fill && before !== undefined && before !== target) {
      const finalWidth = fill.style.width;
      fill.style.transition = 'none'; fill.style.width = `${before}%`;
      requestAnimationFrame(() => { fill.style.transition = 'width 700ms cubic-bezier(.2,.75,.25,1)'; fill.style.width = finalWidth; });
    }
  }
}
function go(r) { if (!loadSave().profile && r !== 'profile') r = 'profile'; if (r !== 'battle') S.battleAudio.stopMusic(); if (r !== 'battle' && r !== 'practice') S.practice = false; clearTimeout(timer); S.stopAnimationAudio?.(); S.stopAnimationAudio = null; S.stopAnimationVisual?.(); S.stopAnimationVisual = null; S.renderedAnimationKey = null; S.play = null; S.anim = null; S.activeMoveAnimation = null; S.fainting = null; S.inspect = null; S.route = r; S.peek = null; try { location.hash = '#/' + r; } catch { /* */ } render(); window.scrollTo?.(0, 0); }
function applyPlaybackStep(P, st) {
  S.stopAnimationAudio?.(); S.stopAnimationAudio = null; S.stopAnimationVisual?.(); S.stopAnimationVisual = null; S.renderedAnimationKey = null;
  S.anim = null;
  if (st.fx?.[0] === 'faint') {
    S.fainting = String(st.fx[1] || '').startsWith('p1') ? 'me' : 'foe';
    playPokemonCry(P.D[S.fainting]?.species);
  }
  if (st.fx?.[0] === 'switch' || st.fx?.[0] === 'drag') {
    const species = String(st.fx[2] || '').split(',')[0].trim();
    if (species) playPokemonCry(species);
  }
  const abilityFx = st.fx?.[0] === '-activate' || st.fx?.[0] === '-ability' || st.fx?.[0] === '-formechange' || st.fx?.[0] === '-weather' || st.fx?.[0] === '-start';
  if (abilityFx) {
    const parts = st.fx || [];
    const source = parts.find((part) => /ability: /i.test(String(part)));
    const raw = st.fx[0] === '-ability' ? st.fx[2] : source || parts[2] || '';
    const ability = String(raw).replace(/^.*ability: /i, '').trim();
    if (ability) {
      const owner = parts.find((part) => /^\[of\] p1/i.test(String(part)));
      const side = owner || String(st.fx[1] || '').startsWith('p1') ? 'me' : 'foe';
      const colors = { intimidate: '#f05b50', drought: '#ffb52e', drizzle: '#55c9ff', sandstream: '#c4a16a', snowwarning: '#b8f5ff', stanceswitch: '#9a82df', stancechange: '#9a82df', electricsurge: '#ffe34d', grassysurge: '#68d66b', psychicsurge: '#ff78b7', mistysurge: '#ffb6df' };
      S.anim = { side, type: 'Normal', mode: 'aura', ability: toID(ability), color: colors[toID(ability)] || '#f4d35e', key: `${Date.now()}-${Math.random()}` };
    }
  }
  if (st.fx?.[0] === 'move') {
    const who = String(st.fx[1] || '');
    const side = who.startsWith('p1') ? 'me' : 'foe';
    const visual = moveVisual(st.fx[2]);
    const mode = visual.category === 'Status' ? 'aura' : visual.category === 'Physical' ? 'physical' : 'projectile';
    const animation = animationForMove(S.animationCatalog, st.fx[2], visual.type);
    S.stopAnimationAudio?.();
    S.stopAnimationAudio = playAnimationTimings(animation, import.meta.env.BASE_URL, globalThis.Audio, globalThis.setTimeout, () => S.cfg.effectsVolume);
    S.anim = { side, type: visual.type, mode, move: toID(st.fx[2]), hits: 1, animationId: animation?.id || null, animationName: animation?.animation_name || '', color: visual.color, key: `${Date.now()}-${Math.random()}` };
  }
  if (st.fx?.[0] === '-damage' && S.activeMoveAnimation?.hits > 1) {
    const target = String(st.fx[1] || '');
    if (target === S.activeMoveAnimation.target && S.activeMoveAnimation.remaining > 0) {
      S.activeMoveAnimation.remaining -= 1;
      S.anim = { ...S.activeMoveAnimation.anim, key: `${Date.now()}-${Math.random()}`, hits: 1 };
    }
  }
  if (st.fx?.[0] === 'move') {
    S.activeMoveAnimation = null;
    if (st.hits > 1) {
      S.activeMoveAnimation = {
        target: String(st.fx[3] || ''),
        hits: st.hits,
        remaining: st.hits - 1,
        anim: S.anim ? { ...S.anim, hits: 1 } : null,
      };
    }
  }
  if (st.txt) S.log.push(st);
  if (st.fx?.[0] === 'move' && !String(st.fx[1] || '').startsWith('p1')) {
    const owner = String(st.fx[1] || '').replace(/^p\d[a-z]?:\s*/, '').split(',')[0];
    const name = st.fx[2], id = toID(name), speciesId = toID(owner);
    const known = P.look('foe', owner)?.moves?.find((m) => toID(m.name) === id);
    const used = S.foeMovesUsed[speciesId] ||= [];
    if (!used.some((m) => m.id === id)) used.push({ id, name, type: known?.type || '' });
  }
  // Gen 9 activa Battle Bond con un evento de aumento de estadísticas.
  // Solo transformamos a Greninja si el simulador confirma que se activó la habilidad.
  if (st.fx?.[0] === '-boost' && st.fx.some((part) => /ability: battle bond/i.test(String(part)))) {
    const who = String(st.fx[1] || '');
    const side = who.startsWith('p1') ? 'me' : 'foe';
    const user = P.D[side];
    if (toID(user.species) === 'greninja' && toID(user.ability) === 'battlebond' && !S.ashBond[side]) {
      S.ashBond[side] = user.name;
      S.log.push({ txt: side === 'me' ? '¡Tu Greninja se ha transformado en Greninja Ash!' : '¡El Greninja rival se ha transformado en Greninja Ash!', cls: 'good' });
    }
  }
  applyFx(P.D, st.fx, P.look);
  for (const side of ['me', 'foe']) if (S.ashBond[side] && P.D[side].name === S.ashBond[side]) P.D[side].ash = true;
}
function tick() {
  const P = S.play; if (!P) return;
  const st = P.q.shift();
  if (!st) { S.stopAnimationAudio?.(); S.stopAnimationAudio = null; S.stopAnimationVisual?.(); S.stopAnimationVisual = null; S.renderedAnimationKey = null; S.play = null; S.anim = null; S.activeMoveAnimation = null; S.fainting = null; render(); return; }
  applyPlaybackStep(P, st); render();
  const delay = S.fainting ? Math.max(700, 900 / S.cfg.speed) : (st.txt ? 900 : 400) / S.cfg.speed;
  timer = setTimeout(() => { if (S.fainting) { S.fainting = null; render(); } tick(); }, delay);
}
function skip() {
  clearTimeout(timer); S.stopAnimationAudio?.(); S.stopAnimationAudio = null; S.stopAnimationVisual?.(); S.stopAnimationVisual = null; S.renderedAnimationKey = null; S.fainting = null;
  if (S.play) {
    const P = S.play;
    for (const st of P.q) applyPlaybackStep(P, st);
    S.play = null; S.anim = null; S.fainting = null;
  }
  render();
}
function act(c) {
  const before = S.battle.state();
  if (!S.battle.act(c)) return;
  const after = S.battle.state(); S.peek = null;
  const D = snap(before);
  for (const side of ['me', 'foe']) if (S.ashBond[side] && D[side].name === S.ashBond[side]) D[side].ash = true;
  S.play = { D, q: translate(S.battle.events(), S.trainer.nombre, before), look: (side, sp) => after[side].find((p) => p.species === sp) };
  tick();
}
const cfgPanel = () => `<div class="card cfg"><b>Velocidad</b> ${[[1, 'Normal'], [2, 'Rápida (x2)'], [100, 'Sin animación']].map(([n, l]) => `<button class="btn sec${S.cfg.speed === n ? ' sel' : ''}" data-act="speed:${n}">${l}</button>`).join('')}<br><b>Tema</b> ${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([k, l]) => `<button class="btn sec${S.cfg.theme === k ? ' sel' : ''}" data-act="theme:${k}">${l}</button>`).join('')}<section class="audio-settings"><b>Sonido de batalla</b><label>Gritos Pokémon <span><output data-volume-label="cryVolume">${S.cfg.cryVolume}%</output><input type="range" min="0" max="100" step="5" value="${S.cfg.cryVolume}" data-audio-setting="cryVolume" aria-label="Volumen de gritos Pokémon"></span></label><label>Música de batalla <span><output data-volume-label="musicVolume">${S.cfg.musicVolume}%</output><input type="range" min="0" max="100" step="5" value="${S.cfg.musicVolume}" data-audio-setting="musicVolume" aria-label="Volumen de música de batalla"></span></label><label>Efectos de movimientos <span><output data-volume-label="effectsVolume">${S.cfg.effectsVolume}%</output><input type="range" min="0" max="100" step="5" value="${S.cfg.effectsVolume}" data-audio-setting="effectsVolume" aria-label="Volumen de efectos de movimientos"></span></label><small>0 % desactiva ese sonido.</small></section></div>`;
const ACTIONS = {
  adminTap: () => {
    if (isAdminTestMode()) { go('home'); return; }
    const now = Date.now();
    S.adminTapCount = S.adminTapAt && now - S.adminTapAt < 2200 ? (S.adminTapCount || 0) + 1 : 1;
    S.adminTapAt = now;
    if (S.adminTapCount >= 6) {
      S.adminTapCount = 0;
      const code = window.prompt('Acceso al panel de pruebas. Introduce el código:');
      if (code === 'PWC-TEST-2026') {
        try { enterAdminTestMode(); S.profile = loadSave().profile; go('adminTest'); }
        catch (error) { window.alert(error.message); go('home'); }
      } else if (code !== null) window.alert('Código incorrecto.');
    } else go('home');
  },
  adminPanel: () => go('adminTest'),
  adminExit: () => { if (!window.confirm('¿Salir del modo de pruebas? Los datos de prueba se conservarán y tu partida normal se restaurará.')) return; exitAdminTestMode(); S.profile = loadSave().profile; S.profileName = S.profile?.username || ''; go('home'); },
  adminReset: () => { if (!window.confirm('¿Reiniciar los datos de prueba? Tu partida normal no se modificará.')) return; try { resetAdminTestSave(); S.profile = loadSave().profile; render(); } catch (error) { window.alert(error.message); } },
  adminSetPB: () => { try { setAdminTestPB(root.querySelector('#admin-test-pb')?.value); render(); } catch (error) { window.alert(error.message); } },
  adminLaunch: () => {
    try {
      const regionId = root.querySelector('#admin-test-region')?.value || 'kanto';
      const stageIndex = Number(root.querySelector('#admin-test-stage')?.value || 0);
      const difficulty = Number(root.querySelector('#admin-test-difficulty')?.value || 3);
      prepareAdminRegionalTest(regionId, stageIndex, difficulty);
      S.tournamentRegion = regionId; S.tournamentLevel = difficulty; S.level = difficulty;
      ACTIONS.regionalEnter(regionId);
      if (S.route === 'setup' && S.showTournamentDifficulty) {
        S.selectedTournamentDifficulty = difficulty;
        ACTIONS.regionalTeamConfirm();
      }
      if (S.route === 'regionalTournament') ACTIONS.tournamentFight();
    } catch (error) { window.alert(error.message || 'No se pudo preparar el combate de prueba.'); go('adminTest'); }
  },
  go, profileTab: (tab) => { if (['general', 'collection', 'achievements'].includes(tab)) { S.profileTab = tab; S.selectedAchievement = null; S.collectionSearch = ''; render(); } }, achievement: (id) => { S.selectedAchievement = id; render(); }, achievementClose: () => { S.selectedAchievement = null; render(); }, avatar: (id) => { if (isTrainerAvatarUnlocked(id, loadSave())) { S.avatarSelection = id; root.querySelectorAll('.avatar-option').forEach((button) => { const selected = button.dataset.act === 'avatar:' + id; button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected)); }); } },
  profileSave: () => { try { persistProfile({ username: root.querySelector('#profile-name')?.value || S.profileName, avatarId: S.avatarSelection || S.profile?.avatarId || TRAINERS[0]?.id }); S.profile = loadSave().profile; S.profileName = S.profile.username; S.profileError = ''; S.pendingImport = null; go('home'); } catch (error) { S.profileError = error.message; render(); } },
  exportSave: () => { try { const blob = new Blob([exportPlayerSave()], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'pokemon-world-challenge-save.json'; a.click(); URL.revokeObjectURL(url); } catch (error) { S.importError = error.message; render(); } },
  deleteSaveRequest: () => { S.showDeleteSave = true; render(); },
  deleteSaveCancel: () => { S.showDeleteSave = false; render(); },
  deleteSaveConfirm: () => { try { deletePlayerSave(); S.showDeleteSave = false; S.profile = null; S.profileName = ''; S.avatarSelection = null; S.pendingImport = null; S.importError = ''; S.profileError = ''; go('profile'); } catch (error) { S.importError = error.message; S.showDeleteSave = false; render(); } },
  confirmImport: () => { try { importPlayerSave(S.pendingImport.json); S.profile = loadSave().profile; S.profileName = S.profile.username; S.avatarSelection = S.profile.avatarId; S.pendingImport = null; S.importError = ''; go('home'); } catch (error) { S.importError = error.message; render(); } },
  cancelImport: () => { S.pendingImport = null; S.importError = ''; render(); },
  managerPokemon: (encodedId) => { S.editingPokemonId=decodeURIComponent(encodedId); go('collection'); },
  managerTeamEdit: (index) => { const i=Number(index), teams=getPlayerTeams(); S.teamEditingIndex=S.teamEditingIndex===i?null:i; S.managerTeamDraft=[...teams.teams[i].pokemonIds]; render(); },
  managerTeamToggle: (args) => { const [index,encodedId]=args.split(':'); const id=decodeURIComponent(encodedId); const i=Number(index); const teams=getPlayerTeams(); const current=S.managerTeamDraft||[...teams.teams[i].pokemonIds]; const exists=current.some(x=>toID(x)===toID(id)); if(exists) S.managerTeamDraft=current.filter(x=>toID(x)!==toID(id)); else if(current.length<6) S.managerTeamDraft=[...current,id]; else { S.managerTeamMessage='Cada equipo admite un máximo de seis Pokémon.'; } render(); },
  managerTeamSave: (index) => { try { const i=Number(index), teams=getPlayerTeams(); savePlayerTeam(i,S.managerTeamDraft||teams.teams[i].pokemonIds); S.teamEditingIndex=null; S.managerTeamDraft=null; S.managerTeamMessage='Equipo guardado.'; } catch(error) { S.managerTeamMessage=error.message; } render(); },
  managerBuySlot: () => { try { purchaseTeamSlot(); S.managerTeamMessage='¡Nuevo espacio de equipo desbloqueado!'; } catch(error) { S.managerTeamMessage=error.message; } render(); },
  pokemonEditorOpen: (encodedId) => { const id = decodeURIComponent(encodedId); if (!loadSave().collection.pokemon.some((entry) => toID(entry.id) === toID(id))) return; S.editingPokemonId = id; S.pokemonEditorMessage = ''; go('collection'); },
  pokemonEditorCancel: () => { S.editingPokemonId = null; S.pokemonEditorMessage = ''; render(); },
  pokemonEditorSave: () => {
    try {
      const id = S.editingPokemonId;
      if (!id) throw new Error('Selecciona un Pokémon de tu colección.');
      const statKeys = ['hp','atk','def','spa','spd','spe'];
      const moves = [0,1,2,3].map((index) => root.querySelector('#pokemon-config-move-'+index)?.value || '');
      const ivs = {}, evs = {};
      for (const key of statKeys) {
        ivs[key] = Number(root.querySelector('#pokemon-config-iv-'+key)?.value);
        evs[key] = Number(root.querySelector('#pokemon-config-ev-'+key)?.value);
      }
      updatePokemonConfiguration(id, { moves, nature: root.querySelector('#pokemon-config-nature')?.value, ivs, evs });
      S.pokemonEditorMessage = 'Configuración guardada correctamente.';
      S.editingPokemonId = null;
    } catch (error) { S.pokemonEditorMessage = error.message || 'No se pudo guardar la configuración.'; }
    render();
  },
  itemsShop: () => { S.shopTab = 'items'; go('shop'); },
  shopTab: (tab) => { S.shopTab = ['items','skins'].includes(tab) ? tab : 'pokemon'; S.shopMessage = ''; render(); },
  shopItemCategory: (category) => { S.shopItemCategory = ['all','mega','berries','competitive','other'].includes(category) ? category : 'all'; S.shopItemPage = 0; render(); },
  shopItemPage: (direction) => { S.shopItemPage = Math.max(0, S.shopItemPage + (direction === 'next' ? 1 : -1)); render(); },
  shopSkinBuy: (id) => {
    try {
      const skin = getTrainerSkinCatalog().find((entry) => entry.id === id);
      if (!skin) throw new Error('No se ha encontrado esta skin.');
      const state = getTrainerSkinState(skin, loadSave());
      if (!state.canPurchase) throw new Error(state.owned ? 'Ya tienes esta skin.' : 'Te faltan ' + state.missingPB + ' PB.');
      purchaseTrainerSkin(skin.id, skin.price, 'shop:skin:' + skin.id);
      S.shopMessage = skin.nombre + ' se ha añadido a tus skins desbloqueadas.';
    } catch (error) { S.shopMessage = error.message || 'No se pudo completar la compra.'; }
    render();
  },
  shopSkinEquip: (id) => {
    try {
      const skin = getTrainerSkinCatalog().find((entry) => entry.id === id);
      if (!skin || !getTrainerSkinState(skin, loadSave()).owned) throw new Error('Primero debes desbloquear esta skin.');
      persistProfile({ username: loadSave().profile.username, avatarId: skin.id });
      S.profile = loadSave().profile; S.avatarSelection = skin.id;
      S.shopMessage = skin.nombre + ' equipada en tu perfil.';
    } catch (error) { S.shopMessage = error.message || 'No se pudo equipar la skin.'; }
    render();
  },
  shopItemBuy: (encodedId) => {
    try {
      const id = decodeURIComponent(encodedId);
      const item = getHeldItemCatalog().find((entry) => entry.id === id);
      if (!item) throw new Error('No se ha encontrado este objeto en el catálogo.');
      const state = getHeldItemState(item, loadSave());
      if (!state.canPurchase) throw new Error(state.owned ? 'Este objeto ya está desbloqueado.' : 'Te faltan ' + state.missingPB + ' PB.');
      purchaseHeldItem(item.id, item.price, 'shop:item:' + item.id);
      S.shopMessage = item.name + ' desbloqueado. Ya puedes equiparlo a tus Pokémon.';
    } catch (error) { S.shopMessage = error.message || 'No se pudo completar la compra.'; }
    render();
  },
  shopFilter: (filter) => { S.shopFilter = ['all', 'available', 'owned', 'legendary'].includes(filter) ? filter : 'all'; S.shopPage = 0; S.shopMessage = ''; render(); },
  shopPage: (direction) => { S.shopPage = Math.max(0, S.shopPage + (direction === 'next' ? 1 : -1)); render(); },
  shopBuy: (encodedId) => {
    try {
      const id = decodeURIComponent(encodedId);
      const item = getShopCatalog().find((entry) => entry.id === id);
      if (!item) throw new Error('No se ha encontrado este Pokémon en el catálogo.');
      const state = getShopItemState(item, loadSave());
      if (!state.canPurchase) throw new Error(state.owned ? 'Este Pokémon ya está adquirido.' : state.locked ? `Necesitas 5 victorias completas de ${item.regionName}.` : `Te faltan ${state.missingPB} PB.`);
      purchasePokemon(item.id, item.price, `shop:pokemon:${item.id}`);
      S.shopMessage = `¡${nm('species', item.name) || item.name} se ha añadido a tu colección!`;
    } catch (error) { S.shopMessage = error.message || 'No se pudo completar la compra.'; }
    render();
  },
  regionalEnter: (regionId) => {
    const regionIndex = REGIONAL_TOURNAMENTS.findIndex((region) => region.id === regionId);
    if (regionIndex < 0) return;
    if (regionIndex > 0 && getRegionalTournamentProgress(REGIONAL_TOURNAMENTS[regionIndex - 1].id).fullTournamentWins < 1) return;
    let progress = getRegionalTournamentProgress(regionId);
    let giftedNow = false;
    if (!progress.giftedTeam || progress.giftedTeam.length !== 6) {
      const team = generateRegionalGiftTeam(regionId);
      giftedNow = grantRegionalTournamentTeam(regionId, team).gifted;
      progress = getRegionalTournamentProgress(regionId);
    }
    S.regionalGiftNotice = giftedNow;
    S.regionalRosterEditing = false; S.regionalRosterDraft = null;
    S.tournamentRegion = regionId; S.tournamentMode = true; S.dailyMode = false; S.dailyDate = null; S.practice = false;
    S.tournamentLevel = progress.difficulty || S.tournamentLevel || 3;
    S.level = S.tournamentLevel;
    S.showTournamentDifficulty = !progress.completed && (progress.currentStage === 0 || !progress.difficulty);
    const stages = getRegionalLeague(regionId) || [];
    S.tournamentStage = progress.currentStage;
    S.trainer = stages[progress.currentStage]?.trainer || stages[stages.length - 1]?.trainer;
    S.selectedRegionalTeam = [...(progress.selectedTeam?.length === 6 ? progress.selectedTeam : progress.giftedTeam)];
    S.team = attachCollectionItems(buildRegionalGiftTeam(S.selectedRegionalTeam, S.level, regionId));
    S.foeTeam = regionalTrainerTeam(S.trainer, S.level, regionId);
    S.teamSelection = null;
    S.selectedTournamentDifficulty = null;
    S.selectedRegionalTeam = [...(progress.selectedTeam?.length === 6 ? progress.selectedTeam : progress.giftedTeam)];
    S.selectedRegionalSlot = null; S.regionalTeamMessage = '';
    if (S.showTournamentDifficulty) {
      const stages = getRegionalLeague(regionId) || [];
      S.tournamentStage = progress.currentStage;
      S.trainer = stages[progress.currentStage]?.trainer;
      if (!S.trainer) return;
      S.team = attachCollectionItems(buildRegionalGiftTeam(S.selectedRegionalTeam, S.level, regionId));
      S.foeTeam = regionalTrainerTeam(S.trainer, S.level, regionId);
      S.teamSelection = null;
      go('setup');
    } else go('regionalTournament');
  },
  tournamentDifficultyPick: (level) => { const selected = Number(level), progress = getDifficultyProgress(); if (!LEVELS.some((entry) => entry.id === selected) || (selected === 4 && !progress.infernalUnlocked)) return; S.selectedTournamentDifficulty = selected; render(); },
  tournamentDifficultyConfirm: () => { if (!S.selectedTournamentDifficulty) return; ACTIONS.tournamentDifficulty(S.selectedTournamentDifficulty); },
  tournamentDifficulty: (level) => {
    const selected = Number(level), progress = getDifficultyProgress();
    if (!LEVELS.some((entry) => entry.id === selected) || (selected === 4 && !progress.infernalUnlocked)) return;
    S.level = selected; S.tournamentLevel = selected; S.showTournamentDifficulty = false; S.selectedTournamentDifficulty = null;
    startRegionalTournament(S.tournamentRegion || 'kanto');
    setRegionalTournamentDifficulty(S.tournamentRegion || 'kanto', selected);
    render();
  },
  tournamentDifficultyCancel: () => { S.showTournamentDifficulty = false; go('regional'); },
  exitBattlePrompt: () => { if (S.route !== 'battle') return; S.showExitBattle = true; render(); },
  exitBattleCancel: () => { S.showExitBattle = false; render(); },
  exitBattleConfirm: () => { if (S.route !== 'battle') return; S.showExitBattle = false; finish(false); },
  abandonTournamentPrompt: () => { if (!S.tournamentMode) return; S.showAbandonTournament = true; render(); },
  abandonTournamentCancel: () => { S.showAbandonTournament = false; render(); },
  abandonTournamentConfirm: () => { if (!S.tournamentMode) return; abandonRegionalTournament(S.tournamentRegion || 'kanto'); S.showAbandonTournament = false; S.showTournamentDifficulty = false; S.tournamentMode = false; S.result = null; go('regional'); },
  kantoTournament: () => ACTIONS.regionalEnter('kanto'),
  tournamentFight: () => {
    const regionId = S.tournamentRegion || 'kanto';
    const stages = getRegionalLeague(regionId) || [];
    const progress = getRegionalTournamentProgress(regionId);
    if (progress.completed || progress.currentStage >= stages.length) { go('regionalTournament'); return; }
    const index = progress.currentStage, stage = stages[index];
    S.tournamentMode = true; S.tournamentStage = index; S.dailyMode = false; S.dailyDate = null; S.practice = false;
    S.tournamentLevel = progress.difficulty || S.tournamentLevel || 3;
    S.level = S.tournamentLevel; S.trainer = stage.trainer;
    const selected = progress.selectedTeam?.length === 6 ? progress.selectedTeam : progress.giftedTeam;
    if (!selected || selected.length !== 6) { S.regionalTeamMessage = 'Primero debes elegir tus seis Pokémon.'; go('regionalTournament'); return; }
    S.selectedRegionalTeam = [...selected];
    S.team = attachCollectionItems(buildRegionalGiftTeam(S.selectedRegionalTeam, S.level, regionId));
    S.foeTeam = regionalTrainerTeam(stage.trainer, S.level, regionId); S.teamSelection = null;
    ACTIONS.start();
  },
  regionalRosterOpen: () => {
    if (S.route !== 'setup' || !S.tournamentMode) return;
    S.regionalRosterDraft = [...(S.selectedRegionalTeam || [])];
    S.regionalRosterEditing = true; S.regionalTeamMessage = '';
    render();
  },
  regionalRosterCancel: () => {
    S.regionalRosterEditing = false; S.regionalRosterDraft = null; S.regionalTeamMessage = '';
    render();
  },
  regionalRosterToggle: (encodedId) => {
    if (S.route !== 'setup' || !S.tournamentMode) return;
    try {
      const id = decodeURIComponent(encodedId);
      const regionId = S.tournamentRegion || 'kanto';
      const item = getShopCatalog().find((entry) => entry.id === id);
      const owned = loadSave().collection.pokemon.some((entry) => toID(entry.id) === toID(id));
      if (!item || item.regionGeneration !== REGIONAL_GENERATIONS[regionId] || !owned) throw new Error('Ese Pokémon todavía no forma parte de tu colección.');
      const draft = [...(S.regionalRosterDraft || S.selectedRegionalTeam || [])];
      const index = draft.indexOf(item.name);
      if (index >= 0) draft.splice(index, 1);
      else if (draft.length >= 6) throw new Error('Ya has elegido seis Pokémon. Quita uno antes de añadir otro.');
      else draft.push(item.name);
      S.regionalRosterDraft = draft; S.regionalTeamMessage = '';
    } catch (error) { S.regionalTeamMessage = error.message || 'No se pudo actualizar el equipo.'; }
    render();
  },
  regionalRosterSave: () => {
    if (S.route !== 'setup' || !S.tournamentMode) return;
    try {
      const draft = [...(S.regionalRosterDraft || [])];
      if (draft.length !== 6) throw new Error('Debes seleccionar exactamente seis Pokémon.');
      buildRegionalGiftTeam(draft, S.level, S.tournamentRegion || 'kanto');
      S.selectedRegionalTeam = draft;
      S.team = attachCollectionItems(buildRegionalGiftTeam(draft, S.level, S.tournamentRegion || 'kanto'));
      S.regionalGiftNotice = false;
      S.regionalRosterEditing = false; S.regionalRosterDraft = null; S.regionalTeamMessage = '';
    } catch (error) { S.regionalTeamMessage = error.message || 'No se pudo guardar el equipo.'; }
    render();
  },
  regionalTeamConfirm: () => {
    try {
      const regionId = S.tournamentRegion || 'kanto';
      if (!S.selectedRegionalTeam || S.selectedRegionalTeam.length !== 6) throw new Error('Elige exactamente seis Pokémon.');
      if (S.showTournamentDifficulty) {
        const selected = Number(S.selectedTournamentDifficulty), difficultyProgress = getDifficultyProgress();
        if (!LEVELS.some((entry) => entry.id === selected) || (selected === 4 && !difficultyProgress.infernalUnlocked)) throw new Error('Selecciona una dificultad desbloqueada antes de comenzar.');
        S.level = selected; S.tournamentLevel = selected;
        startRegionalTournament(regionId);
        setRegionalTournamentDifficulty(regionId, selected);
        S.showTournamentDifficulty = false; S.selectedTournamentDifficulty = null;
      }
      setRegionalTournamentTeam(regionId, S.selectedRegionalTeam);
      S.regionalGiftNotice = false;
      S.team = attachCollectionItems(buildRegionalGiftTeam(S.selectedRegionalTeam, S.level, regionId));
      S.foeTeam = regionalTrainerTeam(S.trainer, S.level, regionId);
      S.teamSelection = null; S.regionalTeamMessage = '';
      go('regionalTournament');
    } catch (error) { S.regionalTeamMessage = error.message || 'No se pudo guardar el equipo.'; render(); }
  },
  tournamentNext: () => ACTIONS.tournamentFight(),
  tournamentRetry: () => ACTIONS.tournamentFight(),
  tournamentReplay: () => {
    const regionId = S.tournamentRegion || 'kanto';
    const progress = getRegionalTournamentProgress(regionId);
    const stages = getRegionalLeague(regionId) || [];
    S.selectedTournamentDifficulty = null; S.showTournamentDifficulty = true;
    S.selectedRegionalTeam = [...(progress.selectedTeam?.length === 6 ? progress.selectedTeam : progress.giftedTeam)];
    S.selectedRegionalSlot = null; S.regionalTeamMessage = '';
    S.tournamentStage = 0; S.trainer = stages[0]?.trainer;
    S.level = S.tournamentLevel || 3;
    S.team = attachCollectionItems(buildRegionalGiftTeam(S.selectedRegionalTeam, S.level, regionId));
    S.foeTeam = regionalTrainerTeam(S.trainer, S.level, regionId);
    go('setup');
  },
  practice: () => { S.practice = false; S.practiceSearch = ''; go('practice'); },
  practiceMove: (id) => {
    const move = moveVisual(id);
    if (!move.exists) return;
    S.practice = true; S.practiceMove = id;
    S.trainer = { id: 'saco-de-boxeo', nombre: 'Saco de boxeo', sprite: 'acetrainer' };
    S.background = randomBattleBackground(S.background);
    const ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
    const pikachu = { species: 'Pikachu', level: 50, ability: 'Static', item: '', nature: 'Jolly', ivs, evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 }, moves: [id] };
    const bag = { species: 'Snorlax', name: 'Saco de boxeo', level: 50, ability: 'Sturdy', item: '', nature: 'Careful', ivs, evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 }, moves: ['Splash'] };
    S.battle = createBattle({ playerTeam: [pikachu], foeTeam: [bag], practice: true, names: ['Tú', 'Saco de boxeo'] });
    S.log = translate(S.battle.events(), 'Saco de boxeo').filter((entry) => entry.txt);
    go('battle');
    startBattleSound();
    act('move 1');
  },
  choosePractice: () => go('practice'),
  pick: (id) => { S.tournamentMode = false; S.dailyMode = false; S.dailyDate = null; S.trainer = TRAINERS.find((x) => x.id === id); S.team = attachCollectionItems(newPlayerTeam(S.level)); S.foeTeam = trainerTeam(S.trainer, S.level); S.teamSelection = null; go('setup'); },
  daily: () => { const challenge = getDailyChallenge(); S.tournamentMode = false; S.dailyMode = true; S.dailyDate = challenge.dateKey; S.level = 3; S.trainer = challenge.trainer; S.team = newPlayerTeam(3, challenge.teamSeed); S.foeTeam = trainerTeam(S.trainer, 3); S.teamSelection = null; go('setup'); },
  lvl: (n) => { if (S.dailyMode) return; if (+n === 4 && !getDifficultyProgress().infernalUnlocked) return; S.level = +n; S.team = prepareTeamStats(S.team, S.level, true); S.foeTeam = trainerTeam(S.trainer, S.level, S.foeTeam); S.teamSelection = null; render(); }, reroll: () => { if (S.dailyMode || S.tournamentMode) return; S.team = attachCollectionItems(newPlayerTeam(S.level)); S.teamSelection = null; render(); },
  start: () => {
    S.background = randomBattleBackground(S.background);
    S.foeMovesUsed = {}; S.ashBond = { me: null, foe: null }; S.inspect = null;
    const level = LEVELS[S.level - 1];
    S.team = attachCollectionItems(S.team);
    S.battle = createBattle({ playerTeam: S.team, foeTeam: S.foeTeam || trainerTeam(S.trainer, S.level), decide, level, names: ['Tú', S.trainer.nombre] });
    S.log = translate(S.battle.events(), S.trainer.nombre).filter((l) => l.txt); go('battle');
    startBattleSound();
  },
  mv: (n) => act('move ' + n), inspect: (side) => { S.inspect = S.inspect === side ? null : side; render(); }, noop: () => {}, closeinspect: () => { S.inspect = null; render(); }, sw: (n) => { S.inspect = null; S.peek = null; act('switch ' + n); }, peek: (n) => { S.peek = S.peek === +n ? null : +n; render(); }, unpeek: () => { S.peek = null; render(); },
  forfeit: () => finish(false), skip, cfg: () => { S.showCfg = !S.showCfg; render(); },
  speed: (n) => { S.cfg.speed = +n; saveSettings(S.cfg); render(); }, theme: (k) => { S.cfg.theme = k; saveSettings(S.cfg); applyTheme(k); render(); },
  result: () => { const s = S.battle.state(); finish(s.winner !== S.trainer.nombre); },
  again: () => { if (S.tournamentMode) { ACTIONS.tournamentRetry(); return; } if (S.dailyMode) { const challenge = getDailyChallenge(); if (challenge.dateKey !== S.dailyDate) { ACTIONS.daily(); return; } S.team = newPlayerTeam(3, challenge.teamSeed); S.foeTeam = trainerTeam(challenge.trainer, 3); S.trainer = challenge.trainer; S.level = 3; S.teamSelection = null; go('setup'); return; } S.team = attachCollectionItems(newPlayerTeam(S.level)); S.foeTeam = trainerTeam(S.trainer, S.level); S.teamSelection = null; go('setup'); },
};
function finish(win) {
  const s = S.battle.state();
  const battleId = globalThis.crypto?.randomUUID?.() || `b${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  S.result = { win, level: S.level, trainer: S.trainer.nombre, turns: s.turn, kos: s.foe.filter((p) => p.fainted).length, left: s.me.filter((p) => !p.fainted).length, team: win ? s.me.map((p) => ({ species: p.species, types: p.types || [], fainted: p.fainted })) : [] };
  if (S.tournamentMode) {
    try {
      const regionId = S.tournamentRegion || 'kanto';
      const stages = getRegionalLeague(regionId) || [];
      const stage = stages[S.tournamentStage];
      if (win && stage) {
        const progress = recordRegionalTournamentWin(regionId, stage.id, S.tournamentStage, stages.length);
        S.result.tournament = { regionId, stageIndex: S.tournamentStage, completed: progress.completed, reward: progress.reward || 0, currentStage: progress.currentStage };
      } else {
        const progress = abandonRegionalTournament(regionId);
        S.result.tournament = { regionId, stageIndex: S.tournamentStage, completed: false, eliminated: true, reward: 0, currentStage: progress.currentStage };
      }
    } catch (error) { S.result.tournamentError = error.message; }
  }
  if (!S.practice && win) {
    try {
      if (S.dailyMode) {
        const alreadyPaid = loadSave().wallet.transactions.some((tx) => tx.reference === `daily:${S.dailyDate}`);
        if (!alreadyPaid) { creditPB(DAILY_CHALLENGE_WIN_PB, 'Primera victoria del Desafío Diario', `daily:${S.dailyDate}`); S.result.dailyReward = true; }
      } else {
        creditPB(STANDARD_BATTLE_WIN_PB, 'Victoria en combate', `battle:${battleId}`);
        S.result.pbReward = STANDARD_BATTLE_WIN_PB;
      }
    } catch (error) { S.result.rewardError = error.message; }
  }
  if (!S.practice) { try { recordBattleResult({ id: battleId, win, trainer: S.trainer.nombre, level: S.level, daily: S.dailyMode, tournament: S.tournamentMode, turns: s.turn }); } catch { /* el resultado del combate sigue disponible aunque falle el guardado */ } }
  saveResult(S.result); go('result');
}
function updateDailyCountdown() {
  if (!root) return;
  const card = root.querySelector('.daily-entry[data-daily-date]');
  if (!card) return;
  const challenge = getDailyChallenge();
  if (card.dataset.dailyDate !== challenge.dateKey) { render(); return; }
  const total = Math.floor(millisecondsUntilMadridReset() / 1000);
  const label = root.querySelector('#daily-countdown');
  if (label) label.textContent = `${String(Math.floor(total / 3600)).padStart(2, '0')}:${String(Math.floor((total % 3600) / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
export function mountApp(el) {
  root = el; applyTheme(S.cfg.theme); initializeAdminTestMode();
  if (dailyClock) clearInterval(dailyClock);
  dailyClock = setInterval(updateDailyCountdown, 1000);
  const saved = loadSave(); S.profile = saved.profile; S.profileName = saved.profile?.username || ''; S.avatarSelection = saved.profile?.avatarId || TRAINERS[0]?.id;
  if (!S.profile) S.route = 'profile';
  loadAnimationCatalog(`${import.meta.env.BASE_URL}animations/animations.json`).then((catalog) => { S.animationCatalog = catalog; }).catch(() => { S.animationCatalog = []; });
  root.addEventListener('load', (e) => { if (e.target.tagName === 'IMG') e.target.parentNode.classList.add('ok'); }, true);
  root.addEventListener('error', (e) => {
    if (e.target.tagName !== 'IMG') return;
    const img = e.target, fallback = img.dataset.fallback;
    if (fallback && !img.dataset.fallbackTried) {
      img.dataset.fallbackTried = 'true';
      img.parentNode.classList.remove('img-error');
      img.src = fallback;
      return;
    }
    img.parentNode.classList.add('img-error');
  }, true);
  root.addEventListener('change', async (e) => {
    if (e.target.id === 'admin-test-region') { const select = root.querySelector('#admin-test-stage'); const stages = getRegionalLeague(e.target.value) || []; if (select) select.innerHTML = stages.map((stage, index) => `<option value="${index}">${index + 1}. ${esc(stage.title)}</option>`).join(''); return; }
    if (e.target.id === 'shop-generation-filter') { S.shopGeneration = e.target.value; S.shopPage = 0; render(); return; }
    if (e.target.matches('[data-equip-pokemon]')) { try { equipHeldItem(e.target.dataset.equipPokemon, e.target.value); S.shopMessage = 'Equipamiento actualizado.'; } catch (error) { S.shopMessage = error.message; } render(); return; }
    if (e.target.id === 'save-import' && e.target.files?.[0]) {
      try { const json = await e.target.files[0].text(); const parsed = JSON.parse(json); validateSave(parsed); S.pendingImport = { json, summary: getSaveSummary(parsed) }; S.importError = ''; }
      catch (error) { S.pendingImport = null; S.importError = error.message || 'No se pudo leer la partida.'; }
      render();
    }
  });
  root.addEventListener('input', (e) => {
    if (e.target.id === 'profile-name') {
      S.profileName = e.target.value;
    } else if (e.target.id === 'shop-filter') {
      S.shopSearch = e.target.value;
      const cursor = e.target.selectionStart;
      render();
      const field = root.querySelector('#shop-filter');
      field?.focus();
      field?.setSelectionRange(cursor, cursor);
    } else if (e.target.id === 'shop-skin-filter') {
      S.shopSkinSearch = e.target.value;
      const cursor = e.target.selectionStart;
      render();
      const field = root.querySelector('#shop-skin-filter');
      field?.focus();
      field?.setSelectionRange(cursor, cursor);
    } else if (e.target.id === 'shop-item-filter') {
      S.shopItemSearch = e.target.value;
      const cursor = e.target.selectionStart;
      render();
      const field = root.querySelector('#shop-item-filter');
      field?.focus();
      field?.setSelectionRange(cursor, cursor);
    } else if (e.target.id === 'profile-collection-filter') { S.collectionSearch = e.target.value; const query = toID(S.collectionSearch); root.querySelectorAll('[data-profile-pokemon]').forEach((card) => { card.hidden = !card.dataset.search.includes(query); });
    } else if (e.target.id === 'collection-filter') {
      S.collectionSearch = e.target.value;
      const cursor = e.target.selectionStart;
      render();
      const field = root.querySelector('#collection-filter');
      field?.focus();
      field?.setSelectionRange(cursor, cursor);
    } else if (e.target.id === 'dex-filter') {
      S.dexSearch = e.target.value;
      const query = toID(S.dexSearch);
      root.querySelectorAll('.dex-row').forEach((row) => { row.hidden = !row.dataset.search.includes(query); });
    } else if (e.target.id === 'practice-filter') {
      S.practiceSearch = e.target.value;
      const query = toID(S.practiceSearch);
      root.querySelectorAll('.practice-move').forEach((button) => { button.hidden = !toID(button.textContent).includes(query); });
    } else if (e.target.dataset.audioSetting) {
      const key = e.target.dataset.audioSetting;
      S.cfg[key] = Number(e.target.value);
      const label = root.querySelector(`[data-volume-label="${key}"]`);
      if (label) label.textContent = `${S.cfg[key]}%`;
      saveSettings(S.cfg);
      S.battleAudio.setVolumes(S.cfg);
    }
  });
  const handleTeamSlot = (e) => {
    const slot = e.target.closest('[data-team-slot]');
    if (!slot || !['setup', 'regionalTournament'].includes(S.route)) return false;
    const index = Number(slot.dataset.teamSlot);
    if (!Number.isInteger(index) || index < 0 || index >= S.team.length) return true;
    if (S.teamSelection === null) S.teamSelection = index;
    else if (S.teamSelection === index) S.teamSelection = null;
    else {
      [S.team[S.teamSelection], S.team[index]] = [S.team[index], S.team[S.teamSelection]];
      S.teamSelection = null;
      if (S.route === 'regionalTournament' && S.tournamentMode) {
        S.selectedRegionalTeam = S.team.map((pokemon) => pokemon.species);
        try { setRegionalTournamentTeam(S.tournamentRegion || 'kanto', S.selectedRegionalTeam); }
        catch (error) { S.regionalTeamMessage = error.message || 'No se pudo guardar el orden del equipo.'; }
      }
    }
    render();
    return true;
  };
  root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-team-slot]')) { e.preventDefault(); handleTeamSlot(e); } });
  root.addEventListener('click', (e) => {
    if (handleTeamSlot(e)) return;
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    if (b.hasAttribute('data-admin-tap')) { ACTIONS.adminTap(); return; }
    const separator = b.dataset.act.indexOf(':'); const k = separator < 0 ? b.dataset.act : b.dataset.act.slice(0, separator); const value = separator < 0 ? undefined : b.dataset.act.slice(separator + 1); ACTIONS[k]?.(value);
  });
  render();
}
