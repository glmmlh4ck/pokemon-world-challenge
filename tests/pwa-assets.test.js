import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';

it('declara el icono Poké Ball para instalar la web en la pantalla de inicio', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
  const icon = readFileSync(new URL('../public/pwc-icon-192.png', import.meta.url));

  expect(html).toContain('rel="apple-touch-icon"');
  expect(html).toContain('sizes="192x192"');
  expect(html).toContain('/pokemon-world-challenge/pwc-icon-192.png?v=3');
  expect(html).toContain('rel="manifest"');
  expect(html).toContain('pwc-icon-192.png');
  expect(manifest.name).toBe('Pokémon World Challenge');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons).toContainEqual(expect.objectContaining({
    src: '/pokemon-world-challenge/pwc-icon-192.png?v=3',
    sizes: '192x192',
    type: 'image/png',
  }));
  expect(icon.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(icon.readUInt32BE(16)).toBe(192);
  expect(icon.readUInt32BE(20)).toBe(192);
});
