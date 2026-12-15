# Auditoría Técnica, Funcional, de Seguridad (OWASP) y QA — `ipc-platform`

- **Fecha de auditoría:** 6 de diciembre de 2026
- **Alcance:** Monorepo completo (`backend/`, `admin/`, `frontend/`, `prisma/`, `scripts/`, `bruno/` y `docs/`)
- **Modalidad:** Auditoría estática exhaustiva en modo solo lectura (basada estrictamente en evidencia de código real)
- **Roles aplicados:** Arquitecto Full-Stack Senior · Auditor de Seguridad (OWASP ASVS / Top 10) · QA Lead

---

## Índice

1. [Resumen Ejecutivo y Skills Utilizadas](#1-resumen-ejecutivo-y-skills-utilizadas)
   - [1.1. Skills detectadas y aplicadas](#11-skills-detectadas-y-aplicadas)
   - [1.2. Madurez estimada por capa](#12-madurez-estimada-por-capa)
   - [1.3. Estado por módulo de negocio](#13-estado-por-módulo-de-negocio)
   - [1.4. Mapa de endpoints y brechas de consumo (Backend vs Bruno vs Admin vs Público)](#14-mapa-de-endpoints-y-brechas-de-consumo-backend-vs-bruno-vs-admin-vs-público)
   - [1.5. Fortalezas técnicas verificadas](#15-fortalezas-técnicas-verificadas)
2. [Matriz de Hallazgos por Severidad](#2-matriz-de-hallazgos-por-severidad)
   - [Críticos (Bloqueantes): C-01 a C-04](#-crítico-bloqueante-para-producción)
   - [Altos: A-01 a A-09](#-alto)
   - [Medios: M-01 a M-07](#-medio)
   - [Bajos / Mejoras: B-01 a B-03](#-bajo--mejora)
3. [Checklist: ¿Qué falta para terminar la web?](#3-checklist-qué-falta-para-terminar-la-web)
4. [Plan de Acción Priorizado](#4-plan-de-acción-priorizado)

---

## 1. Resumen Ejecutivo y Skills Utilizadas

### 1.1. Skills detectadas y aplicadas

Se escanearon la raíz del repositorio, `backend/`, `admin/`, `frontend/` y `docs/`, junto con [`backend/skills-lock.json`](../backend/skills-lock.json). No existen directorios `.agents/skills/`, `.claude/skills/` ni `.windsurf/skills/` en la raíz, `admin/` ni `frontend/`; las skills instaladas residen en `docs/skills/` y replicadas en `backend/.agents/skills/`, `backend/.claude/skills/` y `backend/.windsurf/skills/`:

| Skill detectada | Ubicación | Aplicación durante la auditoría |
| --- | --- | --- |
| **`ipc-backend-admin`** | [`docs/skills/ipc-backend-admin/SKILL.md`](skills/ipc-backend-admin/SKILL.md) + `references/` (`scope.md`, `security.md`, `architecture.md`, `workflow.md`, `classroomReview.md`) | Contrastación del alcance acordado V1, matriz RBAC (`admin`, `admissions`, `events`), seguridad de sesiones/MFA/recuperación, protección de archivos/CSV, regla obligatoria del átomo `Image` de [`AGENTS.md`](../AGENTS.md) y requisitos operativos previos a producción. |
| **`prisma-orm-setup`** | `backend/.agents/skills/prisma-orm-setup/SKILL.md` (`v7-postgresql.md`, `v7-client-setup.md`) | Revisión de configuración de Prisma ORM 7.10.1 con PostgreSQL, `prisma.config.js`, instanciación singleton de `PrismaClient` y `@prisma/adapter-pg`. |
| **`prisma-upgrade-v7`** | `backend/.agents/skills/prisma-upgrade-v7/SKILL.md` (`driver-adapters.md`, `schema-changes.md`, `prisma-config.md`) | Evaluación del generador legado `prisma-client-js` frente a `prisma-client`, dependencia explícita de `pg`, manejo de variables de entorno y parámetros de pool del driver adapter. |
| **`prisma-client-api`** | `backend/.agents/skills/prisma-client-api/SKILL.md` (`transactions.md`, `raw-queries.md`, `constructor.md`) | Auditoría de transacciones interactivas (`$transaction`), uso seguro de `$queryRaw` parametrizado (`FOR UPDATE` / `SKIP LOCKED`), relaciones, índices faltantes, conteo de consultas por petición y captura de errores (`P2002`). |
| **`prisma-cli`** | `backend/.agents/skills/prisma-cli/SKILL.md` (`migrate-deploy.md`) | Validación del flujo de migraciones hacia producción (`prisma migrate deploy` vs `prisma migrate dev`), exigencia de `SHADOW_DATABASE_URL` e índices parciales en SQL. |
| **`prisma-driver-adapter-implementation`** | `backend/.agents/skills/prisma-driver-adapter-implementation/SKILL.md` | Verificación del modelo de una conexión dedicada por transacción interactiva y comportamiento ante llamadas concurrentes sobre `@prisma/adapter-pg`. |
| `prisma-mongodb-upgrade`, `prisma-compute`, `prisma-postgres-setup`, `prisma-database-setup`, `prisma-postgres` | `backend/.agents/skills/*` | Inspeccionadas y descartadas justificadamente (el proyecto usa PostgreSQL autogestionado, no MongoDB ni Prisma Cloud/Compute, y dos son alias deprecados). |

---

### 1.2. Madurez estimada por capa

| Capa | Madurez (%) | Veredicto técnico breve |
| --- | :---: | --- |
| **Backend (`backend/`)** | **82 %** | Monolito modular limpio en Hono + Prisma + Zod con criptografía robusta (Argon2id, JWT corto de 10 min + refresh rotativo con revocación por reúso, TOTP cifrado con AES-256-GCM, CSRF por HMAC, concurrencia optimista por `version` y 15 suites de pruebas contra PostgreSQL real). **No apto aún para producción** por candado explícito en `env.js`, IP fija tras proxy que bloquearía el rate limiting globalmente, bug en `jsonBody(65536)` que recorta payloads a 16 KiB, pérdida/fuga de portadas en borradores de `careers`, sobreescritura en vivo de PDFs publicados y carpeta `mail/` vacía. |
| **Panel Admin (`admin/`)** | **84 %** | Las 8 secciones del panel (`contenido`, `carreras`, `documentos`, `admision/consultas`, `admision/convocatoria`, `eventos`, `cuentas`, `auditoria`) están operativas, sin datos mockeados y conectadas a la API real. Presenta **fallos puntuales de seguridad/UX**: previsualización de PDFs sin renovación en `401` y bloqueada por popups tras `await`, `useAutoRefresh` manteniendo viva la sesión sin interacción humana, falta de cambio de rol/reactivación de cuentas y 0 pruebas automatizadas sobre el motor de sesiones y componentes. |
| **Frontend Público (`frontend/`)** | **78 %** | Cumple al 100 % la regla institucional del átomo `Image` (cero `<img>` crudos fuera de `atoms/image.jsx`) e integra `SiteContentProvider` con respaldo limpio. Sin embargo, presenta **bugs visibles y brechas pre-lanzamiento**: clic en los puntos del banner de Inicio lanza `TypeError`, errata en portada (*«DESCRUBRE»*), botón *«Contáctanos»* sin acción en Equipo, campos de `/admin/carreras` ignorados en 3 carreras públicas e Inicio, **SEO inexistente** (`<title>web-ipc</title>` fijo en todas las rutas), modales sin trampa de foco/ARIA y recolección activa de datos personales con política de privacidad en borrador y sin casilla de consentimiento. |

---

### 1.3. Estado por módulo de negocio

| Módulo | Backend | Admin (`admin/`) | Público (`frontend/`) | Diagnóstico resumido |
| --- | --- | --- | --- | --- |
| **`auth`** | Completo | Completo | N/A | Login, MFA TOTP + 10 códigos de recuperación, rotación de refresh, CSRF y cambio de contraseña implementados. Falta timeout en `/auth/refresh`, auditoría de logins fallidos y canal de correo (`mail/`). |
| **`admins`** | Parcial-Alto | Parcial-Alto | N/A | Alta por invitación, reemisión, desactivación (protegiendo al último `admin`) y recuperación asistida operativos. Falta exigir reautenticación TOTP en alta/baja, revocar sesiones al emitir recuperación y permitir cambio de rol o reactivación. |
| **`admissions` (campañas)** | Completo | Completo | Completo | Invariante de convocatoria única en PostgreSQL, cierre automático en hora de Lima e historial operativos. `GET /api/v1/admissions/campaign` ejecuta `closeExpired()` con `FOR UPDATE` bloqueante en cada visita pública. |
| **`admissions` (consultas)** | Completo | Completo | Completo | Envío público con `Idempotency-Key`, máquina de estados, toma atómica, notas internas, enlaces WhatsApp/Gmail, CSV seguro y auto-archivado a 30 días. Falta check de consentimiento de privacidad en el formulario público y avisos por correo opcionales. |
| **`events`** | Completo | Completo | Completo | Borradores, destacados, reprogramación/posposición/cancelación, avisos temporales, historial privado y galería paginada operativos. `GET /api/v1/admin/events/:id` no se consume; `evenst.js` mezcla helpers vivos con datos/imágenes mock. |
| **`content`** | Completo (12 bloques) | Completo | Parcial-Alto | Borradores, publicación, descarte, historial de revisiones y restauración funcionando para 12 bloques. `jsonBody(65536)` aplica 16 KiB por bug; textos/slides de `HomeBanner` y secciones de Vida Estudiantil siguen estáticos; valores base usan fotos de `i.pravatar.cc` y redes genéricas. |
| **`documents`** | Con bug | Con bug | Parcial-Alto | Validación binaria `%PDF-`/`%%EOF` y 11 ranuras creadas. Subir reemplazo sobre un documento publicado pisa el PDF público en vivo y borra el archivo previo; vista previa en Admin no renueva en `401` y es bloqueada por el navegador; en `/alumni` no se marcan como referencia los PDFs de muestra. |
| **`careers`** | Con bug crítico | Completo | Incompleto | Guardar borrador de portada en una carrera publicada rompe (`404`) y tras 7 días elimina la portada publicada vigente, filtrando además el borrador. En público, 3 carreras ignoran `duration`, `modality`, `degreeTitle` y `curriculumCycles` (y 2 ignoran `shortSummary` y `highlights`); Contabilidad e Inicio ignoran `title`/`coverImageUrl` publicados. |
| **`media/images`** | Completo | Completo | Completo | Conversión a WebP con `sharp` (máx. 5 MB / 25 MP), biblioteca paginada con conteo de usos y limpieza horaria de huérfanos a 7 días. Cada lectura pública/revalidación `304` lanza 5 consultas SQL sin índices en `imageUrl`/`bannerUrl`. |
| **`audit`** | Parcial-Alto | Parcial-Alto | N/A | Listado filtrable y exportación CSV inmutable operativos. Omite la categoría `ops.*` (`recoverSoleAdmin.js`) en filtros, etiquetas en español y enriquecimiento de cuenta objetivo; faltan índices en `audit_logs`. |

---

### 1.4. Mapa de endpoints y brechas de consumo (Backend vs Bruno vs Admin vs Público)

- **Endpoints del backend sin consumidor en `admin/` ni `frontend/`:**
  - `GET /api/v1/auth/me` ([`backend/src/modules/auth/authRoutes.js#L24-L26`](../backend/src/modules/auth/authRoutes.js#L24-L26)): usado solo en Bruno (`03-me.bru`) y tests; `admin/` restaura sesión mediante `/csrf` + `/refresh`.
  - `GET /api/v1/admin/events/:id` ([`backend/src/modules/events/eventRoutes.js#L74`](../backend/src/modules/events/eventRoutes.js#L74)): ni siquiera exportado en `admin/src/services/events.js`.
  - `GET /api/v1/content/:key` ([`backend/src/modules/content/contentRoutes.js#L37-L40`](../backend/src/modules/content/contentRoutes.js#L37-L40)) y `GET /api/v1/careers/:slug` ([`backend/src/modules/careers/careerRoutes.js#L26-L29`](../backend/src/modules/careers/careerRoutes.js#L26-L29)): `SiteContentProvider` descarga los catálogos completos (`/api/v1/content` y `/api/v1/careers`).
  - `POST /contact` ([`backend/src/app.js#L76`](../backend/src/app.js#L76)): adaptador transicional documentado; el frontend ya consume `POST /api/v1/inquiries`.
- **Endpoints implementados que faltan en la colección `backend/bruno/`:**
  - `GET /api/v1/media/:id`, `GET /api/v1/admin/events`, `GET /api/v1/admin/events/:id`, `PATCH /api/v1/admin/events/:id`, `GET /api/v1/admin/inquiries/assignees`, `GET /api/v1/admin/admissions/campaigns/history`, `PATCH /api/v1/admin/admissions/campaigns/:id`, `POST /api/v1/admin/admissions/campaigns/:id/unpublish`, `POST /api/v1/admin/content/:key/discard-draft`, `GET /api/v1/documents/:slotKey/file`, `POST /api/v1/admin/documents/:slotKey/upload`, `PATCH /api/v1/admin/documents/:slotKey`, `POST /api/v1/admin/documents/:slotKey/unpublish`, `DELETE /api/v1/admin/documents/:slotKey`, `GET /api/v1/admin/careers/:slug`, `PATCH /api/v1/admin/careers/:slug` y `POST /api/v1/admin/careers/:slug/discard-draft`.
- **Infraestructura pendiente / stubs / logs en código:**
  - `backend/src/infrastructure/mail/.gitkeep`: módulo de correo electrónico completamente vacío (sin implementación).
  - Cero comentarios `TODO` / `FIXME` olvidados en código fuente; `console.log` / `console.error` limitados a arranque/jobs/errores en `backend/src/` y avisos puntuales en `useContactForm.js`, `useHoverMenu.js` y `pdfViewerProvide.jsx`.

---

### 1.5. Fortalezas técnicas verificadas

- **Cumplimiento del 100 % de la convención `Image`:** la única etiqueta `<img` de todo el monorepo está en [`frontend/src/components/atoms/image.jsx#L34`](../frontend/src/components/atoms/image.jsx#L34) (reutilizada también en `admin/` vía alias `@ipc/image`), garantizando respaldo institucional `bg-blue-dark` ante ausencia o fallo de carga.
- **RBAC real en API y transacciones:** además de `RoleRoute` en cliente, cada ruta privada valida rol en middleware y revalida la sesión activa y el rol **dentro de la transacción PostgreSQL** (`runAuditedWrite` / `assertAdminSession`).
- **Prevención de Path Traversal y validación binaria:** claves de almacenamiento generadas con UUID (`^[0-9a-f-]{36}\.(webp|pdf)$`), escritura exclusiva `flag: "wx"`, `mode: 0o600`, recodificación completa de imágenes con `sharp` y verificación `%PDF-` / `%%EOF` en documentos.
- **Almacenamiento seguro de credenciales y tokens en cliente:** el `accessToken` vive solo en memoria JS (nunca en `localStorage`/`sessionStorage`), el `refreshToken` viaja en cookie `HttpOnly` + `SameSite=Strict` acotada a `Path=/api/v1/auth`, y los tokens persistidos en BD se guardan como hashes SHA-256 o Argon2id.

---

## 2. Matriz de Hallazgos por Severidad

### 🔴 Crítico (Bloqueante para Producción)

#### [C-01] Candado explícito que impide iniciar el backend con `NODE_ENV=production` y fija `production: false` (`Backend / Configuración y Seguridad`)
- **Ubicación:** [`backend/src/config/env.js#L41-L55`](../backend/src/config/env.js#L41-L55) y [`backend/src/modules/auth/authCookies.js#L4-L18`](../backend/src/modules/auth/authCookies.js#L4-L18)
- **Evidencia:** En `env.js` líneas 41–45 existe un bloqueo intencional de etapa de desarrollo:
  ```js
  if (env.NODE_ENV === "production") {
    throw new Error(
      "Autenticación en desarrollo: revisar despliegue seguro antes de habilitar producción.",
    );
  }
  ```
  Además, en la línea 54 devuelve `production: false` cableado en duro.
- **Impacto:** Es imposible arrancar el backend con `NODE_ENV=production`. Si se intenta desplegar dejando `NODE_ENV=development` para evitar el error, la cookie de sesión `ipc_refresh` se emitirá con `Secure: false` (exponiéndola en conexiones HTTP sin cifrar) y no se exigirá protocolo `https:` en `ADMIN_ORIGIN`.
- **Solución recomendada:** En `env.js`, cuando `env.NODE_ENV === "production"`, validar obligatoriamente `origin.protocol === "https:"`, devolver `production: env.NODE_ENV === "production"` y retirar la excepción una vez configurados HTTPS y el proxy inverso.

---

#### [C-02] Extracción de IP sin soporte de proxy inverso + límites globales bajos provocan denegación de servicio (DoS) inmediata en producción (`Backend / Red y Rate Limiting`)
- **Ubicación:** [`backend/src/index.js#L22-L24`](../backend/src/index.js#L22-L24), [`backend/src/index.js#L38-L45`](../backend/src/index.js#L38-L45) y [`backend/src/modules/auth/authService.js#L30-L48`](../backend/src/modules/auth/authService.js#L30-L48)
- **Evidencia:** `index.js:23` define `clientIp: (c) => getConnInfo(c).remote.address ?? "unknown"` y escucha fijo en `hostname: "127.0.0.1"` (`index.js:41`). Al desplegar detrás de un proxy inverso del mismo origen (Nginx, Caddy, Cloudflare), `remote.address` será `127.0.0.1` para **absolutamente todos los clientes**. A esto se suman topes globales reducidos en `authService.js`: `global-auth` (`200` / 15 min) e `inquiry-global` (`100` / 15 min), e IP-buckets como `inquiry-ip:<ip>` (`5` / 15 min) e `ip:<ip>` (`30` / 15 min).
- **Impacto:**
  1. En cuanto **5 visitantes distintos** envíen el formulario público de admisión en un lapso de 15 minutos, todos compartirán `inquiry-ip:127.0.0.1` y **toda la captación de postulantes quedará bloqueada con `429 TOO_MANY_ATTEMPTS`**.
  2. Bastan 30 peticiones agregadas a rutas de `/api/v1/auth/*` para bloquear el acceso administrativo a todo el personal.
  3. Incluso con IP real corregida, 7 IPs externas lanzando 30 peticiones cada una agotan `global-auth` (200) y provocan DoS global de autenticación. Asimismo, `hostname: "127.0.0.1"` impide recibir tráfico si el backend corre en un contenedor Docker separado del proxy.
- **Solución recomendada:** Incorporar `HOST` (por defecto `127.0.0.1`) y `TRUST_PROXY` en `env.js`; extraer la IP real desde `X-Forwarded-For` / `X-Real-IP` únicamente cuando el socket provenga de un proxy confiable; ampliar el tope `global-auth` y separar el rate limit de endpoints públicos (`/login`, `/mfa/verify`, `/activate`, `/recovery/complete`) respecto de operaciones administrativas ya autenticadas.

---

#### [C-03] Guardar un borrador en Carreras (`careers`) rompe la portada publicada en vivo (`404`), expone públicamente el borrador y permite que `imageCleanup` borre la imagen publicada (`Backend / Careers & Media`)
- **Ubicación:** [`backend/src/modules/careers/careerRepository.js#L46-L55`](../backend/src/modules/careers/careerRepository.js#L46-L55), [`backend/src/modules/careers/careerRepository.js#L156-L167`](../backend/src/modules/careers/careerRepository.js#L156-L167), [`backend/src/modules/media/imageRepository.js#L141-L145`](../backend/src/modules/media/imageRepository.js#L141-L145) y [`backend/src/modules/media/imageMaintenanceRepository.js#L37-L40`](../backend/src/modules/media/imageMaintenanceRepository.js#L37-L40)
- **Evidencia:** A diferencia de `ContentBlock` (que mantiene arreglos separados `draftMediaIds` y `publishedMediaIds`), el modelo `Career` solo tiene una columna escalar `coverImageUrl`. Cuando una carrera ya está publicada (`published: true`, `publishedData.coverImageUrl = "/api/v1/media/UUID_PUBLICADA"`) y el administrador guarda un borrador (`saveDraft`) cambiando o quitando la foto (`UUID_BORRADOR`), `summaryFields(data)` sobrescribe `careers.coverImageUrl = "/api/v1/media/UUID_BORRADOR"` manteniendo `published: true`.
- **Impacto:**
  1. **Caída inmediata de imagen en la web pública:** los visitantes reciben `publishedData.coverImageUrl` (`UUID_PUBLICADA`), pero `imageRepository.isPublished()` consulta `where: { coverImageUrl: mediaUrl, published: true }`, devuelve `false` y el endpoint `/api/v1/media/UUID_PUBLICADA` responde **`404 IMAGE_NOT_FOUND`**.
  2. **Fuga de información privada:** `/api/v1/media/UUID_BORRADOR` pasa a evaluarse como pública (`200 OK` sin token) pese a ser solo un borrador no publicado.
  3. **Pérdida irreversible de archivo:** `imageMaintenanceRepository.claim()` solo protege `career.coverImageUrl`; pasados 7 días (`MEDIA_RETENTION_DAYS`), el job `imageCleanup` **borra físicamente del disco y de PostgreSQL la portada publicada en vivo**. Si luego se descarta el borrador (`discardDraft`), la portada original ya no existe.
- **Solución recomendada:** Añadir `publishedCoverImageUrl` (o `draftMediaIds` / `publishedMediaIds`) en `careers` mediante migración Prisma; consultar `publishedCoverImageUrl` en `imageRepository.isPublished()` y proteger tanto la referencia de borrador como la publicada en `imageMaintenanceRepository.claim()`.

---

#### [C-04] `prisma.config.js` exige `SHADOW_DATABASE_URL` siempre presente, impidiendo ejecutar `prisma migrate deploy` en producción y CI/CD (`Backend / Prisma CLI & Deploy`)
- **Ubicación:** [`backend/prisma.config.js#L16-L19`](../backend/prisma.config.js#L16-L19) y [`backend/package.json#L13-L18`](../backend/package.json#L13-L18)
- **Evidencia:** En `backend/prisma.config.js:18` se usa `shadowDatabaseUrl: env("SHADOW_DATABASE_URL")`. En Prisma 7 (`prisma/config`), el helper `env()` lanza error fatal al cargar el archivo si la variable no existe en el entorno, incluso para comandos que no usan shadow DB (`prisma generate`, `prisma migrate status`, `prisma migrate deploy`). Además, `backend/package.json` solo incluye `"db:migrate": "prisma migrate dev"` y carece de un script de despliegue de producción (`prisma migrate deploy`).
- **Impacto:** El pipeline de build/despliegue en producción fallará al generar el cliente o aplicar migraciones a menos que se aprovisione artificialmente una base de datos shadow en el entorno productivo.
- **Solución recomendada:** Cambiar la línea 18 de `backend/prisma.config.js` a `shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL || undefined` y añadir `"db:deploy": "prisma migrate deploy"` en `backend/package.json` y `package.json` raíz (conforme a la skill `prisma-cli`).

---

### 🟠 Alto

#### [A-01] Llamada errónea `jsonBody(65536)` aplica el límite por defecto de 16 KiB en vez de 64 KiB en Contenido y Carreras (`Backend / Content & Careers`)
- **Ubicación:** [`backend/src/middleware/requestBody.js#L22`](../backend/src/middleware/requestBody.js#L22), [`backend/src/modules/content/contentRoutes.js#L18`](../backend/src/modules/content/contentRoutes.js#L18) (`#L61`) y [`backend/src/modules/careers/careerRoutes.js#L15`](../backend/src/modules/careers/careerRoutes.js#L15) (`#L50`)
- **Evidencia:** `requestBody.js:22` declara `export const jsonBody = ({ maxBytes = 16 * 1024 } = {}) => [requireJson, limitBody(maxBytes)];` (espera un objeto de opciones), pero `contentRoutes.js:61` llama `...jsonBody(CONTENT_JSON_LIMIT)` y `careerRoutes.js:50` llama `...jsonBody(CAREER_JSON_LIMIT)` pasando el número `65536` directamente. En JavaScript `(65536).maxBytes` es `undefined`, activando el fallback de `16 * 1024` bytes.
- **Impacto:** Cualquier guardado o publicación legítima que supere 16 KiB (por ejemplo, `privacy.policy` con hasta 12 secciones de 1500 caracteres, `about.team` con hasta 24 docentes y asignaturas, o una carrera con sus 8 ciclos completos) será rechazada con **`413 BODY_TOO_LARGE`**.
- **Solución recomendada:** Invocar `jsonBody({ maxBytes: CONTENT_JSON_LIMIT })` y `jsonBody({ maxBytes: CAREER_JSON_LIMIT })`, y admitir también un parámetro numérico en `jsonBody` por seguridad defensiva.

---

#### [A-02] «Reemplazar PDF» en un documento publicado sobrescribe inmediatamente el archivo público en vivo y destruye el PDF anterior (`Backend + Admin / Documents`)
- **Ubicación:** [`backend/src/modules/documents/documentRepository.js#L158-L176`](../backend/src/modules/documents/documentRepository.js#L158-L176), [`backend/src/modules/documents/documentService.js#L66-L68`](../backend/src/modules/documents/documentService.js#L66-L68), [`admin/src/components/organisms/documents/documentsPanel.jsx#L99`](../admin/src/components/organisms/documents/documentsPanel.jsx#L99) y [`admin/src/components/molecules/documents/documentSlotCard.jsx#L227`](../admin/src/components/molecules/documents/documentSlotCard.jsx#L227)
- **Evidencia:** `DocumentsPanel` indica al usuario: *«Los archivos nuevos quedan en borrador privado hasta que pulses Publicar»*. Sin embargo, `DocumentSlotCard` mantiene activo el botón «Reemplazar PDF» cuando `doc.published === true`, y `documentRepository.upsertUpload` actualiza `storageKey`, `fileName`, `sizeBytes` y `sha256` sin cambiar `published` a `false`, tras lo cual `documentService.js:67` borra del disco `replacedStorageKey`.
- **Impacto:** Subir un PDF en una ranura publicada reemplaza al instante el documento visible para todo el público sin revisión previa y elimina permanentemente la versión oficial anterior.
- **Solución recomendada:** Bloquear `upload` con `409 DOCUMENT_PUBLISHED` mientras la ranura esté publicada (exigiendo pulsar «Retirar» primero, igual que en Eventos), o separar `draftStorageKey` y `publishedStorageKey` en el modelo `Document`.

---

#### [A-03] Vista previa de PDF en Admin no renueva token ante `401` y es bloqueada por los navegadores al abrir ventana tras `await` (`Admin / Documents`)
- **Ubicación:** [`admin/src/services/documents.js#L64-L75`](../admin/src/services/documents.js#L64-L75) y [`admin/src/components/organisms/documents/documentsPanel.jsx#L76-L89`](../admin/src/components/organisms/documents/documentsPanel.jsx#L76-L89)
- **Evidencia:**
  1. `fetchDocumentBlob` (`documents.js:71-73`) lanza `new Error("No se pudo abrir la vista previa del PDF.")` sin asignar `error.status = response.status`. Por ello `authenticated()` (`postAuthenticatedAuth.js:18`) no reconoce el `401` y no refresca el JWT vencido.
  2. `handlePreview` (`documentsPanel.jsx:80-82`) ejecuta `window.open(url, "_blank", "noopener,noreferrer")` **después** de esperar la descarga completa de `await fetchDocumentBlob(doc.fileUrl)`.
- **Impacto:** En Safari, Firefox y Chrome, si la descarga del PDF tarda más de ~1–2 segundos (o requiere refresh), expira la activación transitoria del usuario y el navegador bloquea silenciosamente `window.open`, dejando al administrador sin vista previa ni mensaje explicativo.
- **Solución recomendada:** Añadir `error.status = response.status` en `fetchDocumentBlob` y renderizar la vista previa dentro de un modal `<dialog>` con `<iframe src={url}>` en el propio panel (o abrir la pestaña antes del `await`).

---

#### [A-04] Creación/desactivación de cuentas sin reautenticación MFA, sesiones no revocadas al emitir recuperación y ausencia de cambio de rol o reactivación (`Backend + Admin / Auth & Accounts`)
- **Ubicación:** [`backend/src/modules/auth/accountRoutes.js#L16-L45`](../backend/src/modules/auth/accountRoutes.js#L16-L45), [`backend/src/modules/auth/invitationService.js#L4-L15`](../backend/src/modules/auth/invitationService.js#L4-L15) y [`backend/src/modules/auth/repositories/accountRecoveryRepository.js#L65-L81`](../backend/src/modules/auth/repositories/accountRecoveryRepository.js#L65-L81)
- **Evidencia:**
  1. Mientras `/password/change`, `/recovery/codes` y `/recovery/issue` exigen `reauthSchema` (contraseña actual + código TOTP nuevo), `/register` (que permite crear una cuenta `admin` y devuelve `activationToken` en claro en el JSON) y `/accounts/deactivate` solo exigen JWT + CSRF.
  2. `issueRecovery` (`accountRecoveryRepository.js:73`) guarda `resetHash` pero no ejecuta `revokeAccess(tx, target.id)` en ese momento (las sesiones siguen vivas hasta que el usuario complete la recuperación).
  3. No existen endpoints ni UI para cambiar el rol de una cuenta ni para reactivar una cuenta desactivada (su correo queda bloqueado permanentemente por `409 ACCOUNT_EXISTS` en registro y `409 ACCOUNT_DEACTIVATED` en reemisión).
- **Impacto:** Un equipo desbloqueado con sesión `admin` permite a un tercero crear y activar otro `admin` persistente sin conocer la contraseña ni el TOTP del titular; en operación diaria, desactivar una cuenta por error o licencia temporal inutiliza definitivamente ese correo institucional.
- **Solución recomendada:** Exigir `reauthSchema` en `/register` y `/accounts/deactivate`, llamar `revokeAccess` al emitir un código en `issueRecovery`, y añadir endpoints autenticados con reautenticación para cambio de rol y reactivación asistida.

---

#### [A-05] Brecha de integración en Carreras: campos editables y publicables en `/admin/carreras` son ignorados en 3 páginas públicas y en Inicio (`Frontend + Admin / Careers`)
- **Ubicación:** [`admin/src/components/molecules/careers/careerEditor.jsx#L116-L359`](../admin/src/components/molecules/careers/careerEditor.jsx#L116-L359), [`businessAdministrationPage.jsx#L31-L48`](../frontend/src/components/pages/careers/administration/businessAdministrationPage.jsx#L31-L48), [`computerSciencePage.jsx#L35-L52`](../frontend/src/components/pages/careers/computerScience/computerSciencePage.jsx#L35-L52), [`languageTranslationPage.jsx#L34-L46`](../frontend/src/components/pages/careers/languageTranslation/languageTranslationPage.jsx#L34-L46), [`accountingHero.jsx#L12-L18`](../frontend/src/components/organisms/careers/accounting/accountingHero.jsx#L12-L18) y [`homeCareers.jsx#L43-L54`](../frontend/src/components/organisms/home/homeCareers.jsx#L43-L54)
- **Evidencia:** `/admin/carreras` permite editar y publicar `title`, `shortSummary`, `duration`, `modality`, `degreeTitle`, `coverImageUrl`, `highlights` y `curriculumCycles` para las 4 carreras. Al revisar los consumidores públicos:
  - **Computación (`/career/computer-science`)** y **Traducción (`/career/language-translation`)** ignoran `shortSummary`, `duration`, `modality`, `degreeTitle`, `highlights` y `curriculumCycles`.
  - **Administración (`/career/administration`)** ignora `duration`, `modality`, `degreeTitle` y `curriculumCycles`.
  - **Contabilidad (`/career/accounting`)** usa `AccountingHero` con `CONTABILIDAD.webp` y título estáticos, ignorando `title` y `coverImageUrl` publicados.
  - **Inicio (`/`)** renderiza `CareersSection` y `CareersCarousel` desde `frontend/src/data/careers.js`, ignorando títulos y portadas publicados.
- **Impacto:** El administrador edita mallas, resúmenes, duración o portadas en el panel, recibe aviso de *«Información de la carrera publicada en el sitio web»*, pero el sitio público sigue mostrando los textos fijos del código.
- **Solución recomendada:** Conectar todos los campos publicados en las 4 páginas de carreras (incluyendo sección opcional de ciclos cuando `curriculumCycles.length > 0`), en `AccountingHero` y en el catálogo de Inicio.

---

#### [A-06] `TypeError` al pulsar los puntos del carrusel de Inicio, erratas ortográficas en portada y botón «Contáctanos» sin handler en Equipo (`Frontend Público / Inicio y Nosotros`)
- **Ubicación:** [`frontend/src/components/organisms/home/banner.jsx#L19-L26`](../frontend/src/components/organisms/home/banner.jsx#L19-L26) (`#L84-L90`), [`frontend/src/components/molecules/shared/dots.jsx#L32`](../frontend/src/components/molecules/shared/dots.jsx#L32), [`frontend/src/components/organisms/aboutUs/ourTeam.jsx#L81`](../frontend/src/components/organisms/aboutUs/ourTeam.jsx#L81) y [`frontend/src/components/molecules/aboutUs/cardOurTeam.jsx#L92-L104`](../frontend/src/components/molecules/aboutUs/cardOurTeam.jsx#L92-L104)
- **Evidencia:**
  1. `HomeBanner` (`banner.jsx:84-90`) renderiza `<Dost dots={SLIDES} next={next} current={current} ... />` omitiendo la prop `goTo`. Al hacer clic en cualquier punto indicador, `dots.jsx:32` ejecuta `onClick={() => goTo(i)}` y lanza **`Uncaught TypeError: goTo is not a function`**. Además lee `isDragging` (`banner.jsx:22`), que `useCarousel` no retorna.
  2. `banner.jsx:19-20` define `const cta = "¡Tú futuro comienza Aquí!"` y `const title = "DESCRUBRE NUESTRAS CARRERAS"` (*DESCRUBRE* en lugar de *DESCUBRE*, y *Tú* con tilde en vez de *Tu*).
  3. `OurTeam` (`ourTeam.jsx:81`) renderiza `<CardOurTeam {...grad} />` sin prop `onContact`; el botón naranja «Contáctanos» (`cardOurTeam.jsx:94`) ejecuta `onContact?.(...)` sin efecto alguno.
- **Impacto:** Errores funcionales y ortográficos inmediatos en la página principal y en Nosotros.
- **Solución recomendada:** Desestructurar `goTo` de `useCarousel` y pasarlo a `<Dost />` en `HomeBanner`, corregir los textos de portada y conectar `onContact` en `OurTeam` al modal de contacto (`ModalMessage`).

---

#### [A-07] Formulario público recolecta datos personales sin consentimiento de privacidad, con aviso legal en borrador y avatares externos `i.pravatar.cc` (`Frontend + Backend / Privacidad y Contenido`)
- **Ubicación:** [`frontend/src/components/molecules/shared/contactForm.jsx#L57-L115`](../frontend/src/components/molecules/shared/contactForm.jsx#L57-L115), [`backend/src/modules/inquiries/inquirySchema.js#L7-L36`](../backend/src/modules/inquiries/inquirySchema.js#L7-L36), [`backend/src/modules/content/contentCatalog.js#L47-L53`](../backend/src/modules/content/contentCatalog.js#L47-L53) y [`backend/src/modules/content/contentCatalogStage2.js#L53-L161`](../backend/src/modules/content/contentCatalogStage2.js#L53-L161) (`#L218-L244`)
- **Evidencia:**
  1. `ContactForm` almacena nombre, correo, teléfono y dirección en PostgreSQL sin incluir casilla de aceptación ni enlace a `/privacy`, mientras `/privacy` muestra por defecto: *«Esta propuesta aún no es una política definitiva... No utilices esta versión como autorización para recoger datos»*.
  2. Los catálogos por defecto de `about.team` y `alumni.graduates` apuntan a `https://i.pravatar.cc/300?img=...` (filtrando IPs de visitantes a un servicio externo y mostrando fotografías y métricas de muestra como *«12,500+ Egresados Titulados»*), y `site.contact` trae `email: ""` y URLs genéricas `https://facebook.com`, `https://instagram.com`, `https://tiktok.com`.
- **Impacto:** Incumplimiento de deberes de consentimiento informado (Ley N.° 29733 — Protección de Datos Personales en Perú) y riesgo reputacional si se despliega sin sustituir los datos ficticios.
- **Solución recomendada:** Añadir checkbox obligatorio de aceptación con enlace a `/privacy` en `ContactForm` y `publicInquiryInput`, cambiar los `photoUrl` por defecto de `pravatar.cc` a `""` (usando el fondo institucional `Image` hasta subir fotos reales) y publicar la política de privacidad y redes definitivas antes de salir a producción.

---

#### [A-08] Pool de PostgreSQL limitado a `max: 5` conexiones junto con escrituras `lastSeenAt` en cada lectura autenticada y 5 queries por imagen (`Backend / Prisma & Rendimiento`)
- **Ubicación:** [`backend/src/infrastructure/database/prisma.js#L4-L8`](../backend/src/infrastructure/database/prisma.js#L4-L8), [`backend/src/modules/auth/repositories/sessionRepository.js#L33-L53`](../backend/src/modules/auth/repositories/sessionRepository.js#L33-L53), [`backend/src/modules/media/imageRepository.js#L127-L155`](../backend/src/modules/media/imageRepository.js#L127-L155) y [`backend/src/modules/admissions/admissionCampaignRepository.js#L71-L73`](../backend/src/modules/admissions/admissionCampaignRepository.js#L71-L73)
- **Evidencia:**
  1. `PrismaPg` se configura con `max: 5` conexiones (`prisma.js:6`).
  2. Cada petición autenticada ejecuta un `UPDATE sessions SET "lastSeenAt" = now` + `SELECT` (`sessionRepository.js:35-50`), generando contención de fila cuando el panel solicita en paralelo 12 miniaturas privadas en `MediaLibraryBrowser`.
  3. `GET /api/v1/media/:id` usa `Cache-Control: public, no-cache` y en cada revalidación (incluso cuando devuelve `304 Not Modified`) ejecuta 5 consultas SQL (`event`, `admissionCampaign`, `contentBlock`, `career`, `image`) sin índices sobre `events.imageUrl` ni `admission_campaigns.bannerUrl`.
  4. `GET /api/v1/admissions/campaign` llama a `maintenance.closeExpired()` en cada visita pública, usando `FOR UPDATE` bloqueante (`admissionCampaignMaintenanceService.js:21`) en lugar de `FOR UPDATE SKIP LOCKED`.
- **Impacto:** Durante picos de campaña de admisión, el pool de 5 conexiones puede agotarse en pocos segundos y provocar errores `500 INTERNAL_ERROR` por timeout de conexión (`5000 ms`).
- **Solución recomendada:** Hacer configurable el tamaño del pool (`DB_POOL_MAX`, ej. `15–20`), actualizar `lastSeenAt` únicamente cuando hayan pasado `>= 60 s`, indexar `imageUrl`/`bannerUrl` (o mantener un booleano/contador de publicación en `images`), y cambiar `FOR UPDATE` por `FOR UPDATE SKIP LOCKED` en `admissionCampaignMaintenanceService.js` retirando la escritura del `GET` público.

---

#### [A-09] Ausencia total de SEO técnico en el frontend público y falta de `noindex` en el panel administrativo (`Frontend + Admin / SEO`)
- **Ubicación:** [`frontend/index.html#L1-L13`](../frontend/index.html#L1-L13) y [`admin/index.html#L1-L14`](../admin/index.html#L1-L14)
- **Evidencia:** `frontend/index.html:7` conserva `<title>web-ipc</title>` (plantilla inicial de Vite), sin `<meta name="description">`, OpenGraph (`og:title`, `og:description`, `og:image`), `canonical`, `robots.txt` ni `sitemap.xml`. Ninguna página en `frontend/src/` actualiza `document.title`. En contraste, `admin/index.html` no incluye `<meta name="robots" content="noindex, nofollow" />`.
- **Impacto:** Todas las URLs públicas del instituto aparecerán en Google y pestañas del navegador como `web-ipc`, sin extracto descriptivo ni tarjeta visual al compartirse por WhatsApp/redes, mientras `/admin/` queda expuesto a indexación por rastreadores.
- **Solución recomendada:** Definir metadatos institucionales base en `frontend/index.html`, incorporar un hook `usePageMeta({ title, description })` en cada ruta de `frontend/src/components/pages/`, crear `robots.txt` (con `Disallow: /admin/`) y `sitemap.xml` en `frontend/public/`, y añadir `<meta name="robots" content="noindex, nofollow" />` en `admin/index.html`.

---

### 🟡 Medio

#### [M-01] `/auth/refresh` sin timeout de red puede congelar el lock de sesión entre pestañas, y `useAutoRefresh` renueva sesiones inactivas (`Admin / Session Management`)
- **Ubicación:** [`admin/src/services/authRequest.js#L10-L12`](../admin/src/services/authRequest.js#L10-L12), [`admin/src/services/session/sessionTimers.js#L52-L57`](../admin/src/services/session/sessionTimers.js#L52-L57), [`admin/src/services/session/parseSession.js#L23`](../admin/src/services/session/parseSession.js#L23) y [`admin/src/hooks/useAutoRefresh.js#L18-L22`](../admin/src/hooks/useAutoRefresh.js#L18-L22)
- **Evidencia:**
  1. `authRequest.js:10` define `AbortSignal.timeout(30_000)` para `auth/mfa/verify`, `auth/csrf` y `auth/logout`, pero deja `signal: undefined` en `auth/refresh` y `auth/login`. Como `refreshSession` corre dentro de `navigator.locks.request("ipc-admin-auth")` (o la cola única del `SharedWorker`), una conexión TCP colgada bloquea indefinidamente todas las pestañas del panel.
  2. `useAutoRefresh` consulta cada 30 s en `AdmissionsPanel` y `AuditPanel` mediante `authenticated()`, renovando automáticamente el JWT cada 10 min y actualizando `session.lastSeenAt` en PostgreSQL sin actividad humana; además, `sessionTimers.js:55` iguala `lastActivityAt` a `data.session.obtainedAt` en las pestañas receptoras del `BroadcastChannel`.
  3. `parseSession.js:23` fija `expiresAt: now + expiresIn * 1000` sin margen de reloj, causando `401` innecesarios en el borde de los 10 minutos.
- **Impacto:** Riesgo de bloqueo transversal entre pestañas ante caídas parciales de red y prolongación artificial de `lastSeenAt` en monitores desatendidos.
- **Solución recomendada:** Aplicar `AbortSignal.timeout(30_000)` a todas las llamadas de `authRequest.js`, restar 15 s de margen a `expiresAt`, no modificar `lastActivityAt` al recibir mensajes `type: "session"` y pausar `useAutoRefresh` tras X minutos sin interacción real del usuario.

---

#### [M-02] Categoría `ops.*` omitida en Auditoría y ausencia de trazabilidad para intentos fallidos de login (`Backend + Admin / Audit & Auth`)
- **Ubicación:** [`backend/scripts/issueSoleAdminRecovery.js#L20`](../backend/scripts/issueSoleAdminRecovery.js#L20), [`backend/src/modules/audit/auditSchema.js#L3-L14`](../backend/src/modules/audit/auditSchema.js#L3-L14), [`backend/src/modules/audit/auditRepository.js#L20-L22`](../backend/src/modules/audit/auditRepository.js#L20-L22), [`admin/src/helpers/auditMeta.js#L37-L260`](../admin/src/helpers/auditMeta.js#L37-L260) y [`backend/src/modules/auth/loginService.js#L7-L15`](../backend/src/modules/auth/loginService.js#L7-L15)
- **Evidencia:** `issueSoleAdminRecovery.js` inserta acciones `ops.password_recovery_issued` y `ops.factor_recovery_issued`, pero `"ops"` no está en `AUDIT_CATEGORIES` (`auditSchema.js`), `isAccountTargetAction` (`auditRepository.js:21`) no enriquece `targetAdmin` para `ops.*`, y `auditMeta.js` carece de etiquetas/severidad para ambas acciones. Por otro lado, `loginService.js:7` descarta `requestId` y no registra fallos de autenticación en `audit_logs`.
- **Impacto:** Las recuperaciones de emergencia por consola quedan sin pestaña filtrable, sin nombre de la cuenta recuperada y con severidad `neutral` en `/admin/auditoria`; además no queda rastro en auditoría de ataques de fuerza bruta contra cuentas válidas.
- **Solución recomendada:** Incluir `"ops"` en `AUDIT_CATEGORIES`, `isAccountTargetAction` y `auditMeta.js` (con severidad `danger`), y auditar fallos de credenciales/MFA sobre cuentas existentes.

---

#### [M-03] Límite por correo `account:<email>` sin vínculo a IP permite bloquear selectivamente a un administrador (`Backend / Auth Rate Limit`)
- **Ubicación:** [`backend/src/modules/auth/loginService.js#L8`](../backend/src/modules/auth/loginService.js#L8)
- **Evidencia:** Antes de verificar contraseña, `loginService.js:8` aplica `repository.limit(digest("account:" + data.email), 10, 15 * 60_000)`.
- **Impacto:** Cualquier atacante externo que conozca el correo de un administrador puede enviar 10 peticiones inválidas cada 15 minutos desde distintas IPs y negar el acceso legítimo al titular de forma indefinida (`429`).
- **Solución recomendada:** Aplicar el límite estricto a la tupla `digest("account-ip:" + data.email + ":" + ip)` (ej. 5/15 min) con limpieza al autenticar, manteniendo un umbral global por cuenta mucho más holgado para proteger Argon2id.

---

#### [M-04] Acumulación indefinida en tablas de sesiones/rate-limits, índices faltantes y FKs omitidas en `schema.prisma` (`Backend / Base de Datos y Prisma`)
- **Ubicación:** [`backend/prisma/schema.prisma#L48-L167`](../backend/prisma/schema.prisma#L48-L167) (`#L110-L129`, `#L185-L210`, `#L258-L343`) y `backend/src/jobs/`
- **Evidencia:**
  1. No hay job de purga para filas vencidas en `auth_rate_limits`, `sessions`, `refresh_tokens`, `mfa_challenges` ni `activations`.
  2. `AuditLog` (`schema.prisma:110-120`) solo tiene `@@index([createdAt])`: carece de índices en `actorId` y `[action, createdAt]`, y calcula conteos por módulo mediante `GROUP BY split_part(action, '.', 1)` sobre toda la tabla en cada listado (`auditRepository.js:67-71`).
  3. `Inquiry` no tiene índice `[status, resolvedAt]` para la consulta de `inquiryAutoArchive`.
  4. El índice parcial único `admission_campaigns_single_current_idx` existe únicamente en SQL manual (`20261119150623_refine_admission_campaign_lifecycle/migration.sql:31-33`) sin comentario ni representación en `schema.prisma`, y `EventChange.actorId`, `ContentBlock.updatedById/publishedById`, `ContentRevision.actorId`, `Document.uploadedById` y `Career.updatedById` carecen de FK `@relation(..., onDelete: SetNull)` hacia `Admin`.
- **Impacto:** Crecimiento continuo de tablas transitorias y degradación de latencia conforme aumenten los registros de auditoría y eventos.
- **Solución recomendada:** Crear un job diario de limpieza de tablas de auth vencidas y generar una migración Prisma añadiendo los índices faltantes y relaciones opcionales `SetNull`.

---

#### [M-05] Deficiencias de accesibilidad (a11y) en modales/carruseles y renderizado simultáneo de todas las páginas en `PdfViewerModal` (`Frontend Público / UX, a11y y Rendimiento`)
- **Ubicación:** [`frontend/src/components/modals/modalMessage.jsx#L4-L17`](../frontend/src/components/modals/modalMessage.jsx#L4-L17), [`frontend/src/components/organisms/shared/pdfViewerModal.jsx#L49-L95`](../frontend/src/components/organisms/shared/pdfViewerModal.jsx#L49-L95) (`#L133-L136`, `#L222-L235`), [`frontend/src/hooks/modal/useDialogFocus.js#L7-L9`](../frontend/src/hooks/modal/useDialogFocus.js#L7-L9) y [`frontend/src/components/organisms/aboutUs/ourTeam.jsx#L58-L85`](../frontend/src/components/organisms/aboutUs/ourTeam.jsx#L58-L85)
- **Evidencia:**
  1. `ModalMessage` y `PdfViewerModal` no declaran `role="dialog"`, `aria-modal="true"`, cierre con tecla `Escape` ni trampa de foco (`useDialogFocus`). Los botones de página anterior/siguiente en `PdfViewerModal` (`#L287`, `#L330`) no tienen `aria-label` ni `title`.
  2. `useDialogFocus.js:8` excluye `select:not([disabled])` y `textarea:not([disabled])` del ciclo de tabulación.
  3. `PdfViewerModal` renderiza simultáneamente `<Page>` en `<canvas>` para **todas** las páginas del documento (`Array.from({ length: numPages })`) y fuerza un doble montaje con `setTimeout(..., 0)` incluso en producción (`#L133-L136`).
  4. `OurTeam` no añade `inert` ni `aria-hidden="true"` a las tarjetas clonadas del carrusel (`extendedSlides`) y no detiene el autoplay con `prefers-reduced-motion`.
- **Impacto:** Navegación por teclado incompleta, problemas para lectores de pantalla y riesgo de saturar memoria en teléfonos móviles al abrir planes de estudio extensos.
- **Solución recomendada:** Unificar modales con `role="dialog"`, `aria-modal="true"`, `Escape` y `useDialogFocus` completo; renderizar solo la página activa (o ventana cercana) en `PdfViewerModal` acotando el workaround de StrictMode a `import.meta.env.DEV`; marcar clones como `inert` en `OurTeam`.

---

#### [M-06] Logs de error sin código diagnóstico interno y ausencia de endpoint `/api/v1/health` con verificación de BD (`Backend / Observabilidad y Ops`)
- **Ubicación:** [`backend/src/middleware/errors.js#L24-L26`](../backend/src/middleware/errors.js#L24-L26), [`backend/src/jobs/imageCleanup.js#L12`](../backend/src/jobs/imageCleanup.js#L12), [`backend/src/jobs/inquiryAutoArchive.js#L16`](../backend/src/jobs/inquiryAutoArchive.js#L16), [`backend/src/jobs/admissionCampaignAutoFinish.js#L16-L18`](../backend/src/jobs/admissionCampaignAutoFinish.js#L16-L18) y [`backend/src/app.js#L98-L103`](../backend/src/app.js#L98-L103)
- **Evidencia:** `handleError` oculta correctamente detalles internos en la respuesta HTTP `500`, pero en `console.error` solo registra `{ event: "request_failed", requestId }` omitiendo `error.name` y `error.code` (lo mismo ocurre en los `.catch()` vacíos de los 3 jobs). Además, `app.js` solo expone `GET /` estático sin comprobar conectividad real con PostgreSQL.
- **Impacto:** Ceguera operativa ante errores de infraestructura en producción (ej. disco lleno, permisos en `MEDIA_DIRECTORY` o códigos Prisma `P2024`/`P1001`) y ausencia de sonda de readiness para monitoreo o reverse proxy.
- **Solución recomendada:** Incluir `errorName: error?.name` y `errorCode: error?.code` en los logs JSON del servidor/jobs (sin volcar SQL ni payloads) y añadir `GET /api/v1/health` ejecutando `SELECT 1`.

---

#### [M-07] Cobertura de pruebas incompleta en capas de cliente (`admin/` y `frontend/`) (`QA / Testing`)
- **Ubicación:** `admin/tests/*.test.js` (6 archivos), `frontend/tests/*.test.js` (4 archivos) y [`backend/scripts/testAuth.js`](../backend/scripts/testAuth.js)
- **Evidencia:** Mientras `backend/tests/` cuenta con 15 suites integrales contra PostgreSQL aislado (`ipc_backend_auth_test`), `admin/tests/` solo evalúa funciones puras de formato/metadatos. No existen pruebas automatizadas para `admin/src/services/session/` (rotación, locks, expiración por inactividad, MFA pendiente), `adminClient.js`, `documents.js`, ni renderizado de vistas en `admin/` o `frontend/`.
- **Impacto:** Errores de contrato cliente/UI (como `fetchDocumentBlob` sin `error.status` o `HomeBanner` sin `goTo`) no son detectados por CI.
- **Solución recomendada:** Priorizar tests unitarios con mocks de `fetch`/`BroadcastChannel` para `admin/src/services/session/` y `documents.js`, tests de regresión en backend para `C-03` y `A-02`, y smoke tests de montaje para las rutas principales de `frontend/` y `admin/`.

---

### 🔵 Bajo / Mejora

#### [B-01] Imagen PNG activa de `1.94 MB` sin convertir a WebP y archivos/assets sin uso en el repositorio (`Frontend + Admin / Rendimiento e Higiene`)
- **Ubicación:** [`frontend/src/data/careers/computerScience/computerScienceSections.js#L2`](../frontend/src/data/careers/computerScience/computerScienceSections.js#L2) (`computing-study-plan.png`), [`frontend/src/data/events/evenst.js`](../frontend/src/data/events/evenst.js) y [`admin/src/components/molecules/events/eventsSummaryCard.jsx`](../admin/src/components/molecules/events/eventsSummaryCard.jsx)
- **Evidencia:**
  1. `computing-study-plan.png` (`1,938 KB`) sigue importada en `/career/computer-science` en formato PNG sin comprimir.
  2. Archivos muertos confirmados (`0` importadores): `frontend/src/assets/images/admissions/admissions-classroom.png` (`1,676 KB`), `frontend/src/assets/images/admissions/exam-reference.png` (`375 KB`), `frontend/src/data/ServicesAcademic.js`, `frontend/src/data/privacy.js`, `frontend/src/data/events/featureEvents.js` y `admin/src/components/molecules/events/eventsSummaryCard.jsx`.
  3. `frontend/src/data/events/evenst.js` (nombre con errata) exporta formateadores de fecha activos mezclados con el arreglo mock `EVENTS` y 10 imports de imágenes WebP (~4 MB).
- **Impacto:** Descarga innecesaria de casi 2 MB en una sola tarjeta de Computación y deuda de mantenimiento en el árbol de código.
- **Solución recomendada:** Convertir `computing-study-plan.png` a WebP, mover `formatEventDate`/`formatEventSchedule` de `evenst.js` a un helper limpio y retirar todos los archivos/imágenes sin referencias.

---

#### [B-02] Variante inexistente y falta de aviso «Documento de referencia» en Titulación (`/alumni`) + cabeceras de PDF inline (`Frontend + Backend / Alumni & Documents`)
- **Ubicación:** [`frontend/src/data/alumni/titulationSteps.js#L3-L31`](../frontend/src/data/alumni/titulationSteps.js#L3-L31), [`frontend/src/components/molecules/alumni/featureCard.jsx#L4-L15`](../frontend/src/components/molecules/alumni/featureCard.jsx#L4-L15) y [`backend/src/modules/documents/documentRoutes.js#L41-L44`](../backend/src/modules/documents/documentRoutes.js#L41-L44)
- **Evidencia:** La tercera tarjeta de Titulación (*Cronogramas*) solicita `variant: "blue-dark"`, pero `FeatureCard` solo define `"white"` y `"blue-deep"`, degradando silenciosamente a blanco. Además, *Requisitos* y *Procesos* abren `/pdfs/taller.pdf` sin indicar que son documentos de referencia no oficiales. En el backend, `GET /api/v1/documents/:slotKey/file` sirve PDFs inline sin cabecera `Content-Security-Policy: sandbox`.
- **Impacto:** Degradación visual de la tarjeta de Cronogramas y posible confusión de egresados con documentos de ejemplo.
- **Solución recomendada:** Añadir `"blue-dark"` a `VARIANTS` en `FeatureCard`, mostrar etiqueta de documento de referencia mientras no haya PDF oficial publicado y agregar `c.header("Content-Security-Policy", "sandbox")` al servir PDFs.

---

#### [B-03] Generador Prisma legado, dependencia `pg` implícita, `.env.example` incompleto, Bruno con URL fija y `README.md` desactualizado (`Backend + Docs / Configuración`)
- **Ubicación:** [`backend/prisma/schema.prisma#L1-L3`](../backend/prisma/schema.prisma#L1-L3), [`backend/package.json#L30-L40`](../backend/package.json#L30-L40), [`backend/.env.example`](../backend/.env.example), [`backend/src/infrastructure/csv.js#L15`](../backend/src/infrastructure/csv.js#L15), [`admin/vite.config.js#L36-L47`](../admin/vite.config.js#L36-L47) y [`README.md#L25-L40`](../README.md#L25-L40)
- **Evidencia:**
  1. `backend/package.json` depende de `@prisma/adapter-pg` sin listar `pg` directamente; `schema.prisma` usa `prisma-client-js` (legado en Prisma 7).
  2. `backend/.env.example` omite `DOCUMENT_DIRECTORY`.
  3. `safeCsvCell` (`csv.js:15`) comprueba `/^[\t ]*[=+\-@]/` en vez de `/^\s*[=+\-@|]/` (para cubrir saltos de línea iniciales).
  4. 55 de 56 peticiones `.bru` fijan `http://127.0.0.1:3000` en lugar de `{{baseUrl}}`.
  5. `admin/vite.config.js` resuelve fuentes e imágenes desde `../frontend/` (requiere tener `frontend/` presente al compilar `admin/` en CI/Docker).
  6. `README.md` raíz aún describe el proyecto sin login, sin MFA y sin rutas de negocio, y persisten archivos `.gitkeep` vacíos en carpetas ya implementadas.
- **Impacto:** Riesgo de fallos por resolución estricta de paquetes o contextos Docker aislados y confusión documental.
- **Solución recomendada:** Añadir `pg` a `backend/package.json`, documentar `DOCUMENT_DIRECTORY` y el requisito de monorepo para `admin build`, ampliar el regex de `safeCsvCell`, parametrizar `{{baseUrl}}` en Bruno, borrar `.gitkeep` redundantes y poner al día `README.md`.

---

## 3. Checklist: ¿Qué falta para terminar la web?

### Bloque 1 — Correcciones técnicas obligatorias en código
- [x] Habilitar `NODE_ENV=production` en `backend/src/config/env.js` con validación `https://` y cookies `Secure: true` (`C-01`, corregido el 6 de diciembre de 2026).
- [x] `HOST` configurable, IP real tras proxy confiable y límites de autenticación separados (`C-02`, corregido el 6 de diciembre de 2026).
- [x] Hacer opcional `SHADOW_DATABASE_URL` en `backend/prisma.config.js` y añadir el script `prisma migrate deploy` (`C-04`, corregido el 6 de diciembre de 2026).
- [x] Separar portada en borrador y portada publicada en el módulo `careers` y en `imageRepository` / `imageMaintenanceRepository` (`C-03`, corregido el 6 de diciembre de 2026).
- [x] Corregir `jsonBody({ maxBytes: ... })` en `contentRoutes.js` y `careerRoutes.js` (`A-01`, corregido el 8 de diciembre de 2026).
- [x] Impedir que subir un PDF en `/admin/documentos` sobrescriba en vivo un documento ya publicado (`A-02`, corregido el 8 de diciembre de 2026).
- [x] Corregir `fetchDocumentBlob` (`401`) + vista previa sin bloqueo de popups (`A-03`, corregido el 8 de diciembre de 2026).
- [x] Conectar en las 4 páginas públicas de carreras e Inicio todos los campos editables de `/admin/carreras` (`duration`, `modality`, `degreeTitle`, `shortSummary`, `highlights`, `curriculumCycles`, `coverImageUrl`, `title`) (`A-05`, corregido el 8 de diciembre de 2026).
- [x] Pasar `goTo` a `<Dost />` en `HomeBanner`, corregir `"DESCUBRE NUESTRAS CARRERAS"` / `"¡Tu futuro comienza aquí!"` y conectar el botón «Contáctanos» en `OurTeam` (`A-06`, corregido el 8 de diciembre de 2026).
- [x] Exigir reautenticación TOTP en alta/desactivación de cuentas, revocar sesiones al emitir recuperación y habilitar reactivación/cambio de rol (`A-04`, corregido el 8 de diciembre de 2026).
- [x] Añadir soporte completo de `ops.*` en Auditoría y auditar fallos de login/MFA (`M-02`, corregido el 8 de diciembre de 2026).
- [x] Añadir timeouts en `authRequest.js`, evitar que `useAutoRefresh` mantenga activas sesiones sin operador presente y ajustar el rate limit por `(ip, email)` (`M-01`, `M-03`, corregido el 8 de diciembre de 2026).

### Bloque 2 — Contenido institucional, legal, SEO y accesibilidad
- [x] Incorporar casilla obligatoria de aceptación de la Política de Privacidad en `ContactForm` y validarla en `POST /api/v1/inquiries` (`A-07`, corregido el 8 de diciembre de 2026; se guarda `privacyAcceptedAt` y el formulario pide distrito o ciudad en lugar de la dirección).
- [ ] Aprobar y publicar el texto legal definitivo en `/privacy` (retirando el aviso de borrador no autorizado) (`A-07`).
- [ ] Cargar desde `/admin` los datos reales del IPC: correo oficial, enlaces reales de Facebook/Instagram/TikTok, plana docente real, egresados reales, cifras verificadas y los 11 PDFs oficiales (`A-07`, `B-02`; las URLs de pravatar y los PDF de referencia ya se retiraron).
- [x] Implementar SEO básico en `frontend/`: `<title>` y `<meta name="description">` dinámicos por ruta, OpenGraph, `robots.txt`, `sitemap.xml` y `noindex, nofollow` en `admin/index.html` (`A-09`, corregido el 15 de diciembre de 2026; falta definir `VITE_SITE_URL` con el dominio definitivo).
- [x] Corregir accesibilidad y rendimiento en `ModalMessage`, `PdfViewerModal` (foco atrapado, `Escape`, `role="dialog"`, renderizado paginado de `<canvas>`) y `OurTeam` (`inert` en clones), además de convertir `computing-study-plan.png` a WebP (`M-05`, `B-01`, corregido el 8 de diciembre de 2026).
- [x] Decidir alcance institucional sobre el módulo `mail/` (actualmente vacío): confirmar operación sin correo para V1 (retirando `mail/.gitkeep`) o integrar envío SMTP de notificaciones/invitaciones. **Resuelto el 8 de diciembre de 2026: V1 sin correo automático; carpeta retirada (ver scope.md).**

### Bloque 3 — Infraestructura, Despliegue y Operación (Deploy & Ops)
- [ ] Configurar proxy inverso único (Nginx o Caddy) con HTTPS sirviendo `frontend/dist` en `/`, `admin/dist` en `/admin/` y reenviando `/api/v1/*` a `backend`.
- [ ] Montar `MEDIA_DIRECTORY` y `DOCUMENT_DIRECTORY` en almacenamiento persistente fuera de la carpeta de despliegue y programar backups diarios verificados de **PostgreSQL + medios + documentos PDF**.
- [x] Ajustar pool de conexiones de `PrismaPg` (`DB_POOL_MAX`), optimizar escrituras de `lastSeenAt`, aplicar migración de índices faltantes y retirar la escritura del `GET` público de admisión (`A-08`, corregido el 8 de diciembre de 2026).
- [x] Crear job de limpieza de tablas auth y exponer `GET /api/v1/health` (`M-04`, `M-06`, corregido el 8 de diciembre de 2026).
- [ ] Ejecutar `pnpm admin:bootstrap` en producción, activar MFA del administrador principal, custodiar fuera de línea los códigos de recuperación y ensayar el procedimiento de `recoverSoleAdmin.js`.

---

## 4. Plan de Acción Priorizado

### Fase 1 — Quick Wins y Bloqueantes Críticos
1. **Integridad de datos y API (`Backend`):** corregir `jsonBody` de 64 KiB (`A-01`), aislar portadas en borrador vs publicadas en `careers` (`C-03`) y proteger reemplazos de PDFs publicados en `documents` (`A-02`).
2. **Bugs visibles inmediatos (`Frontend` y `Admin`):** arreglar `goTo` y erratas del `HomeBanner`, conectar `onContact` en `OurTeam` (`A-06`), y reparar `fetchDocumentBlob` + vista previa modal de PDFs en `DocumentsPanel` (`A-03`).
3. **Desbloqueo de despliegue (`Ops`):** hacer opcional `SHADOW_DATABASE_URL` en `prisma.config.js` + script `db:deploy` (`C-04`), y habilitar `NODE_ENV=production` seguro con `HOST` e IP real tras proxy en `env.js` / `index.js` (`C-01`, `C-02`).

### Fase 2 — Completar Funcionalidades, Seguridad y Cumplimiento Legal
1. **Sincronización completa de Carreras (`Frontend`):** renderizar `duration`, `modality`, `degreeTitle`, `shortSummary`, `highlights`, `curriculumCycles`, `title` y `coverImageUrl` en las 4 carreras e Inicio (`A-05`).
2. **Endurecimiento de Seguridad y Cuentas (`Backend` + `Admin`):** reautenticación en `/register` y `/accounts/deactivate`, revocación inmediata en `issueRecovery`, reactivación/cambio de rol (`A-04`), soporte de `ops.*` y logins fallidos en Auditoría (`M-02`), rate limit por `(ip, email)` (`M-03`) y mejoras de timeouts/inactividad en `session/` (`M-01`).
3. **Cumplimiento Legal y SEO (`Frontend` + `Admin`):** casilla de consentimiento de privacidad en `ContactForm`, retiro de `i.pravatar.cc` (`A-07`), metadatos SEO por página, `robots.txt`, `sitemap.xml` y `noindex` en Admin (`A-09`).

### Fase 3 — Pulido, Rendimiento, Accesibilidad y Pruebas Automatizadas
1. **Base de datos y observabilidad (`Backend`):** ampliar pool Prisma, optimizar `lastSeenAt`, añadir índices y FKs `SetNull`, crear job de limpieza de sesiones/rate-limits vencidos, registrar códigos de error en logs JSON y habilitar `/api/v1/health` (`A-08`, `M-04`, `M-06`).
2. **Accesibilidad, visor PDF e higiene (`Frontend` + `Admin` + `Docs`):** trampa de foco y paginación eficiente en `PdfViewerModal`, `ModalMessage` accesible, clones `inert` en `OurTeam` (`M-05`), conversión de `computing-study-plan.png` a WebP, limpieza de archivos muertos, actualización de Bruno y `README.md` (`B-01`, `B-02`, `B-03`).
3. **Cobertura QA (`Tests`):** añadir suites automatizadas para `admin/src/services/session/`, `documents` y regresiones de `careers`/`documents`, más smoke tests de vistas públicas (`M-07`).
