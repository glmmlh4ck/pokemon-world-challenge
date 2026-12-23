// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';

it('abre el saco de boxeo y permite lanzar un movimiento animado con Pikachu', async () => {
  vi.resetModules();
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.setItem('pwc.save', JSON.stringify({ schemaVersion: 1, profile: { username: 'Test', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' }, wallet: { balance: 0, transactions: [] }, collection: { pokemon: [], avatars: [], music: [] }, progression: { regions: {} }, history: { battles: [] }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }));
  window.scrollTo = () => {};
  await import('../src/main.js');
  const $ = (s) => document.querySelector(s);
  $('[data-act="go:settings"]').click();
  $('[data-act="practice"]').click();
  expect($('.practice-heading').textContent).toContain('Saco de boxeo');
  expect(document.querySelectorAll('.practice-move').length).toBeGreaterThan(400);
  $('[data-act="practiceMove:flamethrower"]').click();
  expect($('.trainer-top').textContent).toContain('Saco de boxeo');
  expect($('.box.m').textContent).toContain('Pikachu');
  expect($('.practice-infinite').textContent).toContain('PS ∞');
  expect($('[data-act="choosePractice"]')).toBeTruthy();
});
