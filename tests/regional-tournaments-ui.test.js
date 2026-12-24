// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';
import { getRegionalTournamentProgress, startRegionalTournament, setRegionalTournamentDifficulty, recordRegionalTournamentWin } from '../src/game/account.js';
import { KANTO_LEAGUE_STAGES, REGIONAL_LEAGUES } from '../src/game/regional-tournaments.js';

it('muestra los nueve torneos regionales, desbloquea la campaña en orden y permite entrar en todas las regiones', async () => {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.setItem('pwc.save', JSON.stringify({ schemaVersion: 1, profile: { username: 'Test', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' }, wallet: { balance: 0, transactions: [] }, collection: { pokemon: [], avatars: [], music: [] }, progression: { regions: {} }, history: { battles: [] }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }));
  window.scrollTo = () => {};
  await import('../src/main.js');

  const $ = (selector) => document.querySelector(selector);
  $('[data-act="go:regional"]').click();

  expect($('.regional-heading-title h1').textContent).toContain('Torneos Regionales');
  const cards = [...document.querySelectorAll('.regional-card')];
  expect(cards).toHaveLength(9);
  expect(cards.map((card) => card.querySelector('h2').textContent)).toEqual([
    'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Teselia', 'Kalos', 'Alola', 'Galar', 'Paldea',
  ]);
  expect(cards[0].classList.contains('is-available')).toBe(true);
  expect(cards[0].hasAttribute('aria-disabled')).toBe(false);
  for (const card of cards.slice(1)) {
    expect(card.classList.contains('is-locked')).toBe(true);
    expect(card.getAttribute('aria-disabled')).toBe('true');
    expect(card.querySelector('.regional-lock')).toBeTruthy();
  }
  expect(document.querySelectorAll('.regional-card [data-act]')).toHaveLength(1);
  expect($('.regional-footnote').textContent).toContain('Cada liga completada desbloquea');
  expect($('.regional-card-action').textContent).toContain('EMPEZAR DESAFÍO');
  $('[data-act="regionalEnter:kanto"]').click();
  expect(document.querySelectorAll('.regional-gift-roster .regional-gift-pokemon')).toHaveLength(6);
  expect($('.regional-gift-team').textContent).toContain('Seis Pokémon gratuitos');
  expect($('.regional-heading-title h1').textContent).toContain('Desafío de Kanto');
  expect($('.tournament-difficulty-modal')).toBeTruthy();
  expect(document.querySelectorAll('.tournament-difficulty-options .difficulty-choice')).toHaveLength(4);
  expect($('.tournament-difficulty-confirm').disabled).toBe(true);
  $('[data-act="tournamentDifficultyPick:2"]').click();
  expect($('.tournament-difficulty-description').textContent).toContain('Normal');
  expect($('.tournament-difficulty-confirm').disabled).toBe(false);
  $('[data-act="tournamentDifficultyConfirm"]').click();
  expect($('.tournament-difficulty-modal')).toBeNull();
  expect($('.regional-selected-difficulty').textContent).toContain('Normal');
  expect(document.querySelectorAll('.kanto-stage')).toHaveLength(13);
  expect(document.querySelectorAll('.kanto-gym-stages .kanto-stage')).toHaveLength(8);
  expect(document.querySelectorAll('.kanto-elite-stages .kanto-stage')).toHaveLength(5);
  expect($('.kanto-gym-stages h3').textContent).toContain('Líderes de Gimnasio');
  expect($('.kanto-elite-stages h3').textContent).toContain('Alto Mando y Campeón');
  expect(document.querySelector('.kanto-stage.is-current .kanto-stage-copy b').textContent).toBe('Brock');
  expect(document.querySelector('.kanto-stage.is-current img').getAttribute('src')).toContain('brock-gen1.png');
  $('[data-act="tournamentFight"]').click();
  expect($('.regional-roster-picker')).toBeTruthy();
  expect(document.querySelectorAll('.regional-roster-slot.filled')).toHaveLength(6);
  $('[data-act="regionalTeamConfirm"]').click();
  expect($('.kanto-timeline')).toBeNull();
  expect($('.teams')).toBeNull();
  expect($('.trainer-top').textContent).toContain('Brock');
  expect($('.battle-difficulty').textContent).toContain('Normal');
  expect($('.field')).toBeTruthy();
  $('[data-act="abandonTournamentPrompt"]').click();
  expect($('.tournament-abandon-modal')).toBeTruthy();
  $('[data-act="abandonTournamentCancel"]').click();
  expect($('.tournament-abandon-modal')).toBeNull();
  expect(getRegionalTournamentProgress('kanto').currentStage).toBe(0);
  $('[data-act="abandonTournamentPrompt"]').click();
  $('[data-act="abandonTournamentConfirm"]').click();
  $('[data-act="regionalEnter:kanto"]').click();
  // Cada nueva edición de la liga vuelve a pedir una elección explícita.
  expect($('.tournament-difficulty-modal')).toBeTruthy();
  expect($('.regional-selected-difficulty').textContent).toContain('Normal');
  $('[data-act="tournamentDifficultyPick:2"]').click();
  $('[data-act="tournamentDifficultyConfirm"]').click();
  expect($('.tournament-difficulty-modal')).toBeNull();
  $('[data-act="abandonTournamentPrompt"]').click();
  $('[data-act="abandonTournamentConfirm"]').click();
  expect($('.regional-grid')).toBeTruthy();
  expect(getRegionalTournamentProgress('kanto').currentStage).toBe(0);
  expect(getRegionalTournamentProgress('kanto').completedStages).toEqual([]);

  // Legacy/incomplete save: progress exists but the difficulty field is missing.
  const legacySave = JSON.parse(localStorage.getItem('pwc.save'));
  legacySave.progression.regions.kanto.currentStage = 2;
  legacySave.progression.regions.kanto.completedStages = ['brock', 'misty'];
  delete legacySave.progression.regions.kanto.difficulty;
  localStorage.setItem('pwc.save', JSON.stringify(legacySave));
  $('[data-act="regionalEnter:kanto"]').click();
  expect($('.tournament-difficulty-modal')).toBeTruthy();
  expect($('.regional-abandon')).toBeTruthy();
  $('[data-act="tournamentDifficultyPick:1"]').click();
  $('[data-act="tournamentDifficultyConfirm"]').click();
  expect(getRegionalTournamentProgress('kanto').currentStage).toBe(2);
  expect($('.regional-abandon')).toBeTruthy();
  $('[data-act="tournamentFight"]').click();
  expect($('.regional-roster-picker')).toBeTruthy();
  $('[data-act="regionalTeamConfirm"]').click();
  $('[data-act="exitBattlePrompt"]').click();
  expect($('.battle-exit-modal')).toBeTruthy();
  expect($('.battle-exit-modal').textContent).toContain('contará como una derrota');
  $('[data-act="exitBattleCancel"]').click();
  expect($('.battle-exit-modal')).toBeNull();
  $('[data-act="exitBattlePrompt"]').click();
  $('[data-act="exitBattleConfirm"]').click();
  expect(document.querySelector('.res h1.lose')).toBeTruthy();
});

it('mantiene desbloqueadas las regiones anteriores al repetir una liga', async () => {
  const regions = { kanto: KANTO_LEAGUE_STAGES, ...REGIONAL_LEAGUES };
  for (const [regionId, stages] of Object.entries(regions)) {
    startRegionalTournament(regionId);
    stages.forEach((stage, index) => recordRegionalTournamentWin(regionId, stage.id, index, stages.length));
    expect(getRegionalTournamentProgress(regionId).fullTournamentWins).toBeGreaterThan(0);
  }
  document.querySelector('[data-act="go:home"]')?.click();
  document.querySelector('[data-act="go:regional"]')?.click();
  const cards = [...document.querySelectorAll('.regional-card')];
  expect(cards).toHaveLength(9);
  expect(cards.every((card) => card.classList.contains('is-available'))).toBe(true);
  for (const regionId of Object.keys(regions)) {
    document.querySelector('[data-act="regionalEnter:' + regionId + '"]')?.click();
    expect(document.querySelector('.regional-heading-title h1').textContent).toContain('Desafío de');
    expect(document.querySelectorAll('.kanto-stage')).toHaveLength(13);
    document.querySelector('[data-act="go:regional"]')?.click();
  }
});
