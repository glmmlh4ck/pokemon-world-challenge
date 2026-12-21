# Pokémon World Challenge · Informe de auditoría del repositorio original

| | |
|---|---|
| **Repositorio auditado** | `Renclot/reto-cintia` (rama `main`) · web: `renclot.github.io/reto-cintia` |
| **Fecha del informe** | 20/12/2026 |
| **Estado** | **Borrador para revisión. No se ha creado ni modificado ningún fichero de implementación.** |
| **Método** | Clon del repositorio en un sandbox de solo lectura, lectura del código, ejecución de scripts de comprobación (descartables, fuera del proyecto) y consulta de documentación de `@pkmn/*`. |

> **Cómo leer este informe.** Cada afirmación lleva un nivel de confianza:
> ✅ **Verificado** (leído en el código o ejecutado) · 🔶 **Inferido** (deducido de nombres, comentarios o contexto) · ❌ **No verificado** (no he podido comprobarlo; no debe darse por cierto).
> La sección 9 lista las decisiones técnicas propuestas, cada una con **«Qué revisar»**, pensada para que un revisor externo busque errores antes de empezar a programar.

---

## 0. Resumen ejecutivo

1. El repositorio **no es una plataforma de combates**. Es un **reto diario de un solo entrenador (Cintia, Pokémon Platino, 4.ª generación)** con ranking, cuentas, tienda estética, logros y ligas entre amigos. ✅
2. Tiene **tres vías de juego**: (a) un *combate rápido* en el navegador con `@pkmn/sim` en reglas de 4.ª gen, sin ROM; (b) un emulador en el navegador (EmulatorJS + DeSmuME) con la ROM del jugador; (c) un lanzador de Windows con melonDS. Solo la (a) nos interesa. ✅
3. **El motor de combate es Pokémon Showdown** (`@pkmn/sim` 0.11.3, MIT), empaquetado en `motor.mjs` sin los datos que el combate no usa. Esto valida nuestra elección de motor. ✅
4. Es **código JavaScript plano con 18 `<script>` cargados en orden y ~505 declaraciones globales**, sin módulos, sin build, sin tests y sin tipos. No es una base sobre la que construir. ✅
5. Lo reutilizable son **ideas y algoritmos**, no código: repetición determinista por semilla, IA heurística de daño/duelo/cambios, dificultad como perfil de parámetros y traducción del protocolo de combate. 🔶
6. El repositorio **no incluye fichero de licencia** ✅. **Actualización 20/12/2026:** el propietario del proyecto indica que lo considera código abierto y que el uso será personal, por lo que **se autoriza copiar y adaptar su código** (Q-01 resuelta). Esa afirmación es del propietario y no la he podido comprobar; si el proyecto se publica o distribuye, conviene tener una licencia o permiso por escrito. Esto **no cubre** los gráficos ni los sonidos de Nintendo (ver D-11).
7. **El backend (ranking, cuentas, ligas) es un Cloudflare Worker que no está en el repositorio.** No hay nada que reutilizar ahí, y su contrato de API no está documentado. ✅
8. Hay **riesgos jurídicos de assets**: sprites de Platino enlazados desde el repositorio de PokéAPI, gráficos extraídos de la ROM y sonidos de origen no verificado. ✅/❌
9. Para Pokémon World Challenge, **lo que falta construir es mucho**: catálogo de entrenadores fieles (el mayor trabajo manual), IA por niveles, mecánicas por generación, generador de equipos aleatorios y toda la interfaz modular.

---

## 1. Alcance, método y correcciones a mis afirmaciones anteriores

### 1.1 Qué se auditó

- Clon completo del repositorio. Lectura de: `README.md`, `config.js`, `version.json`, `.github/` (workflow y script Python), cabeceras de los 20 ficheros JS, `rapido.js` **completo** (motor y IA), `datos.js`, `rapido_nombres.js`, `aleatorio4.js`, `hoy.json`, `dias/*`, listado del `.zip`.
- `motor.mjs` (aportado por el propietario del proyecto): cargado en Node y sometido a 135 combates 6v6 (ver Anexo A).
- Documentación de `@pkmn/sim`, `@pkmn/dex`, `@pkmn/randoms` y pruebas propias de mecánicas por generación (Anexo A).

### 1.2 Qué **no** se auditó en profundidad (❌)

- `app.js` (810 líneas): solo cabecera y lista de funciones. `rapido_ui.js` (941 líneas): solo funciones y tipos de evento traducidos. `club.js`, `cuenta.js`, `ligas.js`, `presumir.js`, `movil.js`, `emu.js`, `volver.js`: solo cabeceras.
- El **servidor** (Cloudflare Worker): no está en el repositorio.
- Los scripts de extracción de la ROM (`web_datos.py`, `web_rapido.py`, `graficos/sacar.py`, `web_diario.py`, `web_sync.py`): los comentarios los mencionan, **no están en el repositorio**.
- El contenido del lanzador de Windows más allá del listado del `.zip`.
- El origen y la licencia de los ficheros de `son/` y `img/` (salvo lo que dicen los nombres de carpeta).

### 1.3 Correcciones a lo que dije en turnos anteriores

| Dije | Realidad verificada |
|---|---|
| «Hay dos vías de juego» | Son **tres**: combate rápido sin ROM, emulador en navegador con ROM, lanzador de Windows. |
| «No sé qué es `motor.mjs`; podría ser el motor» | ✅ Es `@pkmn/sim` 0.11.3 recortado. |
| «No sé cómo funcionan ranking y cuentas» | ✅ Un Cloudflare Worker externo (`reto-cintia-cuentas.renclot.workers.dev`), fuera del repositorio. |
| «Casi no hay código reutilizable» | Sigue siendo cierto para el **código**, pero hay **más valor en ideas** de lo que indiqué (sección 6). |
| «La web reutiliza el emulador» | El emulador es una vía aparte (b/c); el combate rápido no lo usa. |

---

## 2. Tecnologías y dependencias

### 2.1 Pila del repositorio original

| Capa | Tecnología | Detalle | Confianza |
|---|---|---|---|
| Front-end | HTML + CSS + JavaScript plano | Sin framework, sin bundler, sin `package.json`. 18 `<script>` cargados en orden en `index.html`, con *cache busting* manual (`?v=1232c`). | ✅ |
| Motor de combate | `@pkmn/sim` **0.11.3** (MIT) | Empaquetado con esbuild en `motor.mjs` (2,0 MB), sin *learnsets*, legalidad, datos de Pokémon GO ni descripciones. Se carga con `import()` dinámico; **reserva en `esm.sh`** si falla. | ✅ |
| Tipografía | Google Fonts (Archivo) | Carga desde CDN externo. | ✅ |
| Sprites | Repositorio PokéAPI/sprites (`generation-iv/platinum`) | **Enlace directo** a `raw.githubusercontent.com`, no copia local. | ✅ |
| Emulador (vías b/c) | EmulatorJS + DeSmuME 2015 (GPL) desde `cdn.emulatorjs.org`; melonDS en el lanzador | Fuera de nuestro alcance. | 🔶 (por comentario en `emu.js`) y ✅ (`melonDS.exe` en el `.zip`) |
| Analítica | GoatCounter (sin cookies) | Contador de visitas y de botones (`clics.js`). | ✅ |
| Backend | Cloudflare Worker | Endpoints vistos: `/ranking`, `/apuntar`, `/formulario`, `/hoja.csv`; cuentas y ligas por comentarios. **No está en el repositorio.** | ✅ (URLs) / ❌ (contrato) |
| Automatización | GitHub Actions (cron) + Python 3 | `equipo_diario.yml` lanza 7 veces al día `equipo_diario.py`, que sortea el equipo, escribe `.sav`, `hoy.json` e `indice.json` y hace *commit*. | ✅ |
| Hosting | GitHub Pages | Despliegue por *push* y por llamada a la API de Pages. | ✅ |
| Navegador (requisitos) | `import()` dinámico, `<dialog>`, `crypto.subtle`, IndexedDB | Si faltan `<dialog>` o `crypto.subtle`, `cuenta.js` desactiva las cuentas. IndexedDB lo usa la vía con ROM. | ✅ |

### 2.2 Lo que **no** tiene

Sin `package.json`, sin bundler, sin TypeScript, sin linter, sin formateador, sin tests, sin `.gitignore`, **sin LICENSE**, sin CI de calidad. ✅

### 2.3 Peso del repositorio

78 MB el árbol de trabajo. De ellos: `RetoCintia.zip` 29 MB (binarios de Windows), `son/` 4,7 MB, `dias/` 3,2 MB, `motor.mjs` 2,0 MB, `.sav` 2 × 512 KB. ✅

---

## 3. Estructura de archivos

```
reto-cintia/
├─ index.html (25 KB)  reto.html  liga.html  emu.html  privacidad.html
├─ estilo.css  rapido.css
├─ config.js                 URL del servidor y analítica
├─ app.js (810 líneas)       ranking, cuentas, día/equipo, PARCHE BPS, lectura de .sav (vías ROM)
├─ rapido.js (268)           ★ motor + IA de Cintia + Restaurar Todo + repetición
├─ rapido_ui.js (941)        ★ pantalla del combate, textos, resumen, guardado
├─ rapido_nombres.js         ★ nombres ES (ataques/habilidades/Pokémon) + equipo de Cintia
├─ rapido_textos.js (180)    descripciones cortas de objetos, habilidades y ataques
├─ aleatorio4.js             sets de @pkmn/randoms gen4 (267 especies, 972 sets)
├─ datos.js (392 KB)         493 Pokémon «de Platino» como blobs cifrados de la ROM
├─ motor.mjs (2,0 MB)        @pkmn/sim 0.11.3 recortado
├─ club.js  cuenta.js  ligas.js  presumir.js  carta.js  victoria.js  volver.js
├─ movil.js  emu.js          vías con ROM / emulador
├─ sonido.js  clics.js  platino_alturas.js
├─ hoy.json  hoy_*.sav  cintia_tope.bps  dias/(indice.json, ranking.json 3,3 MB)
├─ RetoCintia.zip            lanzador de Windows (melonDS + Python congelado)
├─ img/ (1,8 MB)  son/ (4,7 MB)
└─ .github/ (workflows/equipo_diario.yml, equipo_diario.py, nivel60.json, automatico.json)
```
★ = núcleo relevante para Pokémon World Challenge. ✅

**Acoplamiento entre ficheros (verificado):** los módulos comparten variables **globales**. Al intentar cargar `aleatorio4.js` aislado falló por depender de `NOMBRES_ES` y `OBJ_ES`, definidos en otros dos ficheros. El orden de los `<script>` es parte del contrato. Hay ~505 declaraciones de nivel superior. ✅

---

## 4. Funcionamiento del sistema de combates (vía «combate rápido»)

### 4.1 Flujo (✅ leído en `rapido.js`)

1. **Carga del motor** (`cargarMotor`): `import("./motor.mjs")`, con reserva `esm.sh/@pkmn/sim@0.11.3`.
2. **Creación** (`crearCombate`): `new SIM.Battle({ formatid: "gen4customgame", seed })`. Dos jugadores: «Tú» y «Cintia». Se omite la vista previa de equipos (`makeChoices("default","default")`). Se restablecen los PP al valor base (sin Más PP, como en la partida).
3. **Equipo del jugador**: viene de la partida del día (blobs cifrados de la ROM, descifrados en el navegador con `leerPK4`) o de un set de Showdown ya hecho (modos Aleatorio y Llorón). La función `aSet` traduce índices numéricos de la ROM a nombres de Showdown mediante tablas.
4. **Turno** (`jugarTurno`): Cintia elige **antes** que el jugador (`turnoDeCintia`), luego `b.choose("p1", jugada)`. Si el jugador tumba a un Pokémon, Cintia saca al siguiente sin dejarle cambiar.
5. **Lectura de resultados** (`novedades`): lee `b.log` y lo trocea por `|`. La interfaz (`rapido_ui.js`) traduce **46 tipos de línea del protocolo** de Showdown a texto en español.
6. **Resumen** (`resumenCombate`): reconstruye desde el log cuántos tumbó cada uno y quién hizo más daño.

### 4.2 Repetición determinista (✅, idea muy valiosa)

No se serializa el motor: se guarda la **semilla inicial + la lista de jugadas** y se **rejuega entero** (milésimas de segundo). Una **huella** (PS, estado, PP, turno, semilla del PRNG, restaurar) comprueba que el resultado es idéntico; si no coincide (p. ej. cambió el motor), el combate guardado se descarta. Sirve para reanudar, para compartir retos y para verificar.

### 4.3 La IA de Cintia (✅ `decideCintia`, `duelo`, `cambioDeCintia`, `dano`)

Heurística pura, sin búsqueda en árbol:
- **Daño esperado** de cada ataque con la fórmula de 4.ª gen (nivel, ataque/defensa efectivos, quemadura, pantallas, clima, Vidasfera, Cinta Experto, STAB, inmunidades por habilidad en una tabla de 6, multigolpe, tipo).
- **Puntuación** por ataque: porcentaje de la vida rival × precisión; bonus si remata; bonus por prioridad si es más lenta; penalizaciones por recarga; reglas ad hoc para Tóxico, Rayo Confuso, Mirada.
- **Cambios** (`lista`): evalúa «duelos» 1 contra 1 con `duelo()` y cambia si el de atrás gana claramente.
- **Objetos del entrenador**: Restaurar Todo (4 en modo tope, 2 en normal, 0 en llorón) con reglas copiadas del juego.
- **Dificultad** como perfil: `{ cintia: tope|normal, restaurar, ruido, lista, nivel }`. `ruido` multiplica la nota de cada ataque por `1 ± ruido`.

**Dos hallazgos críticos:**
- **La IA ve información oculta.** `mejorDano(b, yo, p)` lee los movimientos y PP reales del jugador (`yo.moveSlots`, líneas 157 y 178). No es una IA «justa».
- **Está atada a su caso:** `b.sides[0]` es siempre el jugador y `b.sides[1]` siempre Cintia, formato individual, fórmula de daño de Gen 4, sin críticos, y sin gimmicks.

### 4.4 Parches al motor (*monkey-patching*) (✅, tres puntos)

| Parche | Para qué | Riesgo |
|---|---|---|
| `b.runEvent = …` (`conRestaurar`) | Inyectar el evento «Restaurar Todo» como acción de entrenador | Depende del funcionamiento interno de `runEvent` |
| `b.chainModify = …` (`conHabilidades`) | Anunciar en pantalla qué habilidades cambian el daño | Depende de `effect`, `effectState`, `event` internos |
| `ella.choice.actions = [...]` (`restaurarTodo`) | Colar una acción de tipo `event` en la elección | Escribe en estructura interna del lado |

Cualquier actualización de `@pkmn/sim` puede romperlos sin avisar. El propio autor protege los combates guardados con la huella.

### 4.5 Qué NO hace el sistema actual

Solo Gen 4, solo un entrenador, solo individual, sin gimmicks, sin vista previa de equipos, sin cinco niveles de IA, sin equipos por entrenador (la lista de Cintia está fija en el código), sin selección de entrenador.

---

## 5. Datos y equipos de entrenadores

| Dato | Formato | Observaciones | Conf. |
|---|---|---|---|
| **Equipo de Cintia** (`NOMBRES_ES.cintia.tope` / `.normal`) | Objetos con **índices numéricos de la ROM**: `{especie, nivel, iv[6], nat, hab, sexo, objeto, ataques[4]}` | Dos variantes: *normal* (Nv 58–62, fiel al juego) y *tope* (Nv 80–84, con objetos). Los índices (ataque, habilidad, objeto) son internos de la ROM y **no** son los IDs de Showdown. | ✅ |
| **Tablas de nombres ES** | Arrays indexados | 468 ataques, 124 habilidades, 494 Pokémon, 17 objetos. **Solo Gen 4.** | ✅ |
| **`datos.js`** | 493 entradas `{n, t, b, "80":[blob…]}` | Los blobs son Pokémon **cifrados en formato de la ROM de DS**. Inutilizables fuera de ese contexto. | ✅ |
| **Equipo diario** | `hoy.json`, `dias/indice.json`, `.sav` | Sorteo de 6 Pokémon con estadísticas base entre 420 y 580, sin repetir los de los últimos 20 días; escrito en un `.sav` con CRC. | ✅ |
| **Sets aleatorios** (`aleatorio4.js`) | Formato compacto `[num,[[forma,nivel,[[hab,obj,[ataques],nat,evs,ivs]]]]]` | Instantánea de `@pkmn/randoms` gen4: **267 especies, 296 formas, 972 sets**. | ✅ |
| **Ranking** (`dias/ranking.json`) | JSON de 3,3 MB **dentro del repositorio** | Contiene apodos de jugadores (con sufijo hexadecimal), algunos ofensivos. Crece con el uso. | ✅ |

**Conclusión sobre fidelidad:** el repositorio demuestra un patrón valioso (equipo **canónico** + variante **reforzada**), pero sus datos están en un formato ligado a la ROM de Platino, extraído con scripts que **no** están en el repositorio. **No existe un procedimiento reutilizable para obtener equipos de otros entrenadores.** El origen de datos para el catálogo es un problema abierto (decisión D-06 y pregunta Q-02).

---

## 6. Qué podemos reutilizar

Clasificación: **Concepto/algoritmo** (reimplementar con código propio, sin riesgo de licencia) frente a **Código** (solo con permiso escrito del autor).

| # | Elemento | Tipo | Aprovechamiento propuesto |
|---|---|---|---|
| U-01 | Repetición determinista: semilla + jugadas + huella | Concepto | Adoptar tal cual en el motor. Guardar también la versión del motor en cada repetición. |
| U-02 | Perfil de dificultad como parámetros (nivel, ruido, «lista», objetos) | Concepto | Generalizar a 5 niveles con parámetros de IA **y** de equipo. |
| U-03 | Heurística de daño, duelo 1v1 y cambios | Algoritmo | Base del nivel intermedio de IA, reescrita como módulo genérico (cualquier lado, gen y entrenador). |
| U-04 | Equipo canónico + variante reforzada | Concepto | Esquema de entrenador con `canon` y `variants`. |
| U-05 | Lista de 46 eventos del protocolo que la UI traduce | Concepto | Checklist de cobertura para un traductor puro y con i18n. |
| U-06 | Carga perezosa del motor con reserva | Concepto | Mantener la carga perezosa; **evitar la reserva en CDN** (cadena de suministro). |
| U-07 | Sets de `@pkmn/randoms` precompilados en formato compacto | Concepto | Generalizar a un script de build por generación. |
| U-08 | Reto diario por semilla/fecha, ranking semanal, ligas, club/logros | Producto | Fases posteriores. Requieren backend propio. |
| U-09 | Interruptores de música y sonido por separado | Detalle de UX | Adoptar. |
| U-10 | Detección de navegadores integrados (Instagram, TikTok) | Detalle de compatibilidad | Tener en cuenta: tienen almacenamiento aparte. |

### 6.1 Código candidato a copiar (autorizado por el propietario, a partir de la aprobación del análisis)

Copiar no significa pegar: casi todo está acoplado a globales, a Gen 4 o a Cintia, y hay que adaptarlo a las capas de ARCHITECTURE.md.

| Origen (original) | Destino | Adaptación necesaria |
|---|---|---|
| `rapido.js`: `crearCombate`, `rehacerCombate`, `huella` | `engine/` (combate y repetición) | Parametrizar la generación y el formato; guardar la versión del motor; quitar `sides[0]/[1]` fijos. |
| `rapido.js`: `dano`, `mejorDano`, `duelo`, `cambioDeCintia`, `decideCintia` | `ai/` (base del nivel 3) | Generalizar a cualquier lado y entrenador. **Quitar la lectura de movimientos ocultos** (D-08) y la tabla `INMUNE` de 6 habilidades. |
| `rapido.js`: `conRestaurar`, `restaurarTodo` | `engine/adapters/trainerItems` | Aislar en un único fichero (D-04); añadir tests canario. |
| `rapido.js`: `novedades`, `resumenCombate` | `engine/events` | Convertir en funciones puras. |
| `rapido_ui.js`: `efecto`, `frase` (traducción de 46 eventos) | `ui/battleLog` + `i18n/es` | Separar el texto (i18n) del DOM. |
| `rapido_textos.js` (descripciones ES de objetos, habilidades, ataques) | `i18n/es` | Solo Gen 4: ampliar al resto de generaciones. |
| `rapido_nombres.js` (nombres ES) | semilla de `i18n/es` | Solo Gen 4. |
| `rapido_nombres.js`: equipo de Cintia (`tope`, `normal`) | `data/trainers/cintia.json` | Convertir índices numéricos de la ROM a IDs de Showdown usando las propias tablas de nombres. |
| `aleatorio4.js` (267 especies, 972 sets) | referencia para el generador de sets | Sustituir por un script de build por generación (D-09). |
| `sonido.js`, `carta.js`, `clics.js`, `volver.js`, `club.js`, `presumir.js`, `ligas.js` | Fases posteriores | Dependen de backend y de producto. |

**No se copia** (específico de ROM y emulador): lectura/escritura de `.sav` y parches BPS en `app.js`, `emu.js`, `movil.js`, `datos.js`, `platino_alturas.js`, `victoria.js`, `.github/equipo_diario.py`, `RetoCintia.zip`.

**Motor:** `motor.mjs` es `@pkmn/sim` (MIT). Aun así recomiendo generar nuestro propio recorte con un script reproducible, en lugar de versionar un binario de 2 MB.

---

## 7. Qué conviene sustituir o desarrollar de nuevo

| # | Elemento actual | Problema | Sustituto |
|---|---|---|---|
| S-01 | Scripts globales en orden | Acoplamiento, sin aislamiento, 505 globales | Módulos ES con Vite |
| S-02 | IDs numéricos de la ROM | Solo Gen 4, ligados a la ROM | IDs de Showdown (cadenas) con validación contra el dex |
| S-03 | Equipo de Cintia en el código | Añadir un entrenador exige tocar código | Catálogo declarativo de entrenadores (JSON validado) |
| S-04 | IA acoplada a `sides[1]`, Gen 4, individual | No generaliza | Interfaz de IA con perfiles; entrada = vista **sin información oculta** |
| S-05 | *Monkey-patching* del motor | Se rompe al actualizar | Adaptador único y aislado con tests canario; evaluar alternativas (D-04) |
| S-06 | Lógica + DOM + red + almacenamiento en `rapido_ui.js` | No testeable | Separación estado / vista / servicios |
| S-07 | Textos en español embebidos | Sin i18n | Capa de i18n desde el inicio |
| S-08 | Sin tests | Cualquier cambio es a ciegas | Vitest + tests de contrato del motor + validación de datos |
| S-09 | Equipo del jugador desde `.sav` cifrado | Específico de la ROM | Generador aleatorio por generación (decisión del propietario) |
| S-10 | Backend externo no versionado | Sin contrato, sin reutilización | Interfaz `services/leaderboard` con implementación local primero |
| S-11 | `ranking.json` con apodos en el repo | Privacidad y crecimiento | Nunca datos de usuarios en el repositorio |
| S-12 | Sprites enlazados de PokéAPI, assets de ROM | Jurídico y de disponibilidad | Estrategia de assets propia (D-11) |

---

## 8. Limitaciones técnicas y problemas de compatibilidad

### 8.1 Del repositorio original

| ID | Hallazgo | Impacto |
|---|---|---|
| L-01 | Tres parches a internos del motor (§4.4) | Rotura silenciosa al actualizar `@pkmn/sim` |
| L-02 | La IA lee información oculta del jugador (§4.3) | Sensación de trampa; incompatible con niveles «justos» |
| L-03 | Combates guardados invalidados si cambia el motor | Hay que versionar el motor en cada repetición |
| L-04 | Orden de carga como contrato implícito | Cambios frágiles |
| L-05 | Sin tests ni tipos | Regresiones invisibles |
| L-06 | `rapido_ui.js` mezcla todo (941 líneas) | Difícil de portar |
| L-07 | Datos del jugador cifrados de la ROM | No portables |
| L-08 | Backend no versionado | Sin contrato conocido |
| L-09 | Sin licencia | No se puede copiar código |
| L-10 | Hotlinking de sprites y fuentes | Disponibilidad y privacidad (IP de los usuarios) |

### 8.2 De Pokémon Showdown (pruebas propias, Anexo A) ✅

| ID | Hallazgo |
|---|---|
| L-11 | Cada mod de generación solo contiene los Pokémon de esa generación. «Todos los Pokémon» solo existe en Gen 9. |
| L-12 | **Dinamax no existe en Gen 9** y el motor **ignora en silencio** la orden `dynamax` (no da error). |
| L-13 | Gen 9 acepta en `customgame` Mega (incluidas Megas de Legends Z-A como Clefable) y movimientos Z. |
| L-14 | `@pkmn/randoms` tiene un pool **curado**: en Gen 4 aparecieron 295 formas de 493 especies base; en Gen 9, 540 de 733. |
| L-15 | Eviolite solo existe desde Gen 5. Clefairy no apareció en ninguno de los 3.000 equipos de prueba. |
| L-16 | `@pkmn/sim` solo cubre Gen 1–9; sin Stadium, Let's Go ni mods especiales. |
| L-17 | El simulador no incluye IA estratégica (solo `RandomPlayerAI`) ni datos de entrenadores. |
| L-18 | Peso del simulador completo: 6,3 MB minificado (1,0 MB gzip). El recorte del original lo deja en ~2,0 MB. |
| L-19 | `@pkmn/sim` es un extracto generado de Showdown y puede ir por detrás de él. |

### 8.3 Sin verificar (para la fase 0) ❌

Mega y Tera en el mismo bando; habilidades nuevas de Z-A (Mega Sol, Dragonize); Mega Z de Legends Z-A en combate; transformación de movimientos Gigantamax; rendimiento de una IA con búsqueda en navegador; contenido de `@pkmn/img` y licencias de sus sprites.

---

## 9. Decisiones técnicas propuestas (para revisión)

> Todas están en estado **Propuesta**. Ninguna está aprobada. «Qué revisar» indica dónde creo que podría estar el error.

**D-01 · Pila base.** HTML + CSS + JavaScript con módulos ES, empaquetado con **Vite**, sin framework. Pruebas con **Vitest**.
*Alternativas:* un framework ligero (Svelte, Preact).
*Qué revisar:* la UI de combate es muy dinámica (barras de PS, animaciones, menús). Sin framework, el estado y el DOM pueden volverse caóticos; el propietario ya eligió «HTML, CSS y JavaScript», pero conviene confirmar que no se arrepentirá.

**D-02 · Motor.** `@pkmn/sim` con la versión **fijada exacta**; el resto de `@pkmn/*` a la misma versión. Aislado tras una interfaz propia (`engine/`). Nadie más importa `@pkmn/sim` directamente.
*Qué revisar:* si Showdown evoluciona más rápido que `@pkmn/sim`, ¿vendoring de `smogon/pokemon-showdown`? La documentación de `@pkmn/sim` lo sugiere si se necesita el simulador completo.

**D-03 · ~~Una generación = un mod = una mecánica.~~ SUSTITUIDA el 20/12/2026 por la base única Gen 9 (ver §12, D-16).** Cada entrenador declara su generación; el combate usa `genNcustomgame`. El gimmick se activa por un registro de «reglas por generación». **Fase 1: sin gimmicks.**
*Qué revisar:* los entrenadores de la anime, películas o juegos con mecánicas fuera de su generación (p. ej. Megas en Gen 9 por Legends Z-A y Champions). Fidelidad al personaje frente a fidelidad a la generación: hay que decidir cuál manda.

**D-04 · Acciones de entrenador (objetos como Restaurar Todo).** Se encapsulan en **un único adaptador** (`engine/adapters/trainerItems`), con tests que fallen al actualizar el motor. No se parchea fuera de ese fichero.
*Qué revisar:* ¿existe una forma soportada de hacerlo sin tocar internos? ❌ No verificado. Si no existe, el adaptador es una deuda técnica asumida conscientemente.

**D-05 · Repetición determinista** (semilla + acciones + huella + **versión del motor**).
*Qué revisar:* ¿garantiza `@pkmn/sim` el mismo resultado entre versiones menores? No debe asumirse; por eso se guarda la versión.

**D-06 · Catálogo de entrenadores declarativo.** Un fichero JSON por entrenador, validado con esquema y contra el dex en CI. Campos mínimos: `id`, `nombre`, `región`, `juegos`, `generación`, `clase`, `equipos: { canon, variantes }`, `inventario`, `perfilIA`, `fuentes` (obligatorio) y `verificado`. **Añadir un entrenador = añadir un JSON, sin tocar el motor.**
*Qué revisar:* ¿de dónde sale cada equipo? Sin una fuente fiable, «fieles a cada personaje» no es alcanzable. Candidatos (❌ sin verificar): proyectos de desensamblado de los juegos, Bulbapedia, Serebii. Ver Q-02.

**D-07 · Cinco niveles de dificultad = perfil de IA + perfil de equipo.** El nivel **no** altera la RNG ni da ventajas ocultas.

| Nivel | IA (propuesta) | Equipo |
|---|---|---|
| 1 | Movimiento legal aleatorio | Canon, nivel base |
| 2 | Mayor daño inmediato | Canon |
| 3 | Heurística (daño, duelo, cambios, ruido) | Canon + objetos |
| 4 | Heurística + 1-2 turnos de búsqueda con `@smogon/calc` | Variante reforzada |
| 5 | Búsqueda más profunda con simulación de clones | Variante máxima |

*Qué revisar:* el coste de CPU del nivel 5 en móviles; la regla de información (D-08).

**D-08 · La IA solo ve información pública** (lo que vería un jugador humano), salvo un indicador explícito y visible de «IA con información completa» opcional en el nivel máximo.
*Qué revisar:* la IA del juego original ve más de lo que parece; «fiel» podría significar «con ventaja». Decisión de producto.

**D-09 · Equipo del jugador aleatorio** (decidido por el propietario; **simplificada por §12**: un solo pool Gen 9 y excepciones de Eviolite válidas para todos los entrenadores): solo evoluciones finales, más una **lista curada de excepciones de Eviolite desde Gen 5**. Pool por generación y sets generados en **tiempo de build**; los sets de `@pkmn/randoms` donde existan y un generador propio de reserva a partir de los *learnsets* de `@pkmn/dex`.
*Qué revisar:* la calidad de los sets de reserva (movimientos aleatorios válidos pero poco coherentes); y que el jugador use el pool de la generación del entrenador.

**D-10 · Capas:** `ui/` (vista), `game/` (reglas de partida), `engine/` (Showdown), `ai/` (decisión), `data/` (entrenadores), `services/` (Pokédex, sprites, ranking). Dependencias solo hacia abajo; `data/` no importa código.
*Qué revisar:* que `ai/` dependa de `engine/` solo mediante una **vista inmutable del estado**, no del objeto `Battle`.

**D-11 · Assets.** Autoalojados, sin *hotlinking*, con marcadores de posición si no hay licencia clara. Aviso de proyecto de fans sin relación con Nintendo, Game Freak ni The Pokémon Company.
*Qué revisar:* esto es una decisión jurídica del propietario; yo **no soy abogado** y no puedo garantizar que ninguna fuente de sprites esté libre de derechos.

**D-12 · i18n desde el primer día** (español primero, estructura lista para otros idiomas). Nombres localizados generados en build (fuente: ❌ por verificar, p. ej. PokéAPI).

**D-13 · Backend fuera de alcance al inicio.** Interfaz `services/leaderboard` con implementación local. Nunca datos de usuarios en el repositorio.

**D-14 · Web Worker.** Ejecutar el motor y la IA fuera del hilo principal **solo si** el nivel 4-5 lo necesita (medir antes). El original no lo usa y funciona.
*Qué revisar:* es una hipótesis mía; **no** debe implementarse sin medir.

**D-15 · Licencia y reutilización.** El propietario autoriza copiar y adaptar código del original para uso personal (Q-01 resuelta). Se mantienen los avisos de terceros (`@pkmn/*`, MIT) y se anota el origen de cada fragmento copiado en un comentario de cabecera. Si el proyecto se publica o distribuye, hay que obtener licencia o permiso por escrito del autor, y el proyecto necesitará su propia licencia.
*Qué revisar:* la autorización es verbal del propietario y el repositorio no incluye licencia; es un riesgo asumido, no una garantía.

---

## 10. Preguntas abiertas para el propietario del proyecto

| ID | Pregunta | Por qué importa |
|---|---|---|
| Q-01 | ~~¿Permiso del autor?~~ **Resuelta 20/12/2026:** se puede copiar y adaptar código para uso personal. | Ver D-15 y §6.1. |
| Q-02 | ¿De dónde saldrán los equipos de los entrenadores? ¿Dispuesto a un sprint de investigación de fuentes? | Es el mayor coste del proyecto. |
| Q-03 | ¿Primer entrenador para la prueba de punta a punta: Cintia (Gen 4)? | Continuidad con el original, sin gimmicks ni Eviolite. |
| Q-04 | Fidelidad: ¿manda el personaje o la generación? (D-03) | Define el modelo de reglas. |
| Q-05 | IA: ¿«justa» (solo información pública) o «fiel al juego»? (D-08) | Define cómo se siente la dificultad. |
| Q-06 | ¿Qué política de assets aceptas? (D-11) | Riesgo jurídico. |
| Q-07 | ¿Habrá cuentas y ranking global, o solo local? | Define si hay backend. |
| Q-08 | ¿Idiomas objetivo además del español? | Define la capa i18n. |
| Q-09 | ~~¿Se permiten movimientos sin fuente de aprendizaje en Gen 9?~~ **Resuelta 20/12/2026: SÍ se permiten.** | Ver §12.4 (A-2, A-6). |

---

## 11. Plan por fases (propuesto, sin ejecutar)

| Fase | Contenido | Criterio de salida |
|---|---|---|
| **0 · Viabilidad** | Proyecto Vite vacío; tests de contrato del motor (los 135 combates y las mecánicas por generación); pruebas de las cuestiones ❌ de §8.3 | Todo verde y documentado en `ARCHITECTURE.md` |
| **1 · Núcleo sin gimmicks** | `engine/` + repetición + generador de equipo aleatorio + 1 entrenador de prueba + IA nivel 1-3 | Combate 6v6 completo reproducible desde consola |
| **2 · Catálogo** | Esquema, validador, 5-10 entrenadores de 3 generaciones | Añadir un entrenador sin tocar código |
| **3 · Interfaz** | UI de combate, traducción de eventos, i18n | Combate jugable |
| **4 · IA 4-5** | Búsqueda y `@smogon/calc` | Niveles distinguibles en pruebas masivas IA contra IA |
| **5 · Gimmicks** | Mega, Z, Dinamax/Gigantamax, Tera por generación | Tests por mecánica |
| **6 · Producto** | Reto diario, progresión, ranking | A decidir |

---

## 12 · Actualización 20/12/2026: base única Gen 9

**Decisión del propietario.** Todos los combates se juegan con las reglas, estadísticas, objetos y movimientos de **Gen 9**, sea cual sea el origen del entrenador. Los equipos se adaptan a esa base (ejemplo: el Togekiss de Cintia pasa de Normal/Volador a Hada/Volador, y puede llevar objetos posteriores a su juego, como Chaleco Asalto). Esto sustituye a D-03.

### 12.1 Qué he verificado (✅) con el equipo de Cintia

Equipo «tope» de Cintia (datos del original) cargado en `gen9customgame`:

| Pokémon | Cambios Platino → Gen 9 | Movimientos originales sin fuente de aprendizaje en Gen 9 |
|---|---|---|
| Spiritomb | Ninguno | 1 de 4 (Silver Wind) |
| Roserade | Defensa base 55 → 65 | **4 de 4** |
| Togekiss | **Tipo Normal/Volador → Hada/Volador** | **4 de 4** |
| Lucario | Ninguno | 0 de 4 |
| Milotic | Ninguno | 0 de 4 |
| Garchomp | Ninguno | 0 de 4 |

- **9 de 24 movimientos** (2 Pokémon enteros y 1 movimiento más) no tienen fuente de aprendizaje de Gen 9 según los *learnsets* de Showdown, recorriendo la cadena evolutiva. Los «ausentes» son **dato de Showdown**, no necesariamente de todo el contenido Gen 9 (Legends Z-A, HOME): ❌ no contrastado con otra fuente.
- **El equipo completo funciona igualmente.** Comprobado: ningún error ni rechazo con los 24 movimientos cargados, y el único `Past` que rastreé (Silver Wind) se ejecuta; no rastreé el uso de cada uno de los 24. 30 combates de Cintia (movimientos originales) contra equipos aleatorios de Gen 9: **30 de 30 terminados, 0 elecciones rechazadas**, y Silver Wind (marcado `Past`) se usó en 18 combates. En `customgame` el contenido antiguo funciona; lo que cambia es si queremos permitirlo (Q-09).
- **Objetos modernos:** Assault Vest, Eviolite, Choice Scarf, Rocky Helmet, Heavy-Duty Boots, Focus Sash, Expert Belt, Life Orb, Leftovers, Black Sludge, Sitrus Berry y Lum Berry existen en Gen 9, sin marca `nonstandard`.
- Un error mío por el camino: mi primer cálculo de «aprendibilidad» ignoraba las preevoluciones y daba falsos negativos (p. ej. Togekiss sin Tajo Aéreo). Lo corregí recorriendo la cadena evolutiva y los resultados de arriba son los corregidos.
- El porcentaje de victorias de Cintia en esas pruebas (4 de 30) **no significa nada**: ambos bandos eligen al azar.

### 12.2 Mecánicas sobre base Gen 9

| Mecánica | Estado en Gen 9 | Verificación |
|---|---|---|
| Teracristalización | Nativa. Se bloquea **por Pokémon** si lleva una Megapiedra o cristal Z (`canTerastallize`). | ✅ código y prueba |
| Megaevolución | Aceptada en `customgame` (clásicas y de Legends Z-A). | ✅ |
| Movimientos Z | Aceptados en `customgame`. | ✅ |
| **Dinamax / Gigantamax** | **No nativo.** Bloqueado por código en dos puntos de `Side`: `canDynamaxNow()` exige `gen === 8` y el constructor marca `dynamaxUsed = (gen !== 8)`. | ✅ código |
| Dinamax con **dos ajustes mínimos** | Se ofrece, se acepta, los PS se duplican (297 → 594) y aparecen Movimientos Max y G-Max (`maxflare`, `maxairstream`, `gmaxwildfire`). | ✅ |

**Los dos ajustes** son: sustituir `Side.prototype.canDynamaxNow` y poner `dynamaxUsed = false` en cada bando **antes** de que se genere la petición de turno (si se hace después, el motor rechaza la elección: lo comprobé). `Side` es una exportación pública de `@pkmn/sim`.

**No verificado (❌):** la **expiración a los 3 turnos** (mis dos intentos terminaron con el combate antes de ese punto, por mal diseño de la prueba); Max Guard y los efectos de cada Movimiento Max; interacción de Dinamax con Mega/Tera en el mismo bando; que un bando pueda Megaevolucionar a un Pokémon y Teracristalizar a otro (el código lo permite por Pokémon, no lo he probado en combate).

**Pista sin explorar (❌):** `pokemon.js` línea 913 menciona un mod `champions`, lo que sugiere soporte en el simulador de Pokémon Champions. No lo he investigado.

### 12.3 Consecuencias para el diseño

1. **D-03 sustituida → D-16:** un único formato, `gen9customgame`, y un registro de mecánicas por entrenador (Mega, Z, Dinamax, Tera o ninguna), independiente de la generación del motor.
2. **D-09 simplificada:** un solo pool Gen 9 (1025 especies) y una sola lista de excepciones de Eviolite, válida para todos los entrenadores. Desaparecen los pools por generación y los scripts de build por generación.
3. **D-06 modificada:** cada entrenador guarda **`canon`** (equipo tal como aparece en su juego de origen) y **`gen9`** (adaptación realmente usada), más una lista `adaptaciones[]` que documenta cada diferencia y su motivo. Un validador genera un informe de diferencias canon → Gen 9. La fidelidad queda auditable: nunca se cambia nada en silencio.
4. **D-04 ampliada:** Dinamax en Gen 9 es otro parche a internos del motor (como Restaurar Todo). Va en un adaptador aislado (`engine/adapters/dynamax`) con tests canario. Riesgo R-08.
5. **IA:** la heurística de daño copiable del original modela los modificadores de Gen 4. Hay que reescribir esa parte para Gen 9 (objetos como Chaleco Asalto, clima, terrenos, crítico, tipo Hada). La estructura (estimar daño, duelos, cambios, ruido) se conserva.
6. **Pérdidas reconocidas:** las reglas históricas de cada juego (críticos, fórmulas, mecánicas de objetos) dejan de ser las del entrenador. Es una consecuencia asumida de tu decisión.

### 12.4 Política de adaptación propuesta (pendiente de aprobación)

| Regla | Contenido |
|---|---|
| A-1 | Se conservan especie, nivel y estructura del equipo canónico. |
| A-2 | Se conservan los movimientos canónicos si existen en el dex de Gen 9, aunque sean `Past`. |
| A-3 | Todo cambio se anota en `adaptaciones[]` con motivo: `tipo-cambiado`, `stat-cambiada`, `objeto-modernizado`, `movimiento-sustituido`, `habilidad-cambiada`. |
| A-4 | Se permite modernizar objetos (p. ej. Chaleco Asalto) **solo** si el propietario lo aprueba para ese entrenador y queda marcado. |
| A-5 | La IA y la dificultad nunca modifican el `canon`; se aplican como transformación posterior. |
| A-6 | **(Decidida)** Los movimientos sin fuente de aprendizaje en Gen 9 están permitidos. El validador los **avisa pero no los bloquea**: los marca `legalidad: "no-gen9"` en el informe de diferencias, sin exigir sustitución. Sigue siendo obligatorio que existan en el dex de Gen 9 (incluidos los `Past`). |

**Q-09 (RESUELTA 20/12/2026): sí se permiten** movimientos sin fuente de aprendizaje en Gen 9, para conservar la fidelidad al personaje. Se añade la regla A-6.

~~Planteamiento original:~~ ¿Se permiten movimientos sin fuente de aprendizaje en Gen 9 (p. ej. todo el Roserade de Cintia) para conservar la fidelidad al personaje, o se exige legalidad Gen 9 y se sustituyen? Evidencia: funcionan igual; es una decisión de producto.

---

## Anexo A · Pruebas ejecutadas

Entorno: Node 22 en sandbox. Paquetes: `@pkmn/sim` 0.11.3, `@pkmn/dex` 0.11.3, `@pkmn/data` 0.11.3, `@pkmn/randoms` 0.11.3, `@smogon/calc` 0.12.0.

| Prueba | Resultado |
|---|---|
| Cobertura del dex Gen 9 | 1025 especies, sin huecos; 92 Megas, 32 Gmax, 61 regionales, 212 otras formas; 454 `Past`, 49 `Future`, 83 `CAP`. |
| Megas de Legends Z-A en el dex | Presentes (p. ej. `Clefable-Mega`, `Lucario-Mega-Z`), marcadas `Future`. |
| Mecánicas (turno 1 en combate real) | Gen 4: ninguna. Gen 6: Mega. Gen 7: Mega y Z. Gen 8: Dinamax y Gigantamax. Gen 9: Tera. Todas aceptadas por el motor. |
| Mezcla en Gen 9 | Mega (clásica y Z-A) y Z: aceptadas. **Dinamax: ignorado sin error.** |
| Tamaño en navegador | Simulador 6,3 MB min (1,0 MB gzip); dex 4,8 MB (0,7 MB gzip). |
| `motor.mjs` aportado | Cargado en Node; cobertura idéntica al paquete completo; **135 de 135 combates 6v6 terminados** en Gen 1–9 sin gimmicks; 1 elección rechazada en Gen 3 (sin investigar, posible fallo de mi selector aleatorio). Un primer intento dio 0 de 15 por un error de **mi** script (lectura de peticiones). |
| Cintia → Gen 9 (§12.1) | Cambios de tipo/stats, fuentes de aprendizaje (con cadena evolutiva), objetos modernos; 30/30 combates con movimientos originales. |
| Dinamax en Gen 9 (§12.2) | Código: bloqueado en `Side`. Con dos ajustes: se ofrece, se acepta, PS 297→594, G-Max Wildfire disponible. Expiración sin verificar. |
| Convivencia de gimmicks | Tera bloqueada por Pokémon con Megapiedra/cristal Z (código). Mega aceptada con equipo mixto. |
| `@pkmn/randoms` | 600 equipos por generación en Gen 4, 5, 7, 8, 9 sin fallos. NFE con Eviolite desde Gen 5. Sin Clefairy. |

**Limitaciones de estas pruebas:** combates con selector aleatorio (no con IA real), solo individual, sin comprobar la corrección de las reglas de cada generación más allá de que el motor acepte las órdenes.

## Anexo B · Fuentes consultadas

Repositorio `Renclot/reto-cintia` (clon local) · `renclot.github.io/reto-cintia` · documentación y paquetes de `@pkmn/*` en npm y GitHub (`pkmn/ps`) · fuentes de prensa y wikis sobre Mega Evolution, Legends: Z-A y Pokémon Champions (contexto, **no** usadas como autoridad técnica del simulador).
