// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';

it('abre el saco de boxeo y permite lanzar un movimiento animado con Pikachu', async () => {
  vi.resetModules();
  document.body.innerHTML = '<div id="app"></div>';
  window.scrollTo = () => {};
  await import('../src/main.js');
  const $ = (s) => document.querySelector(s);
  $('[data-act="go:practice"]').click();
  expect($('.practice-heading').textContent).toContain('Saco de boxeo');
  expect(document.querySelectorAll('.practice-move').length).toBeGreaterThan(400);
  $('[data-act="practiceMove:flamethrower"]').click();
  expect($('.trainer-top').textContent).toContain('Saco de boxeo');
  expect($('.box.m').textContent).toContain('Pikachu');
  expect($('.practice-infinite').textContent).toContain('PS ∞');
  expect($('[data-act="choosePractice"]')).toBeTruthy();
});
