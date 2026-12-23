// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';

it('muestra los nueve torneos regionales y mantiene bloqueadas visualmente las regiones posteriores a Kanto', async () => {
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
  expect(document.querySelectorAll('.regional-card [data-act]')).toHaveLength(0);
  expect($('.regional-footnote').textContent).toContain('completar el torneo de la anterior');
});
