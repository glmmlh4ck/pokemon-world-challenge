# Pokémon World Challenge · v0.1

## Jugar sin instalar nada
Abre el archivo **`jugar.html`** con doble clic (Chrome, Edge, Firefox o Safari). Funciona sin internet.

## Modificar o seguir desarrollando (solo si lo necesitas)
1. Instala Node.js (versión LTS) desde https://nodejs.org
2. En la carpeta del proyecto: `npm install` y después `npm run dev`
3. Pruebas automáticas: `npm test` · Regenerar `jugar.html`: `npm run build:single` (sale en `dist/index.html`)

## Sprites (imágenes)
Colócalos en `public/sprites/` (cada subcarpeta tiene un `LEEME.txt` con los nombres): `pokemon` (frente), `pokemon-back` (espalda), `minis`, `items` y `trainers`.
`jugar.html` debe quedarse en la raíz del proyecto, junto a la carpeta `public`. Para ver cuántos sprites detecta: pie de página → **Comprobar sprites**.

## Documentación
- `docs/REGLAS_OFICIALES.md`: reglas oficiales del juego aprobadas por el propietario.
- `ARCHITECTURE.md`: arquitectura y registro técnico de decisiones.
- `docs/AUDITORIA.md`: auditoría del repositorio original.
