# Reglas oficiales — Pokémon World Challenge

> Documento normativo del diseño del juego. Las reglas aquí recogidas reflejan decisiones aprobadas expresamente por el propietario del proyecto. Si una implementación o documento secundario discrepa, debe corregirse para ajustarse a estas reglas.

## Regla regional: generación de la especie base original

**Estado: OFICIAL · Aprobada el 27/12/2026.**

En cada torneo regional, el jugador y todos los entrenadores rivales solo pueden utilizar Pokémon cuya **especie base original** pertenezca a la generación de ese torneo.

Para determinarlo, se sigue la línea evolutiva hasta la especie base original. No importa que una evolución se introdujera en una generación posterior ni que una forma regional apareciera mucho después.

### Permitidos

- Kanto (Gen 1): Steelix (Onix), Scizor (Scyther), Kingdra (Horsea), Rhyperior (Rhyhorn), Marowak de Alola (Marowak), Persian de Alola (Meowth), Arcanine de Hisui (Growlithe), Tauros de Paldea (Tauros), Espeon/Umbreon/Sylveon (Eevee).
- Johto (Gen 2): Corsola de Galar (Corsola), Typhlosion de Hisui (Cyndaquil), Overqwil (Qwilfish).

### Excluidos

- Kanto: Lucario, Garchomp y Zoroark, porque sus especies base debutaron en generaciones posteriores.
- Johto: Mr. Mime de Galar, porque Mr. Mime es una especie base de Gen 1.

### Dónde se aplica

Sin excepciones, la misma comprobación se aplica a:
1. Los seis Pokémon regalados al iniciar una región.
2. La selección y los cambios de equipo antes de iniciar el torneo.
3. Los Pokémon comprados o incorporados a la colección cuando se usan en una región.
4. Los equipos de todos los líderes, Alto Mando y campeón.
5. La validación del equipo al guardarlo y justo antes de iniciar el combate.

Las formas regionales y evoluciones posteriores heredan la elegibilidad de su especie base original. Una forma regional no cambia la generación de origen de la especie.

### Precedencia

Esta regla sustituye el criterio anterior de «generación de debut del Pokémon/forma». Si hay discrepancias entre código, datos, documentación o decisiones anteriores, prevalece esta regla oficial.

**Implementación:** PR [#63](https://github.com/glmmlh4ck/pokemon-world-challenge/pull/63).
