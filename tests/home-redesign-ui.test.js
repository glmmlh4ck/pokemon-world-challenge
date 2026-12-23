// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';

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

it('muestra la cabecera compacta y las dos tarjetas principales del rediseño', async () => {
  await import('../src/main.js');
  const $ = (selector) => document.querySelector(selector);
  expect($('.app-header .logo').textContent).toContain('Pokémon World Challenge');
  expect($('.main-nav').textContent).toContain('Inicio');
  expect($('.main-nav').textContent).toContain('Combates');
  expect($('.main-nav').textContent).toContain('Tienda');
  expect($('.main-nav').querySelectorAll('button')).toHaveLength(3);
  expect($('[data-act="go:settings"]')).toBeTruthy();
  expect($('.daily-entry h2').textContent).toContain('Desafío Diario');
  expect($('.regional-entry h2').textContent).toContain('Torneo Regional');
  expect($('[data-act="go:trainers"]')).toBeTruthy();
  expect($('[data-act="go:regional"]')).toBeTruthy();
});

it('abre los ajustes desde el engranaje y mantiene accesos secundarios', async () => {
  await import('../src/main.js');
  document.querySelector('[data-act="go:settings"]').click();
  expect(document.querySelector('.settings-screen h1').textContent).toContain('Ajustes');
  expect(document.querySelector('[data-act="go:profile"]')).toBeTruthy();
  expect(document.querySelector('[data-act="go:dex"]')).toBeTruthy();
  expect(document.querySelector('[data-act="practice"]')).toBeTruthy();
  expect(document.querySelector('[data-audio-setting="musicVolume"]')).toBeTruthy();
});
