# Pokémon World Challenge · ARCHITECTURE

> Documento vivo. Se actualiza en **cada** paso del proyecto. Si el código y este documento discrepan, es un fallo de este documento y se corrige.

| | |
|---|---|
| **Proyecto** | Pokémon World Challenge |
| **Estado actual** | **v0.6: perfil local, guardado versionado, importación/exportación, catálogo de tienda, compras protegidas y colección visual. Pendiente conectar recompensas PB reales y progresión de campaña. La base de combate continúa siendo Gen 9.** |
| **Última actualización** | 23/12/2026 |
| **Informe base** | [`AUDITORIA.md`](./AUDITORIA.md) |

---

## 1. Principios (en orden de prioridad)

1. **Modularidad.** Cada capa tiene una responsabilidad y una interfaz pequeña. Las dependencias van solo hacia abajo.
2. **Fidelidad a los personajes.** El equipo *canónico* de cada entrenador es la fuente de verdad y nunca se sobrescribe. La dificultad se aplica como transformación encima.
3. **Catálogo ampliable sin tocar el motor.** Añadir un entrenador = añadir un fichero de datos validado. Cero cambios en `engine/`, `ai/` o `game/`.
4. **Nada se da por hecho.** Toda integración o mecánica se comprueba con un test antes de declararla soportada.
5. **IA justa por defecto.** La IA solo usa información que vería un jugador humano.
6. **Reproducibilidad.** Todo combate es reconstruible desde semilla + acciones + versión del motor.

---

## 2. Registro de decisiones técnicas

Estados: **Propuesta** (pendiente de revisión) · **Aprobada** · **Rechazada** · **Sustituida**.

| ID | Decisión | Estado | Detalle |
|---|---|---|---|
| D-01 | HTML + CSS + JS con módulos ES, Vite y Vitest, sin framework | Propuesta | AUDITORIA §9 |
| D-02 | `@pkmn/sim` con versión exacta fijada, aislado tras `engine/` | Propuesta | AUDITORIA §9 |
| D-03 | ~~Una generación = un mod = una mecánica~~ | **Sustituida** por D-16 | AUDITORIA §12 |
| D-04 | Acciones de entrenador (objetos) en un único adaptador con tests canario | Propuesta | AUDITORIA §9 |
| D-05 | Repetición determinista: semilla + acciones + huella + versión del motor | Propuesta | AUDITORIA §9 |
| D-06 | Catálogo de entrenadores declarativo (JSON validado) | Propuesta | AUDITORIA §9 |
| D-07 | 5 niveles = perfil de IA + perfil de equipo, sin ventajas ocultas | Propuesta | AUDITORIA §9 |
| D-08 | La IA solo ve información pública | Propuesta | AUDITORIA §9 |
| D-09 | Equipo del jugador aleatorio: evoluciones finales + excepciones Eviolite (Gen 5+) | Propuesta (criterio decidido por el propietario) | AUDITORIA §9 |
| D-10 | Capas `ui / game / engine / ai / data / services` | Propuesta | AUDITORIA §9 |
| D-11 | Assets **locales y aportados por el propietario** en `public/sprites/{pokemon,pokemon-back,minis,items,trainers}/<id>.png` (convención de nombres de Showdown); emblema de color si falta uno; aviso de proyecto de fans. Sustituye a la carga remota de sprites. Revisar derechos antes de publicar | Propuesta (decisión del propietario) | AUDITORIA §9 |
| D-12 | i18n desde el primer día | Propuesta | AUDITORIA §9 |
| D-13 | Sin backend inicial; interfaz `services/leaderboard` local | Propuesta | AUDITORIA §9 |
| D-14 | Web Worker solo si se mide que hace falta | Propuesta | AUDITORIA §9 |
| D-15 | Copiar y adaptar código del original (autorizado por el propietario, uso personal); anotar el origen de cada fragmento; licencia propia si se publica | Propuesta (autorización del propietario) | AUDITORIA §6.1 y §9 |
| D-16 | **Base única Gen 9** (`gen9customgame`) para todos los entrenadores; la mecánica especial se asigna por entrenador, no por generación del motor | Propuesta (decisión del propietario) | AUDITORIA §12 |
| D-17 | Dinamax/Gigantamax en Gen 9 mediante adaptador aislado (2 ajustes sobre `Side`) con tests canario | Propuesta | AUDITORIA §12.2 |
| D-18 | Entrenador = `canon` + `gen9` + `adaptaciones[]` auditables; política A-1…A-6 (movimientos sin fuente Gen 9 permitidos, con aviso) | Propuesta (A-6 decidida por el propietario) | AUDITORIA §12.4 |

**Decisiones ya tomadas por el propietario (vinculantes):**

- Nombre definitivo: **Pokémon World Challenge**.
- Equipo del jugador **completamente aleatorio**, en evolución final salvo excepciones que se benefician de Eviolite (Clefairy, Dusclops, Chansey…).
- **Sin gimmicks** en la primera fase.
- Combates **6 contra 6** individuales.
- **Se permiten movimientos que ya no se pueden aprender en Gen 9** (regla A-6); el validador avisa, no bloquea.
- **Todos los combates en Gen 9** (estadísticas, objetos, movimientos), con equipos de entrenador adaptados a esa base.
- No se escribe código de implementación hasta aprobar el análisis.
- **Se puede copiar y adaptar código del repositorio original** (el propietario lo considera código abierto y lo usará solo él). No cubre gráficos ni sonidos de Nintendo.

---

## 3. Estructura prevista del proyecto

> **Prevista, no creada.** Se confirmará al aprobar la auditoría.

```
pokemon-world-challenge/
├─ ARCHITECTURE.md              este documento
├─ docs/
│  └─ AUDITORIA.md              informe de auditoría del repositorio original
├─ src/
│  ├─ ui/                       pantallas y componentes (sin lógica de juego)
│  ├─ game/                     reglas de partida, flujo, progresión
│  ├─ engine/                   ÚNICO punto de contacto con @pkmn/sim
│  │  └─ adapters/              parches aislados (p. ej. objetos de entrenador)
│  ├─ ai/                       decisión por niveles; entrada = vista pública inmutable
│  ├─ data/
│  │  └─ trainers/              un JSON por entrenador (sin código)
│  ├─ services/                 pokédex, sprites, i18n, leaderboard (interfaz)
│  └─ i18n/                     textos por idioma
├─ scripts/                     generación de pools/sets y validación (solo build/CI)
├─ tests/                       contrato del motor, datos, repetición, IA
└─ public/                      assets autoalojados
```

### Reglas de dependencia

```
ui ─► game ─► engine ─► @pkmn/sim
        │
        ├────► ai ─► (vista pública del estado)
        └────► data (solo lectura, sin importar código)
services ◄─ ui, game
```
Prohibido: `ai` importando `@pkmn/sim`; `data` importando código; `ui` llamando a `engine`.

---

## 4. Contratos previstos (borradores de diseño, no código)

### 4.1 Entrenador (`data/trainers/*.json`)

Campos mínimos: `id`, `nombre`, `región`, `juegos[]`, `generación`, `clase`, `sprite`, `equipos.canon[]`, `equipos.variantes{}`, `inventario`, `perfilIA`, **`fuentes[]` (obligatorio)**, `verificado`.
Cada entrenador guarda **`canon`** (equipo del juego de origen), **`gen9`** (adaptación usada en combate) y **`adaptaciones[]`** (cada diferencia con su motivo). Cada Pokémon usa **IDs de Showdown** en cadena, no índices numéricos: `species`, `level`, `ability`, `item`, `nature`, `moves[4]`, `evs`, `ivs`, `gender`.
Validación en CI: esquema + existencia de especie/movimiento/objeto/habilidad en el dex de su generación + legalidad de la mecánica declarada.

### 4.2 Motor (`engine/`)

Operaciones previstas: crear combate (formato, semilla, equipos), consultar la petición pendiente de un lado, enviar elección, avanzar, leer eventos, exportar/rehacer desde semilla + acciones, **huella** de verificación. Ningún tipo de `@pkmn/sim` sale de esta capa.

### 4.3 IA (`ai/`)

`decidir(vistaPública, perfil) → elección`. La vista pública excluye movimientos, objetos y habilidades no revelados del rival.

---

## 5. Dependencias

**Candidatas** (versiones **verificadas en sandbox** el 20/12/2026; aún **no** instaladas en el proyecto):

| Paquete | Versión probada | Uso | Estado |
|---|---|---|---|
| `@pkmn/sim` | 0.11.3 | Motor de combate | Probado (Anexo A de AUDITORIA) |
| `@pkmn/dex` | 0.11.3 | Datos para la interfaz y los scripts | Probado |
| `@pkmn/data` | 0.11.3 | API de datos | Instalado en pruebas, sin uso específico |
| `@pkmn/randoms` | 0.11.3 | Sets de equipos aleatorios | Probado |
| `@smogon/calc` | 0.12.0 | Cálculo de daño para la IA | **Instalado, sin probar** |
| Vite, Vitest | por fijar | Build y tests | Pendiente |

**Regla:** todas las `@pkmn/*` a la **misma versión exacta** (sin `^`).

---

## 6. Capacidades de Showdown verificadas (resumen)

Detalle en `AUDITORIA.md` §8.2 y Anexo A.

| Generación | Mecánica ofrecida por el motor | Verificado |
|---|---|---|
| 1–5 | Ninguna | Gen 4 ✅ (el resto, solo en combates de contrato sin gimmick) |
| 6 | Mega | ✅ |
| 7 | Mega, Z | ✅ |
| 8 | Dinamax / Gigantamax | ✅ (efecto de movimientos Gmax **sin verificar**) |
| 9 | Teracristalización; además acepta Mega y Z en `customgame` | ✅ |
| 9 + 2 ajustes | Dinamax/Gigantamax (ofrecido, aceptado, PS×2, G-Max). **Expiración sin verificar** | ✅ parcial |
| 9 | **Dinamax: no existe; la orden se ignora sin error** | ✅ |

**Sin verificar:** Mega + Tera en el mismo bando; habilidades nuevas de Legends Z-A; Mega Z en combate.

---

## 7. Funcionalidades implementadas

| Funcionalidad | Estado | Tests |
|---|---|---|
| Combate real 6v6 en `gen9customgame` con `@pkmn/sim` 0.11.3 (capa `engine/`, único punto de contacto) | ✅ | 6 combates completos (uno por dificultad) |
| Entrenador Cintia (`canon` + `gen9` + `adaptaciones`), variantes normal (niveles 1-3) y reforzada (4-6) | ✅ | existencia en dex Gen 9 y no mutación del canon |
| Equipo aleatorio del jugador: `gen9randombattle`, solo evoluciones finales + excepciones de Mineral Evolutivo | ✅ | 50 equipos |
| 6 dificultades; niveles 1-5 sin información privada; **Infernal** lee los movimientos reales del jugador (solo se calcula si `level.priv`) | ✅ (IA básica, no definitiva) | combates completos |
| Interfaz: inicio, rivales, configuración, combate, resultado; adaptable a móvil; tema claro/oscuro | ✅ | recorrido completo en jsdom |
| Historial local de resultados (`localStorage`) | ✅ | recorrido UI |
| Pantalla de combate estilo arena: plataformas, cuadros de información con tipos en español y cambios de estadística, tarjetas de ataque con PP/potencia/precisión, fila de equipo y cuadrícula de selección al caer un Pokémon (tocar → ver habilidad, objeto y movimientos → confirmar) | ✅ (diseño no verificado en navegador real) | recorrido UI |
| Reproducción por pasos: mensajes de uno en uno, barras de PS que bajan y cambios de Pokémon visibles; x2, «Saltar» y «Sin animación»; Ajustes (velocidad y tema claro/oscuro, guardados en local) | ✅ | estado final de cada turno = estado del motor (6 combates × turnos) |
| Fuente de píxel (Pixelify Sans, licencia OFL, incluida en el HTML) y textos de efecto de movimientos en español (secundarios, aumentos, drenado, retroceso, prioridad) | ✅ (efectos raros sin texto) | ejemplos de efectos |
| Sprites locales (píxel art) con respaldo y pantalla «Comprobar sprites» (cuenta cuántos hay por carpeta) | ✅ código; **sin imágenes incluidas** | claves de sprite |
| i18n (solo español) con nombres de Gen ≤ 4 traducidos | Parcial | — |

**Pendientes conocidos:** marcos y etiquetas de tipo de los juegos (los actuales son propios, en CSS), efectos de movimientos con texto especial, sonido, aportar las imágenes de sprites (hasta entonces, emblemas por tipo), nombres en español posteriores a Gen 4, repetición determinista (D-05), mecánicas especiales (D-16/D-17), IA definitiva (D-07), más entrenadores. **No verificado:** aspecto en un navegador real (las pruebas de interfaz usan jsdom, sin renderizado visual).

## 8. Riesgos abiertos

| ID | Riesgo | Mitigación prevista |
|---|---|---|
| R-01 | Objetos de entrenador sin API soportada en el motor | Adaptador aislado + tests canario (D-04) |
| R-02 | `@pkmn/sim` atrasado respecto a Showdown | Vigilar; valorar *vendoring* |
| R-03 | Fuente fiable de equipos de entrenadores sin decidir | Sprint de investigación (Q-02) |
| R-04 | Coste de CPU de la IA de nivel 4-5 en móviles | Medir antes de decidir Worker (D-14) |
| R-05 | Derechos de sprites y sonidos | Estrategia de assets (D-11); decisión del propietario |
| R-06 | Repeticiones inválidas al cambiar de versión del motor | Guardar versión del motor en cada repetición |
| R-07 | Calidad de sets de reserva generados desde *learnsets* | Revisión manual de una muestra |
| R-08 | Dinamax en Gen 9 depende de 2 puntos internos de `Side` | Adaptador aislado + tests canario (D-17); evaluar *vendoring* |
| R-09 | Fidelidad frente a legalidad Gen 9: 9 de 24 movimientos de Cintia sin fuente en Gen 9 | **Mitigado:** decisión A-6 (permitidos). Riesgo residual: cada movimiento `Past` debe existir y ejecutarse en el dex Gen 9; el validador lo comprueba |
| R-10 | Heurística de daño del original modela Gen 4 | Reescribir modificadores para Gen 9, conservar estructura |

---

## 9. Registro de cambios

| Fecha | Cambio |
|---|---|
| 20/12/2026 | v0.1 implementada: ver sección 7. |
| 20/12/2026 | Q-09 resuelta: se permiten movimientos sin fuente Gen 9 (A-6). |
| 20/12/2026 | Decisión del propietario: base única Gen 9. D-03 sustituida; añadidas D-16, D-17, D-18, R-08…R-10 y Q-09. Verificado Dinamax parcial en Gen 9 y equipo de Cintia en Gen 9 (AUDITORIA §12). |
| 20/12/2026 | Autorizada la copia de código del original (D-15). Añadida tabla de código candidato en AUDITORIA §6.1. |
| 20/12/2026 | Creación. Auditoría completada. Sin código de implementación. Pendiente de revisión y aprobación. |


---

## 13 · Actualización 23/12/2026: arquitectura de progresión y modos de juego

**Estado:** diseño funcional aprobado por el propietario; todavía no implementado. Esta sección amplía la arquitectura técnica sin autorizar cambios en el motor de combate ni en la interfaz hasta que se planifique su implementación por fases.

### 13.1 Decisiones de producto aprobadas

| ID | Decisión | Estado |
|---|---|---|
| D-19 | Al iniciar una partida se elige un nombre de usuario. | **Aprobada** |
| D-20 | El jugador elige un entrenador como avatar; podrá desbloquear más avatares/skins en la tienda. | **Aprobada** |
| D-21 | Moneda persistente: PB (Puntos de Batalla), obtenidos por victorias y recompensas de modos. | **Aprobada** |
| D-22 | Campaña regional secuencial: Kanto → Johto → Hoenn → Sinnoh → Teselia → Kalos → Alola → Galar → Paldea. Cada región se desbloquea al completar la anterior. | **Aprobada** |
| D-23 | En una campaña regional, jugador y rivales solo pueden usar Pokémon cuya **especie base original** pertenezca a la generación de esa región; se permiten evoluciones posteriores y formas regionales de esa misma línea. | **Aprobada (regla oficial; implementación en PR #63)** |
| D-24 | La colección inicial y el acceso a Pokémon de campaña están limitados por progreso; no se entrega desde el inicio todo el catálogo regional. | **Aprobada** |
| D-25 | Entre combates de campaña habrá una etapa de preparación con curación y uso/gestión de objetos y recompensas. | **Aprobada** |
| D-26 | Tras completar todas las regiones se desbloquea el PWT. Antes de su cuadro principal habrá una fase clasificatoria. | **Aprobada** |
| D-27 | En el PWT se simulan automáticamente los combates ajenos al jugador; victoria = 3 puntos y derrota = 0. En grupos se clasifican los dos primeros. | **Aprobada** |
| D-28 | Modo infinito: equipo aleatorio, combates consecutivos, miniboss cada cinco victorias/combates según la regla final; perder o abandonar termina la expedición. | **Aprobada con detalle de regla pendiente** |
| D-29 | Tienda con Pokémon, música de combate, avatares/skins de entrenador y otros artículos definidos por catálogo. | **Aprobada** |
| D-30 | Pokédex y Boxeo se ocultan de la navegación principal y solo se accede a ellos desde Ajustes. | **Aprobada** |

**Decisión anterior sustituida:** D-09 (equipo del jugador completamente aleatorio como regla general) queda sustituida para la campaña por D-23/D-24. El generador aleatorio sigue siendo útil para el modo infinito y para modos de prueba. No se elimina.

### 13.2 Arquitectura lógica ampliada

Se mantienen las capas existentes y se amplía `game/` con subdominios explícitos. Las pantallas no contienen reglas de economía, progreso ni clasificación.

```
src/
  ui/
    screens/       perfil, inicio, mapa regional, preparación, tienda,
                   clasificatorio, grupos PWT, eliminatorias, infinito, ajustes
    components/    cabecera de perfil, PB, tarjetas, tablas, diálogos
  game/
    profile/       creación de partida, nombre, avatar y desbloqueos
    progression/   estado de campaña, regiones, hitos y recompensas
    roster/        colección, elegibilidad regional y equipos activos
    economy/       saldo PB, precios, compras y libro de transacciones
    campaign/      secuencia de gimnasios, Liga y descanso entre combates
    pwt/           clasificación, sorteo, grupos, simulación y eliminatorias
    infinite/      expedición, semilla, contador, minibosses y salida
    shop/          catálogo, disponibilidad, propiedad y compras
    save/          esquema, migraciones, validación y recuperación
  engine/          motor de combate existente; sin lógica de progresión
  ai/              IA de combate existente
  data/
    regions/       orden, reglas y hitos de cada región
    trainers/      personajes y equipos canónicos/adaptados
    rewards/       recompensas por hito y dificultad
    shop/          artículos, costes y requisitos
    pwt/           reglas de clasificatorio y formato de torneo
  services/
    storage/       adaptador de persistencia local
    audio/         catálogo/reproducción de música
    assets/        sprites y recursos
```

Dependencias: `ui → game → engine/ai/data/services`. Los módulos de economía y progresión nunca importan la UI ni manipulan directamente el estado interno de Showdown. El motor solo recibe un combate ya configurado y devuelve el resultado/eventos; `game/` decide qué significa ese resultado para la partida.

### 13.3 Modelo de partida y persistencia

La partida se guarda como un documento versionado, independiente de la sesión de combate. Como primera entrega se propone persistencia local en el navegador (IndexedDB, con un adaptador para poder sustituirla). No se introduce backend ni cuenta online en esta fase. Consecuencia: el progreso queda asociado a ese navegador/dispositivo; sincronización entre dispositivos, recuperación en la nube y clasificación global requerirían backend y quedan fuera de alcance hasta aprobarse.

Entidades conceptuales:

- `PlayerProfile`: `username`, `avatarId`, fecha de creación y preferencias de perfil.
- `Wallet`: saldo PB y libro inmutable de transacciones (ganancia/gasto, cantidad, motivo, referencia y fecha). El saldo se deriva o se verifica contra el libro para evitar compras duplicadas.
- `Collection`: Pokémon desbloqueados/poseídos, objetos, pistas musicales y avatares. Distinguir propiedad permanente de disponibilidad temporal.
- `CampaignProgress`: región actual, regiones completadas, hitos superados, combate actual y estado de preparación.
- `RegionalRoster`: Pokémon disponibles para esa región y equipos preparados. La elegibilidad se valida al guardar y justo antes de iniciar cada combate.
- `PWTProgress`: clasificatorio, participantes clasificados, edición del torneo, grupos, calendario, resultados, puntos y cuadro eliminatorio.
- `InfiniteRun`: semilla, equipo asignado, victorias/combates, minibosses, recompensas y estado (activa, abandonada o perdida).
- `BattleRecord`: entrenador rival, modo, región, equipos, resultado, PB concedidos, semilla y versión del motor.

Reglas de integridad:

1. Cada partida tiene `schemaVersion`; las migraciones son explícitas, encadenadas y probadas con fixtures de versiones anteriores.
2. Una recompensa tiene un identificador de origen único. Reprocesar un resultado no puede conceder PB dos veces.
3. Una compra y su débito PB se guardan en una única transacción lógica; si falla una parte, no se aplica ninguna.
4. El saldo no puede ser negativo. No se permite comprar artículos bloqueados o ya poseídos si son únicos.
5. Guardar después de cada hito importante: fin de combate, recompensa, compra, desbloqueo, cambio de región y fin de expedición.
6. Si un guardado no supera la validación, conservar la copia anterior y ofrecer recuperación; nunca sobrescribir silenciosamente un guardado válido con uno corrupto.

### 13.4 Campaña regional y límite de generación

Cada región declara datos, no lógica duplicada: generación de debut permitida, orden de rivales, líderes, Liga, hitos, recompensas, pool de Pokémon que se van desbloqueando y requisitos de finalización.

Kanto es la primera campaña vertical:

1. Tutorial/creación de perfil y entrega del equipo inicial limitado.
2. Ocho líderes de gimnasio en orden definido por el diseño de campaña.
3. Liga Pokémon: Alto Mando y campeón.
4. Pantalla de cierre, recompensas y desbloqueo de Johto.

Entre dos combates hay una fase de preparación. Debe permitir curar el equipo y gestionar los objetos autorizados por el modo, ver al siguiente rival y reclamar recompensas. La preparación no debe permitir eludir restricciones regionales ni cambiar un combate ya iniciado.

**Regla de elegibilidad:** se usa la generación en la que debutó la especie, no la generación de su evolución posterior ni la generación de la forma que se está mostrando. Las formas regionales se modelan como formas de una especie y se validan mediante una política explícita por región; por defecto, no se asume que una forma regional posterior pertenece a la generación original. Los Pokémon de generaciones futuras quedan bloqueados aunque puedan aparecer en la colección global.

**Compatibilidad con el motor:** se mantiene la decisión D-16 de combatir sobre la base técnica Gen 9. La restricción regional es una regla de selección/validación del equipo, no un cambio automático a los formatos históricos de Showdown. Por tanto, Kanto usa solo Pokémon de Gen 1, pero sus combates siguen resolviéndose con las reglas Gen 9 hasta que el propietario decida cambiar esa base. Esta diferencia debe explicarse en la interfaz y cubrirse con tests.

### 13.5 Desbloqueo progresivo de Pokémon

No se debe abrir todo el pool de una región desde el primer combate. Cada región define hitos de desbloqueo (por ejemplo, inicio, insignias, Liga y recompensas opcionales). Cada hito añade especies o permisos a la colección elegible; no regala automáticamente equipos completos ni sobrescribe el equipo preparado.

El sistema separa:

- **Dex conocido:** información consultable/desbloqueada en la Pokédex.
- **Colección:** Pokémon que el jugador ha obtenido y puede administrar.
- **Elegibilidad de campaña:** Pokémon de la colección que además cumplen la regla de generación y los hitos alcanzados.
- **Equipo activo:** selección concreta para el siguiente combate.

Los Pokémon comprados en tienda se añaden a la colección, pero no pueden saltarse la restricción de generación de la campaña regional. En el PWT y modos que permitan todas las generaciones, se aplica la regla de elegibilidad de ese modo.

### 13.6 PB, recompensas y tienda

La economía usa un servicio único `economy`; ninguna pantalla ni modo modifica directamente el saldo. Toda variación crea una transacción con origen trazable.

Recompensas configurables por datos: victoria, hito regional, insignia, Liga, clasificatorio, ronda PWT, campeonato y miniboss. Las derrotas no generan automáticamente PB salvo que una tabla de recompensas lo indique expresamente. Los importes concretos, límites y posibles recompensas únicas quedan pendientes de balance.

Catálogo de tienda por identificadores estables y categorías:

- Pokémon: añade una especie/forma elegible a la colección, sujeto a requisitos del artículo.
- Música: desbloquea una pista; el reproductor solo ofrece pistas poseídas y las gratuitas.
- Entrenadores: desbloquea un avatar/skin seleccionable en el perfil; no cambia el entrenador rival ni sus equipos.
- Otros: artículos consumibles o cosméticos, cada uno con reglas de uso explícitas.

La tienda valida precio, saldo, requisitos, propiedad y compatibilidad con el modo en el dominio, no en la UI. Los precios nunca se codifican dentro de componentes visuales.

### 13.7 PWT: fase clasificatoria y torneo principal

El PWT solo se desbloquea al completar las nueve campañas regionales. La fase clasificatoria precede al torneo principal y sirve para seleccionar participantes; su número de combates, rivales y umbral de clasificación son datos configurables, pendientes de balance.

Propuesta inicial de torneo principal (no decisión cerrada): 16 participantes, cuatro grupos de cuatro; cada participante juega contra los otros tres de su grupo. Los combates sin el jugador se resuelven mediante simulación automática usando la misma versión del motor, reglas y equipos que los combates jugados. El jugador solo interviene en sus propios combates.

Puntuación aprobada: victoria 3, derrota 0. Los dos primeros de cada grupo avanzan a cuartos, semifinales y final. Desempates propuestos: puntos, enfrentamiento directo cuando aplique, diferencia de victorias/combates y, si persiste, criterio determinista por seed; definir el detalle antes de implementar. El calendario y todos los resultados simulados se guardan para que recargar la página no regenere resultados.

Los rivales PWT reutilizan las identidades de entrenadores regionales, pero cada uno tiene una variante PWT separada y auditada: equipo ampliado con Pokémon de cualquier generación y acceso a gimmicks cuando estén soportados y asignados al personaje. El equipo canónico regional no se sobrescribe. La fase clasificatoria debe tener su propio catálogo de participantes o reglas de selección y no se debe asumir que todos los entrenadores entran directamente al cuadro.

### 13.8 Modo infinito

Cada expedición genera una semilla y un equipo aleatorio guardados al iniciar. El generador debe usar un pool y reglas declarados para el modo, sin heredar accidentalmente las restricciones de la campaña regional.

La sesión persiste tras recargar la página. Cada combate registra resultado y progreso. La expedición termina al perder o al elegir salir; al salir se conserva el progreso/recompensa ya confirmados. Un miniboss aparece en intervalos de cinco combates. **Pendiente de decisión exacta:** si el primer miniboss aparece después de cinco victorias o después de cada cinco combates disputados, incluso si hay derrotas (la expedición ya termina al perder, por lo que ambas reglas coinciden en la práctica salvo abandonos/estados especiales). También falta definir si curación/cambio de equipo entre combates está permitido.

### 13.9 Modos secundarios y navegación

Boxeo y Pokédex siguen existiendo, pero se retiran de la navegación principal. Se enlazan desde Ajustes mediante una sección de herramientas/modos adicionales. Ocultarlos no debe borrar sus datos ni impedir el acceso directo desde una ruta interna autorizada. Los Ajustes permanecen accesibles desde la navegación principal.

### 13.10 Orden de implementación y criterios de aceptación

| Fase | Entrega | Criterio de aceptación |
|---|---|---|
| A | Esquema de guardado, migraciones, perfil y elección de avatar/nombre | Crear, recargar y restaurar partida sin perder datos; validación y migración probadas |
| B | PB, libro de transacciones y recompensas | No hay doble recompensa; saldo no negativo; transacciones idempotentes |
| C | Colección, elegibilidad regional y tienda mínima | Compras persistentes; Pokémon futuros bloqueados en Kanto; artículos no duplicables |
| D | Campaña Kanto vertical | Ocho gimnasios + Liga; curación/objetos entre combates; desbloqueo de Johto al completar Liga |
| E | Plantillas de regiones restantes | Cada región carga su catálogo y progresión desde datos, sin duplicar la lógica de campaña |
| F | Modo infinito | Equipo/seed persistentes, minibosses cada cinco combates, salida y derrota correctas |
| G | PWT clasificatorio y grupos | Simulación determinista, tabla de 3/0 puntos, dos clasificados por grupo |
| H | Cuadro PWT | Cuartos, semifinales, final y campeón; resultados sobreviven a recargas |
| I | Navegación, ajustes, Boxeo y Pokédex | Solo accesibles desde Ajustes y no aparecen en menú principal |

Cada fase requiere pruebas de dominio, integración y UI móvil. No se declara terminada por tener solo tests unitarios: comprobar el flujo visual real en navegador, especialmente perfil, gestión de equipo, tienda, preparación y tablas PWT.

### 13.11 Preguntas de diseño que siguen abiertas

1. ¿El jugador puede usar cualquier Pokémon desbloqueado de la generación regional desde el principio de esa región, o se desbloquean especies por hitos de historia? D-24 establece progresión limitada, pero falta definir la tabla concreta de Kanto.
2. ¿Cómo se obtiene cada Pokémon: regalos/hitos, capturas simuladas, tienda, o una combinación? La arquitectura soporta las tres vías, pero el diseño de adquisición debe cerrarse.
3. ¿Cuántos entrenadores y combates tendrá la fase clasificatoria del PWT y qué condición exacta permite entrar?
4. ¿Se confirma el cuadro de 16 participantes y cuatro grupos de cuatro para el PWT principal?
5. ¿El modo infinito permite curar o cambiar Pokémon entre combates? ¿Se conserva el equipo hasta perder/salir?
6. ¿Cuándo aparece exactamente el miniboss: tras cinco victorias o tras cinco combates?
7. ¿El perfil será exclusivamente local al principio o se prevé cuenta online/sincronización en el futuro? La propuesta inicial es local, sin backend.
8. ¿La Pokédex oculta se refiere a consulta completa o solo a la pantalla actual? Se mantiene el contenido y se cambia únicamente su punto de acceso.

### 13.12 Registro de cambios

| Fecha | Cambio |
|---|---|
| 23/12/2026 | Añadido diseño de perfil, PB, campaña regional, progresión de colección, tienda, modo infinito, PWT clasificatorio y navegación secundaria. Decisiones D-19…D-30 aprobadas por el propietario; implementación pendiente. |



---

## 14 · Aclaraciones aprobadas por el propietario (23/12/2026)

Esta sección resuelve y sustituye las preguntas abiertas de §13 cuando exista contradicción. No se modifica la base de combate.

### 14.1 Equipo inicial de cada región

La primera vez que el jugador inicia una campaña regional recibe automáticamente un equipo aleatorio de seis Pokémon de esa generación, todos en su fase evolutiva final. Ese equipo pasa a ser propiedad permanente del jugador y se conserva para siempre; no hay que comprarlo ni volver a conseguirlo. La aleatoriedad debe ser reproducible y guardarse en el estado de campaña para que recargar/importar no genere otro equipo.

Cada región tiene su propio equipo inicial aleatorio. La selección se realiza desde un pool válido de esa generación y debe evitar especies/formas no permitidas. La campaña regional se juega con Pokémon de la generación correspondiente tanto para el jugador como para los rivales.

La tienda de Pokémon es un sistema separado: comprar Pokémon no sustituye ni elimina los equipos regalados por iniciar una región.

### 14.2 Motor de combate

**Decisión cerrada:** todos los modos, incluidas las nueve campañas regionales, el PWT, el clasificatorio y el modo infinito, utilizan siempre el motor y las reglas de combate Gen 9 que usa actualmente el proyecto. Las restricciones regionales limitan qué Pokémon pueden formar parte de los equipos; no cambian la generación del motor ni cargan formatos históricos.

### 14.3 Recompensas regionales

Entre cada combate consecutivo de un torneo regional, al avanzar a la siguiente fase, el jugador recibe exactamente **1 PB** y el equipo se cura completamente. Esta es la recompensa base aprobada por ahora; no se añaden otros regalos entre combates hasta nueva decisión.

Al ganar el torneo regional completo (incluida la Liga) se concede una recompensa única de PB de importe superior a las recompensas normales, descrita como **jugosa pero moderada**. El importe exacto queda para la fase de balance y debe ser configurable por datos. La recompensa de campeón se concede una sola vez por región y no se vuelve a pagar al recargar o repetir una pantalla de resultado.

### 14.4 Participantes PWT

El conjunto de participantes del PWT estará formado por los entrenadores que el propietario indique explícitamente. No se incluirán automáticamente todos los entrenadores del juego ni se asumirá que cada entrenador regional participa. La fase clasificatoria seleccionará quién entra al cuadro principal a partir de ese conjunto autorizado. Los equipos PWT son versiones reforzadas independientes de los equipos regionales, con Pokémon de cualquier generación y gimmicks Gen 9 soportados cuando se hayan definido para ese entrenador.

### 14.5 Guardado local e intercambio de partidas

La primera versión utilizará guardado local en el navegador, sin cuentas ni servidor. El jugador podrá **exportar e importar su partida completa en JSON** desde Ajustes.

El JSON incluirá versión de esquema, perfil, saldo y transacciones PB, colección, equipos regionales, progreso, tienda/desbloqueos, historial necesario y estado de modos. La importación debe validar estructura, versión, tipos, rangos e integridad antes de sustituir el guardado actual; mostrar un resumen y pedir confirmación; conservar una copia de seguridad previa y rechazar archivos corruptos o incompatibles sin destruir la partida existente. La exportación/importación no debe permitir duplicar recompensas ni generar compras gratuitas: el archivo representa la partida completa, no una operación para fusionar saldos.

### 14.6 Modo infinito: equipo temporal y curación

El equipo entregado al iniciar una expedición es temporal y pertenece exclusivamente a esa expedición. **Nada de lo obtenido o utilizado durante el modo infinito pasa a la colección permanente**, excepto los PB ganados, que sí se añaden al monedero del jugador.

La única curación permitida durante la expedición ocurre después de derrotar al miniboss del quinto combate y los minibosses sucesivos en cada múltiplo de cinco. No se permite curar al equipo después de los combates normales. El modo termina al perder un combate o al abandonar voluntariamente. Los PB ya confirmados se conservan; el equipo temporal, objetos y cualquier otro progreso de la expedición se descartan al finalizar.

La recompensa en PB de los minibosses debe registrarse de forma idempotente y persistir incluso si se cierra la página inmediatamente después de cobrarla.

### 14.7 Catálogo de Pokémon de la tienda

**Decisión aprobada:** todos los Pokémon y formas incluidos en el catálogo podrán comprarse desde el principio. No se aplican restricciones por fase evolutiva: también se pueden comprar Pokémon que evolucionan y Pokémon en fases previas. Cada Pokémon tendrá su propio precio, que podrá variar según la especie/forma y el criterio de balance que se defina.

La selección actual es provisional y no constituye una lista definitiva. El propietario revisará más adelante el catálogo para indicar qué Pokémon se mantienen y cuáles se retiran. El catálogo y sus precios deben estar definidos como datos editables, sin reglas de precio incrustadas en componentes de UI.

Los Pokémon comprados se añaden a la colección permanente, pero siguen sujetos a las restricciones de generación de la campaña regional; podrán usarse en PWT/infinito solo según las reglas de esos modos.

### 14.8 Preguntas que siguen pendientes

1. ¿Cuál será el importe exacto de PB por ganar cada torneo regional y por derrotar minibosses?
2. ¿Qué lista concreta de entrenadores designa el propietario para el PWT y cuáles entran en la fase clasificatoria?
3. ¿Cuántos combates y qué criterio de clasificación tendrá la fase clasificatoria?
4. ¿Se confirma el formato de 16 participantes, cuatro grupos de cuatro, para el cuadro principal?

### 14.9 Registro de cambios

### 14.10 Dificultades de los torneos regionales

Cada torneo regional ofrece cuatro niveles de dificultad, con identidad visual basada en las Poké Balls:

| Dificultad | Nombre | Disponibilidad |
|---|---|---|
| Poké Ball | Fácil | Disponible desde el principio |
| Super Ball | Normal | Disponible desde el principio |
| Ultra Ball | Difícil | Disponible desde el principio |
| Master Ball | Infernal | Oculta y bloqueada hasta cumplir el requisito de desbloqueo |

**Desbloqueo de Master Ball:** el jugador debe ganar el torneo regional completo en las otras tres dificultades (Poké Ball, Super Ball y Ultra Ball). «Ganar el torneo completo» significa completar la campaña regional correspondiente, incluida la Liga y la victoria final; no cuentan victorias aisladas contra entrenadores.

El progreso y el desbloqueo se registran de forma independiente para cada región. Por ejemplo, ganar las tres dificultades de Kanto desbloquea Master Ball en Kanto, pero no desbloquea Master Ball en Johto ni en ninguna otra región. Las tres dificultades iniciales se pueden completar en cualquier orden. Una vez conseguida una victoria válida en una dificultad, queda registrada permanentemente aunque el jugador repita posteriormente el torneo o pierda otro intento.

La selección de dificultad y sus resultados forman parte de CampaignProgress y del guardado local/exportación JSON. La UI presenta Poké Ball, Super Ball y Ultra Ball desde el principio; Master Ball no aparece como opción seleccionable hasta desbloquearse en esa región.

**La dificultad no cambia el motor de combate:** todos los niveles usan el mismo motor y reglas Gen 9. La diferencia se implementará mediante parámetros de dificultad configurables por datos, como la calidad/optimización de los equipos rivales y el nivel estratégico de la IA. La definición concreta de esos parámetros y su balance se realizará antes de implementar cada dificultad; no se deben alterar las reglas del motor para simular dificultad.

| Fecha | Cambio |
|---|---|
| 23/12/2026 | Se define equipo inicial aleatorio permanente por región, motor Gen 9 universal, recompensa intermedia de 1 PB + curación, premio regional moderado, lista PWT curada por el propietario, guardado local con importación/exportación JSON, reglas de equipo temporal/curación en infinito, catálogo Pokémon comprable desde el principio y cuatro dificultades regionales con desbloqueo independiente de Master Ball. |


---

## 15 · Estado de implementación: perfil, persistencia, tienda y colección (23/12/2026)

**Perfil y persistencia:** [PR #23 — Implement player profile and local save foundation](https://github.com/glmmlh4ck/pokemon-world-challenge/pull/23). **Tienda y colección:** [PR #25 — Add Pokémon shop and permanent collection](https://github.com/glmmlh4ck/pokemon-world-challenge/pull/25). Esta sección recoge ambas entregas de la Fase 1.

### 15.1 Implementado en esta entrega

- Primera visita: creación obligatoria de partida mediante nombre de entrenador (2–20 caracteres) y selección de avatar entre los entrenadores que ya tienen sprite/datos en el proyecto.
- Perfil editable desde la navegación y resumen visible en inicio/cabecera.
- Documento de guardado local `pwc.save`, con `schemaVersion: 1`, perfil, monedero, libro de transacciones, colección, progreso regional e historial.
- Exportación de la partida completa como JSON.
- Importación con validación previa, resumen para el jugador y confirmación explícita. Antes de sustituir la partida se conserva una copia anterior en `pwc.save.backup`; archivos corruptos, integridad incorrecta y versiones desconocidas se rechazan.
- Servicios de dominio para acreditar PB de forma idempotente, gastar sin saldo negativo, añadir Pokémon sin duplicados y comprar Pokémon con débito + incorporación a colección en una única escritura lógica.
- Pruebas de dominio para validación, backup, import/export, recompensas repetidas, compras y colección; pruebas UI para alta y edición del perfil.
- Tienda y colección visuales, con búsqueda, filtros por generación, paginación, sprites y estado de propiedad. El catálogo parte de todas las especies y formas expuestas por la Pokédex Gen 9 del motor.

### 15.2 Límites explícitos

- La primera implementación utiliza `localStorage` como adaptador local síncrono. No hay backend, cuenta online ni sincronización entre dispositivos. Se podrá migrar a IndexedDB si el volumen del historial/colección lo requiere, manteniendo el contrato de guardado y exportación.
- El saldo inicial sigue siendo **0 PB** y todavía no se han conectado recompensas por victorias. Por tanto, la tienda ya permite explorar y muestra los estados correctamente, pero para comprar se necesitan PB acreditados.
- Los precios visibles son una **tabla provisional editable** derivada de estadísticas base y rareza; no se consideran balance definitivo y deberán revisarse antes de activar la economía completa.
- El catálogo marca familias legendarias/singulares y bloquea sus compras hasta registrar cinco victorias completas de la región correspondiente. El contrato de progreso utilizado es `progression.regions[regionId].fullTournamentWins`.
- El dominio valida catálogo, precio vigente, saldo, propiedad y requisito legendario; la UI no puede saltarse estas reglas. Los identificadores de colección se normalizan para impedir duplicados por diferencias de mayúsculas/formato.
- El historial actual de combates existente sigue separado; su integración con el nuevo documento de partida se realizará en una fase posterior, con migración para no perder registros.

### 15.3 Tienda y colección

- La tienda ofrece búsqueda global, filtro por generación (1–9), filtros de propiedad/legendarios y paginación para no renderizar todo el catálogo a la vez.
- Cada tarjeta muestra sprite, forma, generación, tipos, región de origen, precio y estado: comprable, insuficientes PB, adquirido o bloqueado por requisito legendario.
- La colección muestra todos los Pokémon persistentes, con búsqueda y datos recuperados del catálogo.
- Cada especie/forma se compra una sola vez. La compra valida el precio del catálogo en el dominio, registra el débito y añade el Pokémon en una única escritura. No se puede comprar un Pokémon ya poseído ni eludir el requisito de legendarios.
- Los precios actuales son provisionales y se calculan desde el BST y rareza en `src/game/shop.js`; ese módulo es la fuente editable. No se incrustan precios en componentes visuales.
- La tienda excluye las formas Mega y Gigamax/Gigantamax; solo ofrece la forma base de cada especie. Pikachu aparece una única vez, en su forma normal. Las formas base de Pokémon con Mega/Gigamax sí siguen a la venta.
- La navegación principal se limita a Inicio, Combates y Tienda. Perfil/guardado, Pokédex y saco de boxeo se encuentran desde Ajustes; la colección se abre desde la tienda.
- La tarjeta «Desafío Diario» es únicamente una entrada visual a la selección de combates. No existe aún una misión diaria ni una recompensa asociada.

### 15.4 Pendiente

1. Definir y conectar recompensas PB de combates normales, campaña regional y minibosses; no inventar cantidades sin balance aprobado.
2. Revisar y aprobar precios provisionales antes de considerarlos definitivos.
3. Conectar `fullTournamentWins` con el futuro sistema de resultados de campaña regional.
4. Integrar la partida versionada con el progreso regional y el historial de combates sin duplicar ni borrar datos anteriores.
5. Implementar la campaña regional Kanto vertical y la generación de equipo inicial permanente.


## Logros del perfil (primera entrega)

El perfil dispone de una vitrina de logros calculados a partir de la partida local. Los retos de colección y victorias usan rangos progresivos en una única medalla cada uno, en lugar de duplicar logros por hito:
- Coleccionista: Bronce (10), Plata (25), Oro (50), Platino (100), Diamante (250) y Maestro (500) Pokémon distintos.
- Victorioso: Bronce (1), Plata (10), Oro (25), Platino (50), Diamante (100) y Maestro (250) victorias.

Los resultados de combates finalizados se guardan en `history.battles` dentro de `pwc.save`, por lo que las victorias cuentan entre sesiones y se incluyen en exportaciones/importaciones. Los combates de práctica no cuentan. Los rangos son visuales y no otorgan PB.


## 16 · Regla oficial de elegibilidad de Pokémon en torneos regionales (27/12/2026)

<badge>Regla oficial aprobada por el propietario</badge>

### 16.1 Principio

En cada torneo regional, tanto el equipo del jugador como los equipos rivales solo pueden incluir Pokémon cuya **especie base original** pertenezca a la generación correspondiente a esa región.

La generación se determina siguiendo la línea evolutiva hasta su especie base original. **No** se determina por la generación en la que apareció una evolución posterior ni por la generación en la que se introdujo una forma regional.

### 16.2 Qué está permitido

- Evoluciones añadidas en generaciones posteriores, siempre que evolucionen de una especie base de la generación del torneo.
- Formas regionales de especies cuya especie base original pertenezca a esa generación.
- Evoluciones de formas regionales, si la línea evolutiva original se remonta a una especie base de la generación del torneo.
- Se aplica el mismo criterio a los equipos iniciales/regalados, Pokémon comprados, equipos seleccionados por el jugador y equipos de los entrenadores rivales.

### 16.3 Ejemplos oficiales

| Torneo | Permitidos | Motivo |
|---|---|---|
| Kanto (Gen 1) | Steelix, Scizor, Kingdra, Rhyperior | Onix, Scyther, Horsea y Rhyhorn son especies base de Gen 1. |
| Kanto (Gen 1) | Marowak de Alola, Persian de Alola, Arcanine de Hisui, Tauros de Paldea | Marowak, Meowth, Growlithe y Tauros son especies base de Gen 1. |
| Kanto (Gen 1) | Espeon, Umbreon, Sylveon | Eevee es una especie base de Gen 1. |
| Johto (Gen 2) | Corsola de Galar, Typhlosion de Hisui, Overqwil | Corsola, Cyndaquil y Qwilfish son especies base de Gen 2. |

### 16.4 Ejemplos excluidos

- Kanto: Lucario, Garchomp y Zoroark no son válidos porque sus especies base son de generaciones posteriores.
- Johto: Mr. Mime de Galar no es válido porque Mr. Mime es una especie base de Gen 1, no de Gen 2.
- Una forma regional no cambia la generación de origen de su especie base.

### 16.5 Aplicación técnica y prioridad

Esta regla debe aplicarse de forma uniforme en toda vía que pueda introducir un Pokémon en un equipo regional: generación del equipo inicial, selección/cambio de equipo, compras/colección cuando se comprueba la elegibilidad, validación al guardar y validación inmediatamente antes de iniciar un combate. No basta con filtrar la interfaz.

Si una regla, documento o implementación anterior contradice este apartado, prevalece esta regla oficial. El código de elegibilidad se implementó en [PR #63](https://github.com/glmmlh4ck/pokemon-world-challenge/pull/63); los tests de regresión de ese cambio cubren ejemplos válidos y excluidos de Kanto y Johto.

### 16.6 Registro

| Fecha | Cambio |
|---|---|
| 27/12/2026 | Aprobada por el propietario la regla de generación de la especie base original; sustituye el criterio anterior de generación de debut de la forma/evolución. |


## 17 · Preparación de equipos regionales y orden de salida de rivales (27/12/2026)

### 17.1 Selección del equipo del jugador

Antes de comenzar o reiniciar una campaña regional, el jugador elige exactamente seis Pokémon de entre los permitidos por la regla oficial de especie base original (§16). El catálogo muestra en color los Pokémon que ya posee y en gris/bloqueados los que aún no ha adquirido. La pantalla de selección solo sirve para elegir esos seis integrantes: no permite editar movimientos, objetos, habilidades, naturaleza, IVs ni EVs.

La configuración individual se realiza fuera del flujo de entrada al torneo, desde la colección/gestión de Pokémon. Los cambios se guardan en la partida y deben aplicarse al equipo regional al prepararlo para combatir. No se permite reconfigurar Pokémon desde la pantalla de selección de los seis ni durante la campaña.

### 17.2 Pokémon inicial de los rivales

En cada combate regional, el Pokémon que el entrenador rival envía primero se elige aleatoriamente entre los seis integrantes de su equipo. La selección solo altera el orden de salida de ese combate: no cambia los seis integrantes, sus movimientos, objetos, habilidades ni estadísticas. El equipo canónico de cada entrenador se mantiene intacto.

| Fecha | Cambio |
|---|---|
| 27/12/2026 | Aprobada la selección visual de seis Pokémon, la edición de sets fuera del selector regional y la variación aleatoria del Pokémon inicial rival. |
