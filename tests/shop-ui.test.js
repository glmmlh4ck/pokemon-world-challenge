// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';
import { creditPB } from '../src/game/account.js';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
  document.body.innerHTML = '<div id="app"></div>';
  window.scrollTo = () => {};
  localStorage.setItem('pwc.save', JSON.stringify({
    schemaVersion: 1, profile: { username: 'Test', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' },
    wallet: { balance: 0, transactions: [] }, collection: { pokemon: [], avatars: [], music: [] },
    progression: { regions: {} }, history: { battles: [] },
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
  }));
});

it('permite buscar, comprar una vez y consultar el Pokémon en la colección', async () => {
  creditPB(5000, 'Saldo de prueba', 'test:shop-ui');
  await import('../src/main.js');
  const $ = (selector) => document.querySelector(selector);
  const click = (selector) => { const element = $(selector); expect(element, selector).toBeTruthy(); element.click(); };

  expect($('[data-act="go:shop"]')).toBeTruthy();
  click('[data-act="go:shop"]');
  expect($('.shop-heading h1').textContent).toContain('Tienda Pokémon');
  expect(document.querySelectorAll('[data-shop-card]').length).toBe(48);

  const search = $('#shop-filter');
  search.value = 'Bulbasaur';
  search.dispatchEvent(new Event('input', { bubbles: true }));
  expect(document.querySelectorAll('[data-shop-card]')).toHaveLength(1);
  const buy = $('[data-act="shopBuy:Bulbasaur"]');
  expect(buy.disabled).toBe(false);
  const previousBalance = JSON.parse(localStorage.getItem('pwc.save')).wallet.balance;
  buy.click();

  const saved = JSON.parse(localStorage.getItem('pwc.save'));
  expect(saved.collection.pokemon.map((item) => item.id)).toContain('Bulbasaur');
  expect(saved.wallet.balance).toBeLessThan(previousBalance);
  expect($('.shop-message').textContent).toContain('añadido a tu colección');
  expect($('[data-act="shopBuy:Bulbasaur"]').disabled).toBe(true);
  expect($('[data-act="shopBuy:Bulbasaur"]').textContent).toContain('Adquirido');

  click('[data-act="go:collection"]');
  expect($('.collection-grid .shop-card h3').textContent).toBe('Bulbasaur');
  expect($('.shop-count').textContent).toContain('1 Pokémon');
});

it('muestra los legendarios bloqueados hasta completar cinco torneos de su región', async () => {
  await import('../src/main.js');
  const $ = (selector) => document.querySelector(selector);
  $('[data-act="go:shop"]').click();
  $('#shop-filter').value = 'Mewtwo';
  $('#shop-filter').dispatchEvent(new Event('input', { bubbles: true }));
  const card = $('[data-shop-card]');
  expect(card.textContent).toContain('LEGENDARIO');
  expect(card.textContent).toContain('Bloqueado · 0/5');
  expect($('[data-act="shopBuy:Mewtwo"]').disabled).toBe(true);
});

it('permite comprar y equipar skins desde la tienda', async () => {
  creditPB(1000, 'Saldo de prueba', 'test:shop-skins');
  await import('../src/main.js');
  const $ = (selector) => document.querySelector(selector);
  $('[data-act="go:shop"]').click();
  $('[data-act="shopTab:skins"]').click();
  expect($('.shop-heading h1').textContent).toContain('Skins de entrenador');
  expect(document.querySelectorAll('.trainer-skin-card')).toHaveLength(30);
  $('[data-act="shopSkinBuy:skin-red"]').click();
  expect(JSON.parse(localStorage.getItem('pwc.save')).collection.avatars.map((skin) => skin.id)).toContain('skin-red');
  expect($('.shop-message').textContent).toContain('Red');
  $('[data-act="shopSkinEquip:skin-red"]').click();
  expect(JSON.parse(localStorage.getItem('pwc.save')).profile.avatarId).toBe('skin-red');
  expect($('[data-act="shopSkinEquip:skin-red"]').textContent).toContain('En uso');
});
