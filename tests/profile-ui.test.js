// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
  document.body.innerHTML = '<div id="app"></div>';
  window.scrollTo = () => {};
});

it('obliga a crear el perfil al iniciar y guarda nombre y avatar', async () => {
  await import('../src/main.js');
  const $ = (s) => document.querySelector(s);
  expect($('.profile-heading h1').textContent).toContain('Comienza tu aventura');
  expect($('#profile-name')).toBeTruthy();
  expect(document.querySelectorAll('header nav button')).toHaveLength(0);
  $('[data-act="go:home"]').click();
  expect($('.profile-heading h1').textContent).toContain('Comienza tu aventura');
  $('#profile-name').value = 'Entrenador';
  $('[data-act="avatar:lance"]').click();
  expect($('[data-act="avatar:lance"]').classList.contains('selected')).toBe(true);
  $('[data-act="profileSave"]').click();
  expect($('.home-player-card').textContent).toContain('Entrenador');
  expect($('.header-account').textContent).toContain('0 PB');
  expect(JSON.parse(localStorage.getItem('pwc.save')).profile).toMatchObject({ username: 'Entrenador', avatarId: 'lance' });
});

it('permite editar el perfil y muestra herramientas de exportación/importación', async () => {
  localStorage.setItem('pwc.save', JSON.stringify({
    schemaVersion: 1, profile: { username: 'Player', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' },
    wallet: { balance: 0, transactions: [] }, collection: { pokemon: [], avatars: [], music: [] },
    progression: { regions: {} }, history: { battles: [] }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
  }));
  await import('../src/main.js');
  const $ = (s) => document.querySelector(s);
  $('[data-act="go:profile"]').click();
  expect($('#profile-name').value).toBe('Player');
  expect($('[data-act="exportSave"]')).toBeTruthy();
  expect($('#save-import')).toBeTruthy();
  $('#profile-name').value = 'Nuevo nombre';
  $('[data-act="avatar:cintia"]').click();
  $('[data-act="profileSave"]').click();
  expect(JSON.parse(localStorage.getItem('pwc.save')).profile).toMatchObject({ username: 'Nuevo nombre', avatarId: 'cintia' });
});

it('muestra las pestañas General, Colección y Logros, ordena la colección y explica cada logro', async () => {
  localStorage.setItem('pwc.save', JSON.stringify({
    schemaVersion: 1, profile: { username: 'EntrenadorSuperPro', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' },
    wallet: { balance: 35, transactions: [{ id: 'credit:daily:2026-12-23', type: 'credit', amount: 35, reason: 'Desafío diario', reference: 'daily:2026-12-23', createdAt: '2026-12-23T00:00:00.000Z' }] },
    collection: { pokemon: [{ id: 'Pikachu', source: 'shop', acquiredAt: '2026-01-01' }, { id: 'Bulbasaur', source: 'shop', acquiredAt: '2026-01-01' }], avatars: [], music: [] },
    progression: { regions: {} }, history: { battles: [] }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
  }));
  await import('../src/main.js');
  const $ = (s) => document.querySelector(s);
  $('.header-player').click();
  expect($('.profile-tabs').textContent).toContain('General');
  expect($('.profile-tabs').textContent).toContain('Colección');
  expect($('.profile-tabs').textContent).toContain('Logros');
  $('[data-act="profileTab:collection"]').click();
  expect([...document.querySelectorAll('[data-profile-pokemon]')].map(n => n.getAttribute('title'))).toEqual(['Bulbasaur','Pikachu']);
  $('[data-act="profileTab:achievements"]').click();
  expect($('.achievement-card.is-earned').textContent).toContain('Nuevo entrenador');
  $('[data-act="achievement:daily-1"]').click();
  expect($('.achievement-detail').textContent).toContain('Gana un Desafío Diario');
  expect($('.achievement-detail').textContent).toContain('Recompensa entregada: +15 PB');
  $('[data-act="profileTab:general"]').click();
  expect($('#profile-name').value).toBe('EntrenadorSuperPro');
  expect($('[data-act="exportSave"]')).toBeTruthy();
});

it('muestra un único logro Coleccionista y uno Victorioso que suben de rango', async () => {
  const pokemon = Array.from({length: 25}, (_, i) => ({ id: 'Pokemon' + i, source: 'test', acquiredAt: '2026-01-01' }));
  localStorage.setItem('pwc.save', JSON.stringify({
    schemaVersion: 1, profile: { username: 'Jugador', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' },
    wallet: { balance: 0, transactions: [] }, collection: { pokemon, avatars: [], music: [] },
    progression: { regions: {} }, history: { battles: Array.from({length:10},()=>({win:true})) },
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
  }));
  await import('../src/main.js');
  document.querySelector('.header-player').click();
  document.querySelector('[data-act="profileTab:achievements"]').click();
  expect(document.querySelectorAll('[data-act="achievement:collector"]')).toHaveLength(1);
  expect(document.querySelectorAll('[data-act^="achievement:collector-"]')).toHaveLength(0);
  expect(document.querySelector('[data-act="achievement:collector"]').className).toContain('tier-silver');
  expect(document.querySelector('[data-act="achievement:victories"]').className).toContain('tier-silver');
  document.querySelector('[data-act="achievement:victories"]').click();
  expect(document.querySelector('.achievement-detail').textContent).toContain('Plata');
});

it('muestra las skins compradas en el selector de perfil y permite equiparlas', async () => {
  const { creditPB, purchaseTrainerSkin, saveProfile } = await import('../src/game/account.js');
  saveProfile({ username: 'Test', avatarId: 'azul' });
  creditPB(1000, 'Saldo de prueba', 'test:profile-skins');
  purchaseTrainerSkin('skin-red', 600);
  await import('../src/main.js');
  const $ = (selector) => document.querySelector(selector);
  $('[data-act="go:profile"]').click();
  expect($('[data-act="avatar:skin-red"]')).toBeTruthy();
  $('[data-act="avatar:skin-red"]').click();
  $('#profile-name').value = 'Test';
  $('[data-act="profileSave"]').click();
  expect(JSON.parse(localStorage.getItem('pwc.save')).profile.avatarId).toBe('skin-red');
  expect($('.home-player-card .av img').getAttribute('src')).toContain('red-gen1main.png');
});


it('permite borrar la partida desde debajo de importar/exportar tras confirmar', async () => {
  localStorage.setItem('pwc.save', JSON.stringify({
    schemaVersion: 1, profile: { username: 'Player', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' },
    wallet: { balance: 0, transactions: [] }, collection: { pokemon: [], avatars: [], music: [] },
    progression: { regions: {} }, history: { battles: [] }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
  }));
  await import('../src/main.js');
  const $ = (s) => document.querySelector(s);
  $('[data-act="go:profile"]').click();
  expect($('[data-act="deleteSaveRequest"]')).toBeTruthy();
  $('[data-act="deleteSaveRequest"]').click();
  expect($('.save-delete-modal')).toBeTruthy();
  expect(localStorage.getItem('pwc.save')).not.toBeNull();
  $('[data-act="deleteSaveCancel"]').click();
  expect($('.save-delete-modal')).toBeNull();
  expect(localStorage.getItem('pwc.save')).not.toBeNull();
  $('[data-act="deleteSaveRequest"]').click();
  $('[data-act="deleteSaveConfirm"]').click();
  expect(localStorage.getItem('pwc.save')).toBeNull();
  expect($('.profile-heading h1').textContent).toContain('Comienza tu aventura');
});
