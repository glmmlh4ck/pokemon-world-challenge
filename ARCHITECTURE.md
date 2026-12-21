# Pokémon World Challenge · ARCHITECTURE

> Documento vivo. Se actualiza en **cada** paso del proyecto. Si el código y este documento discrepan, es un fallo de este documento y se corrige.

| | |
|---|---|
| **Proyecto** | Pokémon World Challenge |
| **Estado actual** | **v0.3: combate por pasos con x2, Ajustes, fuente de píxel y texto de efectos (sobre la pantalla rediseñada de v0.2). Base v0.1: primera versión jugable (Cintia, 6 dificultades, equipo aleatorio, combate real 6v6 en Gen 9, sin mecánicas especiales).** |
| **Última actualización** | 20/12/2026 |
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
