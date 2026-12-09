# Imágenes: almacenamiento y mantenimiento

Estado del 18 de noviembre de 2026. Se admiten enlaces HTTPS directos a imágenes de cualquier proveedor y subida local JPG/PNG/WebP; límite 5 MiB y 25 megapíxeles, conversión a WebP hasta 1920 px, sin metadatos. Los enlaces externos se cargan en el navegador: no hay importación remota en el backend. El proveedor debe permitir la carga y mantener el enlace vigente; un error muestra el fondo institucional.

## Archivos subidos

- LocalImageStorage encapsula escritura, lectura y borrado. Por defecto usa backend/.local/media, ignorado por Git; MEDIA_DIRECTORY permite una ruta persistente distinta.
- Image conserva storageKey, orphanedAt y deletedAt. data queda nullable para poder leer imágenes heredadas hasta migrarlas.
- La URL estable sigue siendo /api/v1/media/:id. La carpeta nunca se publica como directorio estático. El servicio comprueba publicación o sesión/rol antes de leerla; las imágenes publicadas admiten revalidación por `ETag` (`public, no-cache` / `304`) y las privadas conservan `private, no-store`. La subida (`POST /api/v1/admin/images`) usa un límite de intentos independiente del de login/MFA.
- PostgreSQL conserva metadatos y auditoría. El guardado fallido intenta eliminar el archivo nuevo; una caída entre archivo y registro puede dejar un archivo huérfano que recoge el mantenimiento.
- **Biblioteca reutilizable (`GET /api/v1/admin/images?page=1`, añadido el 19 de noviembre de 2026)**: accesible para `admin`, `events` y `admissions` (`no-store`, 12 por página, orden descendente). Excluye registros marcados con `deletedAt`, calcula en lote `isPublished`, `usageCount` y `usages` (eventos, convocatorias de admisión y bloques de contenido), y permite reutilizar imágenes desde la pestaña «Biblioteca» en Eventos y Convocatoria sin duplicar subidas. Petición manual en `backend/bruno/50-images-list.bru`.
- **Filtros (9 de diciembre de 2026)**: `usage=used|unused` y `q` (busca en los lugares de uso, sin tildes) filtran la biblioteca; un `usage` desconocido responde `422 INVALID_FILTER`. Cada imagen sin usar incluye `deleteAfter`, la fecha desde la que la limpieza automática puede borrarla.

- **Gestión manual (`/admin/medios`, 8 de diciembre de 2026, solo rol `admin`)**:
  - `PUT /api/v1/admin/images/:id` (multipart, campo `image`, CSRF): reemplaza el archivo conservando el id y la URL, de modo que todos los usos muestran la foto nueva al instante (también en el sitio público si ya está publicada). Guarda `replacedAt` (migración `20261208230000_image_replaced_at`) y la ETag pasa a `"<id>-<replacedAt>"` para que el navegador no reutilice la versión anterior. Borra el archivo viejo tras confirmar. Comparte límite de intentos con la subida. Auditoría `image.replaced`.
  - `DELETE /api/v1/admin/images/:id` (CSRF, 204): bloquea la fila, comprueba usos y, si no tiene ninguno, la marca `deletedAt`, borra el archivo y la fila. Si se usa responde `409 IMAGE_IN_USE` con `error.details.usages` (lista de `{ type, label }`). Cuentan eventos, convocatorias, carreras, bloques de contenido (borrador y publicado) y revisiones restaurables de contenido (`type: "revision"`), según el alcance acordado. Auditoría `image.deleted`.
  - El listado incluye `replacedAt` y los usos de tipo `revision`. Un evento o bloque que intente usar la imagen a la vez espera el bloqueo y recibe `422 INVALID_IMAGE`.

## Migración y limpieza

Desde backend/: pnpm images:migrate copia los bytes heredados a archivos y compara su contenido antes de actualizar metadatos y vaciar data. Conserva el identificador y la URL. Es reanudable; los archivos sobrantes de un intento fallido entran en la limpieza posterior. Se ejecutó en desarrollo: dos imágenes migradas.

pnpm images:cleanup ejecuta una revisión manual. El servidor también ejecuta la revisión al arrancar y cada hora, sin superponer ejecuciones dentro del proceso. El estado de retención vive en PostgreSQL y sobrevive al reinicio.

MEDIA_RETENTION_DAYS vale 7 por defecto (configurable entre 1 y 365). Un archivo nuevo sin asociar empieza a contar al subirlo. Una foto utilizada deja de contar; al quedar sin referencias, la siguiente revisión inicia el plazo. Se consultan TODOS los eventos (incluidos borradores, retirados y pasados), todas las convocatorias de admisión (vigentes e históricas) y los bloques y revisiones restaurables de contenido institucional. Ninguno pierde su foto por antigüedad.

La asociación y la limpieza bloquean la misma fila de imagen dentro de una transacción. Antes de borrar el archivo, se marca deletedAt: una asociación posterior se rechaza. Si el disco falla, se conserva la fila para reintentar. Los archivos sin fila de BD solo se eliminan cuando superan el plazo por su fecha de modificación. Los enlaces externos nunca se borran mediante esta tarea.

## Respaldo y alojamiento

El respaldo debe incluir PostgreSQL y MEDIA_DIRECTORY. Un respaldo solo de PostgreSQL ya no contiene los archivos migrados. Al restaurar o cambiar de equipo hay que restaurar ambos. Para varias instancias, todas deben acceder al mismo volumen persistente; no usar discos efímeros independientes. La política operativa de backups y el proveedor remoto se concretarán con el despliegue.

No se configuró S3, Cloudinary ni otro servicio externo: el usuario aún no tiene proveedor. El adaptador concentra el cambio de infraestructura futuro. La aplicación mantiene sus restricciones previas de producción.

## Verificación

Pruebas automatizadas con PostgreSQL y directorios temporales: comparación de bytes al migrar, retención, protección de referencias públicas y borradores, inicio del plazo tras desvincular, fallo de disco/reintento, rechazo de rutas inválidas y asociación concurrente con limpieza. El recorrido de Edge comprobó subida real, lectura autorizada, histórico automático, retirada y fallback ante enlaces rotos.
