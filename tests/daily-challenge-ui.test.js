// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';
import { getDailyChallenge } from '../src/game/daily.js';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
  document.body.innerHTML = '<div id="app"></div>';
  window.scrollTo = () => {};
  localStorage.setItem('pwc.save', JSON.stringify({
    schemaVersion: 1,
    profile: { username: 'Test', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' },
    wallet: { balance: 0, transactions: [] },
    collection: { pokemon: [], avatars: [], music: [] },
    progression: { regions: {} }, history: { battles: [] },
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
  }));
});

it('muestra al entrenador diario, la recompensa y el contador en la tarjeta de inicio', async () => {
  await import('../src/main.js');
  const challenge = getDailyChallenge();
  const card = document.querySelector('.daily-entry');
  expect(card).toBeTruthy();
  expect(card.textContent).toContain(challenge.trainer.nombre);
  expect(card.textContent).toContain('50 PB');
  expect(document.querySelector('#daily-countdown')).toBeTruthy();
  expect(document.querySelector('[data-act="daily"]')).toBeTruthy();
  expect(document.querySelector('.daily-entry [data-act="go:trainers"]')).toBeNull();
});

it('inicia un combate diario con seis Pokémon comunes y dificultad fija difícil', async () => {
  await import('../src/main.js');
  document.querySelector('[data-act="daily"]').click();
  expect(document.querySelector('main h1').textContent).toContain('Desafío Diario');
  expect(document.querySelector('.daily-rules').textContent).toContain('50 PB');
  expect(document.querySelectorAll('.teams .team-preview li')).toHaveLength(12);
  expect(document.querySelector('.teams .card').textContent).toContain('Tu equipo diario (temporal)');
  expect(document.querySelector('[data-act="reroll"]')).toBeNull();
  expect(document.querySelector('[data-act^="lvl:"]')).toBeNull();
  expect(document.querySelector('.teams .card:nth-child(2)').textContent).toContain(getDailyChallenge().trainer.nombre);
});
