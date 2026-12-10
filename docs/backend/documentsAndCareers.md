# Documentos PDF oficiales y Carreras (`/api/v1/documents` y `/api/v1/careers`)

Contratos vigentes de la **Etapa 3** de contenido institucional: gestión de archivos PDF oficiales (planes de estudio, mallas curriculares y titulación) y edición estructurada de las 4 carreras oficiales del IPC.

## Migración y almacenamiento

- Migración aplicada: `20261119195332_add_documents_and_careers` (`documents` y `careers`).
- Los archivos PDF se almacenan fuera de PostgreSQL mediante `backend/src/infrastructure/storage/localDocumentStorage.js` en `backend/.local/documents/<uuid>.pdf` (configurable mediante `DOCUMENT_DIRECTORY`, permisos `0600`). Nunca se sirve como carpeta estática pública.
- Validación estricta de PDF en servidor (`documentSchema.js`): tamaño máximo `10 MB`, cabecera real `%PDF-`, marcador de cierre `%%EOF`, sanitización del nombre de archivo para `Content-Disposition` y cálculo de `sha256` (usado también como `ETag`).

## Documentos PDF (`/api/v1/documents` y `/api/v1/admin/documents`)

### 11 ranuras oficiales (`documentCatalog.js`)

- **Carreras (`category: "careers"`)**: `administration.study_plan`, `administration.curriculum`, `accounting.study_plan`, `accounting.curriculum`, `computer_science.study_plan`, `computer_science.curriculum`, `language_translation.study_plan`, `language_translation.curriculum`.
- **Titulación y egresados (`category: "alumni"`)**: `alumni.requirements`, `alumni.processes`, `alumni.schedule`.

### Endpoints públicos

- `GET /api/v1/documents` (`no-cache` + `ETag`, `304` si no cambió): devuelve únicamente los documentos con `published: true` indexados por `slotKey`.
- `GET /api/v1/documents/:slotKey/file`:
  - Publicado → `200 application/pdf`, `Cache-Control: public, no-cache`, `ETag: "<sha256>"` (`304 Not Modified` si coincide `If-None-Match`), `Content-Disposition: inline` (o `attachment` con `?download=1`).
  - Borrador → `404` para visitantes; `200 private, no-store` únicamente con `Authorization: Bearer <jwt>` de rol `admin`.

### Endpoints administrativos (solo rol `admin`, CSRF en mutaciones)

- `GET /api/v1/admin/documents?category=all|careers|alumni`: catálogo completo de las 11 ranuras con conteos (`published`, `drafts`, `missing`).
- `POST /api/v1/admin/documents/:slotKey/upload` (multipart campo `file`, `throttleMediaUpload`): sube o reemplaza el PDF de una ranura en borrador, elimina el archivo físico anterior tras confirmar la transacción y registra `document.uploaded`. Si la ranura está publicada, el archivo queda como «nueva versión pendiente» (`pendingStorageKey`) sin tocar el PDF público; se ve con `GET /api/v1/documents/:slotKey/file?pending=1` (solo admin), se publica con `POST /:slotKey/publish` (borra el archivo anterior) o se descarta con `DELETE /:slotKey/pending`.
- `PATCH /api/v1/admin/documents/:slotKey`: edita `title` y `description` con `version` (`409 DOCUMENT_CONFLICT` si está obsoleta); auditoría `document.edited`.
- `POST /api/v1/admin/documents/:slotKey/publish` y `/unpublish`: publica o retira a borrador con `version`; auditoría `document.published` / `document.unpublished`.
- `DELETE /api/v1/admin/documents/:slotKey`: elimina un borrador (`409 DOCUMENT_PUBLISHED` si está publicado) y borra su archivo físico; auditoría `document.deleted`.

## Carreras (`/api/v1/careers` y `/api/v1/admin/careers`)

### 4 slugs oficiales fijos (`careerCatalog.js`)

`administration`, `accounting`, `computer-science` y `language-translation` (conservan rutas `/career/*` y los valores del formulario de consultas).

### Endpoints públicos

- `GET /api/v1/careers` (`no-cache` + `ETag`): devuelve únicamente las carreras publicadas indexadas por `slug`.
- `GET /api/v1/careers/:slug` (`no-cache` + `ETag`): devuelve una carrera publicada o `404`.

### Endpoints administrativos (solo rol `admin`, CSRF en mutaciones)

- `GET /api/v1/admin/careers` y `GET /api/v1/admin/careers/:slug`: devuelve catálogo con `draftData`, `publishedData`, `defaultData`, `hasDraftChanges` y `version`.
- `PATCH /api/v1/admin/careers/:slug`: guarda borrador validado por `careerSchema.js` (campos generales, portada opcional `/api/v1/media/<uuid>` o `https://`, destacados, áreas de aprendizaje, campo laboral, beneficios y ciclos académicos) con `version`; auditoría `career.draft_saved`.
- `POST /api/v1/admin/careers/:slug/publish`: publica directamente (con `data` opcional o borrador vigente) y reclama la portada local; auditoría `career.published`.
- `POST /api/v1/admin/careers/:slug/discard-draft`: revierte el borrador a la versión publicada (o base); auditoría `career.draft_discarded`.

Las portadas locales de carreras usan dos columnas: `coverImageUrl` (borrador) y `publishedCoverImageUrl` (la que ve la web, fijada al publicar). En `imageRepository.js` solo la portada publicada es pública; la del borrador sigue privada hasta publicar. Ambas aparecen en Biblioteca y `imageMaintenanceRepository.js` protege las dos frente a la limpieza automática.

## Bruno y pruebas

- Peticiones manuales: `backend/bruno/51-documents-public.bru`–`56-career-publish.bru` (preparadas, no ejecutadas manualmente en Bruno).
- Suite contra PostgreSQL real: `backend/tests/documentsAndCareers.test.js`.
- Pruebas unitarias en cliente: `frontend/tests/siteContent.test.js`.
