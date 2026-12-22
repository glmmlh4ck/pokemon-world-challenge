# Catálogo de música de combate

El catálogo de primera fase se define en `src/services/battle-music.js`.

## Procedencia

- 19 pistas OGG se reproducen desde el directorio público de audio de Pokémon Showdown: https://play.pokemonshowdown.com/audio/
- Una pista local (`public/audio/battle_music_01-loop.ogg`) funciona como opción general y como respaldo si el servidor externo no está disponible.
- Las pistas externas no se descargan ni se copian al repositorio.

## Asignación

En esta fase, los campeones y entrenadores conocidos reciben temas genéricos de entrenador/rival de su generación o región cuando Showdown dispone de ellos. Esto no significa que la pista sea el tema individual del personaje. Los entrenadores sin una asignación concreta usan el tema local.

## Derechos y publicación

Los temas musicales pertenecen a sus respectivos titulares. La disponibilidad pública en el servidor de Showdown no concede por sí sola una licencia de redistribución o de uso en otros proyectos. Antes de publicar esta integración en una web pública, hay que comprobar las condiciones aplicables y obtener los permisos necesarios. Si no se pueden confirmar, se debe sustituir la fuente externa por música original o con licencia compatible.
