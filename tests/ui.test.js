// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';
it('recorrido completo de la interfaz: inicio → rival → configuración → combate → resultado', async () => {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.setItem('pwc.save', JSON.stringify({ schemaVersion: 1, profile: { username: 'Test', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' }, wallet: { balance: 0, transactions: [] }, collection: { pokemon: [], avatars: [], music: [] }, progression: { regions: {} }, history: { battles: [] }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }));
  window.scrollTo = () => {};
  await import('../src/main.js');
  const $ = (s) => document.querySelector(s), click = (s) => { const el = $(s); expect(el, s).toBeTruthy(); el.click(); };
  expect($('.app-header .logo').textContent).toContain('Pokémon World Challenge');
  expect(document.querySelector('.top')).toBeTruthy();
  click('[data-act="go:settings"]');
  click('[data-act="go:dex"]');
  expect(document.querySelectorAll('.dex-row').length).toBeGreaterThan(1000);
  expect(document.querySelector('.dex-row').querySelectorAll('.dex-av')).toHaveLength(3);
  expect(document.querySelector('.dex-row').querySelector('.dex-sprite-cell img').getAttribute('src')).toContain('/pokemon/');
  click('[data-act="go:trainers"]'); expect($('[data-act="pick:cintia"]')).toBeTruthy();
  click('[data-act="pick:cintia"]'); expect(document.querySelectorAll('.teams li').length).toBe(12);
  const beforeOrder = [...document.querySelectorAll('.team-preview-editable [data-team-species]')].map((el) => el.dataset.teamSpecies);
  expect(beforeOrder).toHaveLength(6);
  click('[data-team-slot="2"]');
  expect($('[data-team-slot="2"]').classList.contains('selected')).toBe(true);
  click('[data-team-slot="0"]');
  const reordered = [...document.querySelectorAll('.team-preview-editable [data-team-species]')].map((el) => el.dataset.teamSpecies);
  expect(reordered[0]).toBe(beforeOrder[2]);
  expect(reordered[2]).toBe(beforeOrder[0]);
  expect(document.querySelector('.team-preview-editable .selected')).toBeNull();
  click('[data-team-slot="2"]');
  click('[data-team-slot="0"]');
  expect([...document.querySelectorAll('.team-preview-editable [data-team-species]')].map((el) => el.dataset.teamSpecies)).toEqual(beforeOrder);
  expect(document.querySelectorAll('.lvls .difficulty-choice')).toHaveLength(4); expect($('[data-act="lvl:4"]').disabled).toBe(true); expect($('.lvls').textContent).toContain('Fácil'); expect($('.lvls').textContent).toContain('Super Ball'); expect($('.lvls').textContent).toContain('Ultra Ball'); expect($('.lvls').textContent).toContain('Infernal'); click('[data-act="lvl:3"]'); expect($('.lvls .on').textContent).toContain('Difícil'); expect([...document.querySelectorAll('.team-preview-editable [data-team-species]')].map((el) => el.dataset.teamSpecies)).toEqual(beforeOrder); click('[data-act="lvl:1"]');
  click('[data-act="start"]'); expect($('#log').textContent).toContain('Turno 1'); if ($('[data-act="skip"]')) click('[data-act="skip"]'); expect(document.querySelectorAll('.strip .sl-wrap')).toHaveLength(6); expect(document.querySelectorAll('.strip .sl-wrap .av img')).toHaveLength(6); expect(document.querySelectorAll('.strip .sl-info')).toHaveLength(0); expect(document.querySelectorAll('.strip .sl[data-act^="inspect:me-"]')).toHaveLength(6); click('[data-act="inspect:foe"]'); expect($('.inspect-panel').textContent).toContain('Habilidad:'); expect($('.inspect-panel').textContent).not.toContain('Habilidad: —'); expect($('.inspect-panel').textContent).toContain('Estadísticas de combate'); expect($('.inspect-panel').textContent).toContain('IVs'); expect($('.inspect-panel').textContent).toContain('EVs'); click('[data-act="closeinspect"]'); click('.sl-wrap[data-slot="3"] .sl'); expect($('.inspect-panel h3')).toBeTruthy(); expect($('.inspect-panel h4').textContent).toContain('Estadísticas'); expect($('.inspect-panel .inspect-layout')).toBeTruthy(); expect($('.inspect-panel .inspect-moves')).toBeTruthy(); expect($('.inspect-panel [data-act^="sw:"]')).toBeTruthy(); const switchTarget = $('.inspect-panel [data-act^="sw:"]'); expect(switchTarget).toBeTruthy(); const switchAction = switchTarget.dataset.act; const switchSlot = Number(switchAction.split(':')[1]); const switchedSpecies = $('.strip .sl-wrap[data-slot="' + switchSlot + '"] .sl').textContent; click('[data-act="' + switchAction + '"]'); if ($('[data-act="skip"]')) click('[data-act="skip"]'); expect($('.strip .sl-wrap[data-slot="' + switchSlot + '"]')).toBeTruthy(); expect($('#log').textContent).toContain(switchedSpecies); click('[data-act="inspect:me-1"]'); expect($('.inspect-panel').textContent).toContain('Habilidad:'); expect($('.inspect-panel').textContent).not.toContain('Habilidad: —'); expect($('.inspect-panel').textContent).toContain('Estadísticas de combate'); expect($('.inspect-panel').textContent).toContain('IVs'); expect($('.inspect-panel').textContent).toContain('EVs'); expect($('.inspect-panel').textContent).toContain('Naturaleza'); click('[data-act="closeinspect"]');
  expect($('[data-act^="peek:"]')).toBeNull(); expect($('.inspect-panel')).toBeNull();
  let g = 0;
  while (!$('[data-act="result"]') && g++ < 1200) {
    if ($('[data-act="skip"]')) { $('[data-act="skip"]').click(); continue; }
    if ($('.forced-pick')) {
      const available = $('.forced-pick .pc:not(.ko)');
      if (available) {
        available.click();
        expect($('.inspect-panel h4').textContent).toContain('Estadísticas');
        expect($('.inspect-panel').textContent).toContain('Movimientos');
        expect($('.inspect-panel [data-act^="sw:"]')).toBeTruthy();
        click($('.inspect-panel [data-act^="sw:"]').getAttribute('data-act').replace(':', ':') && '.inspect-panel [data-act^="sw:"]');
      } else click('[data-act="result"]');
      continue;
    }
    const mv = $('[data-act^="mv:"]:not([disabled])');
    if (mv) { mv.click(); continue; }
    if ($('[data-act^="sw:"]')) { $('[data-act^="sw:"]').click(); continue; }
    click('[data-act="result"]');
  }
  expect($('[data-act="cfg"]')).toBeTruthy(); click('[data-act="cfg"]'); expect($('.cfg').textContent).toContain('Velocidad'); expect($('.audio-settings').textContent).toContain('Gritos Pokémon'); expect($('.audio-settings').textContent).toContain('Música de batalla'); expect($('.audio-settings').textContent).toContain('Efectos de movimientos'); const effectsSlider = $('[data-audio-setting="effectsVolume"]'); effectsSlider.value = '35'; effectsSlider.dispatchEvent(new Event('input', { bubbles: true })); expect(JSON.parse(localStorage.getItem('pwc.settings')).effectsVolume).toBe(35); const crySlider = $('[data-audio-setting="cryVolume"]'); crySlider.value = '55'; crySlider.dispatchEvent(new Event('input', { bubbles: true })); expect(JSON.parse(localStorage.getItem('pwc.settings')).cryVolume).toBe(55); click('[data-act="theme:dark"]'); expect(document.documentElement.dataset.theme).toBe('dark');
  click('[data-act="result"]');
  expect($('.res h1').textContent).toMatch(/Victoria|Derrota/);
  click('[data-act="again"]'); expect($('main').textContent).toContain('Prepara el combate');
});

it('no muestra emblemas ni iniciales como sustituto de sprites ausentes', async () => {
  vi.resetModules();
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.setItem('pwc.save', JSON.stringify({ schemaVersion: 1, profile: { username: 'Test', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' }, wallet: { balance: 0, transactions: [] }, collection: { pokemon: [], avatars: [], music: [] }, progression: { regions: {} }, history: { battles: [] }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }));
  window.scrollTo = () => {};
  await import('../src/main.js');
  document.querySelector('[data-act="go:settings"]').click();
  document.querySelector('[data-act="go:dex"]').click();
  expect(document.querySelector('.dex-row .av .emb')).toBeNull();
  const img = document.querySelector('.dex-row .av img');
  img.dispatchEvent(new Event('error'));
  expect(img.parentElement.classList.contains('img-error')).toBe(true);
  expect(img.parentElement.querySelector('.emb')).toBeNull();
});
