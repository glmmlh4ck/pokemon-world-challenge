# Animaciones de movimientos de Pokémon Showdown

Pokémon World Challenge utiliza las definiciones de coreografía de movimientos de
`smogon/pokemon-showdown-client`.

Fuentes:
- `play.pokemonshowdown.com/src/battle-animations-moves.ts`: CC0-1.0.
- `play.pokemonshowdown.com/src/battle-animations.ts`: el motor de animación se declara MIT y sus recursos de `fx/` se declaran CC0, con excepciones expresas.

La adaptación de este proyecto contiene un renderer propio que ejecuta las coreografías
sobre el campo de batalla existente. No incorpora el cliente completo de Showdown ni
su motor de combate.

No se deben distribuir desde este proyecto estos recursos excluidos de la licencia CC0
de la carpeta `fx/`: `icicle.png`, `lightning.png`, `bone.png`, `rocks.png`,
`rock1.png` y `rock2.png`. El renderer los omite. Los sprites Pokémon y fondos
externos tienen sus propios derechos y no quedan cubiertos por esta licencia.


## Recursos gráficos incluidos localmente

Se han descargado al repositorio 52 imágenes PNG referenciadas por las coreografías:
`public/animations/showdown/fx/`.

El renderer las carga desde `BASE_URL + animations/showdown/fx/`, por lo que GitHub Pages
ya no necesita solicitar estos efectos a `play.pokemonshowdown.com`.

La nota de licencia de `battle-animations.ts` declara CC0 para la mayoría de los archivos
de `fx/`, con excepciones. No se han copiado `icicle.png`, `lightning.png`,
`bone.png`, `rocks.png`, `rock1.png` ni `rock2.png`. El archivo
`icicle-pink.png` sí está incluido porque no aparece entre las excepciones expresas.
