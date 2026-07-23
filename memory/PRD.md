# AQUONA Field Service — PRD

## Problem Statement (original, ES)
App corporativa móvil para técnicos de AQUONA (tratamiento de agua) para realizar revisiones e instalaciones. Base de datos de precios (revisión + extras sustituidos) editable por un usuario Master. Secciones desplegables: Instalaciones y Revisiones, cada una con un listado de plantillas rellenables tipo check-in, exportables a PDF una vez completadas (con firma cliente/técnico + logo + totales). Login JWT con roles Master y Técnico. Azul corporativo AQUONA.

## Architecture
- Backend: FastAPI + MongoDB (Motor). JWT auth (HTTPBearer), passlib/bcrypt. Templates + default prices defined in `templates_config.py`. Idempotent seed on startup.
- Frontend: Expo Router (stack). Fonts: Plus Jakarta Sans (display) + Geist (text). react-native-keyboard-controller, react-native-signature-canvas, expo-print/expo-sharing. Theme in `src/theme.ts`. Contexts: AuthContext, DraftContext. Toast (no Alerts).

## Personas
- Técnico: rellena partes de instalación/revisión, añade extras con precios, captura firmas, exporta PDF, ve sus propios informes.
- Master (admin): todo lo anterior + CRUD base de precios + gestión de usuarios + ve todos los informes.

## Core Requirements (static)
- JWT login, 2 roles (MASTER/TECNICO), role-gated pricing + user management.
- Home con 2 secciones desplegables (Instalaciones / Revisiones) y sus plantillas.
- Formularios dinámicos check-in (texto, número, fecha, textarea, checklist, checkbox, gas/no gas).
- Resumen con conceptos/precios (auto total), firma cliente + montador, export PDF con logo.
- Base de precios editable (Master), informes guardados y listados.

## Implemented (2026-06)
- Auth: login, /me, register (master), users list. Seeded master + técnico.
- 5 plantillas: Black Star, Fuentes, OSLO Ósmosis (instalaciones); ORION 2.0, ORION Antical (revisiones) — campos extraídos de los PDFs reales.
- Prices CRUD (11 por defecto), Reports create/list/get/delete con permisos.
- Frontend: login, home (colapsables + accesos rápidos por rol), formulario dinámico, resumen con selector de precios y firmas, prices (Master), reports, users (Master).
- PDF corporativo con logo AQUONA, secciones, tabla de conceptos/total y firmas.
- Validado: 26/26 tests backend + flujos frontend (testing agent, sin bugs).

### Iteración 2 (2026-06)
- Fotos: foto del equipo (única) + fotos de la instalación (hasta 8), base64, incluidas en el PDF. Permisos cámara/galería con flujo contextual + Abrir Ajustes.
- Base de clientes local (seed 5 demo) + búsqueda "Buscar cliente" que autocompleta el parte (nombre, dirección, población, teléfono, nº contrato/cliente, tipo financiado/contado). Alta rápida de cliente.
- Adaptadores de integración listos (inactivos hasta configurar credenciales):
  - Business Central (SaaS, OAuth2 Azure AD): lectura de clientes; se activa con BC_TENANT_ID/BC_CLIENT_ID/BC_CLIENT_SECRET/BC_API_BASE_URL/BC_COMPANY_ID. Si está configurado, /api/clients busca en BC con fallback local.
  - Infoges-c: subida del parte (PDF base64) autenticando con usuario/contraseña del técnico; se activa con INFOGES_BASE_URL/INFOGES_REPORT_ENDPOINT. Endpoint POST /api/reports/{id}/send-infoges (400 claro si no configurado).
- GET /api/integrations/status para que el frontend sepa qué integraciones están activas.
- Validado: 38/38 tests backend + flujos frontend (testing agent, sin bugs).

## Pendiente de credenciales (usuario)

### Iteración 3 (2026-06)
- Prohibido dar de alta cliente nuevo desde la app: eliminado el botón/flujo "Nuevo cliente" (solo buscar + seleccionar).
- Más fichas (9 en total): INSTALACIONES = ORION 2.0, Black Star, Ósmosis (RIO/Rainbow/Vyrta), OSLO Ósmosis, Fuentes (Rialta/Pacific/Marea), Smart Water, Ozono (EcofrogPro/Dual Clean 2.0/Ecofrog Industrial); REVISIONES = ORION 2.0, ORION Antical. Campos extraídos de los PDFs reales.
- Imagen de cada máquina (extraída de los PDFs) mostrada en la ficha (cabecera del formulario), en las tarjetas de inicio y embebida en el PDF. Base64 en src/machines.ts.
- Validado: 40/40 tests backend + flujos frontend (testing agent, sin bugs).

## Credenciales pendientes (usuario)

### Iteración 4 (2026-06)
- Nuevo apartado "Revisión Ecofrog" (categoría `ecofrog`) que replica el informe de la app Ecochek para equipos de ozono Ecofrog: template `ecofrog_revision` con Datos generales (marca/modelo EcofrogPro/Dual Clean 2.0/Ecofrog Industrial), Estado y mediciones (Nivel Redox, accesibilidad), Operaciones de mantenimiento (8 tareas Realizada/No/N.A.), Incidencias, Recomendaciones, Estado final (Operativo/Con observaciones/Requiere intervención/Fuera de garantía). Reutiliza motor completo: cliente, fotos, precios/repuestos, firma y PDF.
- Home pasa a 3 secciones desplegables: Instalaciones, Revisiones, Revisión Ecofrog. Agrupación de /api/templates dinámica.
- Confirmada la imagen del dispositivo embebida en el PDF (machineHtml en src/pdf.ts).
- Intranet Siglhogar accesible in-app vía WebView (`/(app)/intranet`); botón "Subir a intranet Siglhogar" en cada informe.
- Validado: 42/42 tests backend + flujos frontend (testing agent, sin bugs).

### Iteración 5 (2026-06)
- 5 nuevas plantillas en "Revisiones": Fuentes, OSLO Ósmosis, Ósmosis, Ósmosis GOLD, Ozono (selectores de modelo; Ozono con checklists Bien/Mal de conexiones + cambio de filtros). Campos extraídos de los PDFs reales.
- Tareas de mantenimiento de "Revisión Ecofrog" editables por Master: colección `ecofrog_tasks` (seed 8) + CRUD `/api/ecofrog-tasks` (escritura master). El template ecofrog_revision genera "Operaciones de mantenimiento" dinámicamente desde la BD. Pantalla `ecofrog-tasks.tsx`.
- Centro de Ayuda: `/api/resources` (manuales y vídeos), lectura todos / escritura master. Pantalla `help.tsx`. Recursos por enlace (YouTube para vídeos, PDF/Drive para manuales).
- Accesos en Inicio: "Ayuda" (todos), "Tareas Ecofrog" (master).
- Validado: 57/57 tests backend + flujos frontend (testing agent, sin bugs).

### Iteración 6 (2026-06/07)
- IA (OpenAI gpt-4o vía Emergent Key): Asistente técnico (chat), botón de generación de texto en textareas del formulario, y resumen IA en pantalla de resumen. Backend validado. (Validación E2E frontend a cargo del usuario.)
- Centro de Ayuda — subida de PDF: el Master puede subir un manual en PDF directamente (además de pegar enlace). Subida por chunks (init/chunk/complete) para evitar límites del proxy; almacenamiento en GridFS. Nuevos endpoints: POST /api/uploads/init, /api/uploads/chunk, /api/uploads/complete; GET /api/resources/{id}/file?token= (StreamingResponse application/pdf). Resource ahora tiene file_id/file_name/file_size y url opcional. Frontend: expo-document-picker + expo-file-system (legacy) en src/uploads.ts; apertura vía descarga + Sharing (nativo) o Linking (web). Cadena completa validada por curl (init→chunk→complete→GridFS→servir).

### Iteración 7 (2026-07)
- Forma de pago (summary.tsx) ampliada a TODAS las categorías con 3 opciones: Efectivo / Tarjeta / Transferencia. Tarjeta → foto boleta datáfono; Transferencia → foto justificante. Guardado en report.payment_method + report.payment_photo (se mantiene datafono_photo por compatibilidad). PDF muestra "Forma de pago" con el método y la foto.
- Campos obligatorios: Nº de serie (todos los n_serie*) y TDS de salida (tds_salida en revisiones, tds_osmosis en instalaciones) marcados required en templates_config.py (_normalize_required). El formulario bloquea "Continuar a resumen" y muestra toast "Faltan campos obligatorios: ..." si están vacíos. ORION Antical / Ozono sin TDS salida → solo Nº serie obligatorio.
- Foto de la etiqueta del Nº de serie (sin OCR, decisión usuario): campos con photo=true muestran PhotoPicker inline; se guarda en values['<key>__foto'] y sale en el PDF (sección "Etiquetas de nº de serie").
- Nombres cliente + técnico tras la firma (sección "Nombres" en summary).
- Validado: 6/6 flujos frontend (testing agent, iteration_6).
- PENDIENTE (Fase B): imágenes específicas por modelo. Los PDFs originales del usuario solo contienen UNA foto por familia de producto (no fotos distintas por modelo RIO/Rainbow/Vyrta, etc.), por lo que no se pueden extraer imágenes por modelo del material actual. A la espera de que el usuario aporte fotos por modelo.

### Iteración 8 (2026-07) — Imágenes por modelo (Ósmosis)
- El usuario aportó 5 PDFs de revisión de Ósmosis (uno por modelo). Se extrajeron con PyMuPDF las fotos del panel de cada modelo: RIO, Rainbow, Vyrta, Rain, 8G → optimizadas a JPEG y guardadas en src/machineModels.ts (MODEL_IMAGES, ~123KB total).
- Formulario y PDF ahora muestran la imagen del MODELO seleccionado (values.modelo) con fallback a la imagen genérica de familia (MACHINE_IMAGES[template.image]). El título del formulario muestra "Familia · Modelo".
- Cubre modelos Ósmosis: RIO, Rainbow, Vyrta, Rain, 8G. PENDIENTE de fotos: Ósmosis Gold Pro e I-Pure; y modelos de otras familias (Fuentes: Rialta/Pacific/Marea/...; Ozono; OSLO) → usan la imagen de familia hasta que el usuario aporte esas fotos/PDFs.

### Iteración 9 (2026-07) — Más imágenes por modelo
- Añadidos (extraídos de PDFs del usuario): Ósmosis **Gold Pro**, **I-Pure**; Fuentes **Rialta, Pacific, Marea** (los PDFs de Fuentes muestran base + variante XS en la misma imagen, así que "Rialta XS/Pacific XS/Marea XS" reutilizan la misma foto). MODEL_IMAGES ahora tiene 13 entradas.
- Verificado en preview: Fuentes revisión · Rialta muestra la imagen correcta.
- PENDIENTE aún: Fuentes "Fresh/Fresh XS", familias **Ozono** y **OSLO** → usan imagen de familia hasta recibir fotos.

### Iteración 10 (2026-07)
- Imágenes de familia añadidas: **OSLO** (oslo, oslo_rev → image "oslo"), **Ósmosis GOLD** (osmosis_gold_rev → image "gold"), **ORIÓN 2.0** (override de "orion"). Guardadas en FAMILY_IMAGE_OVERRIDES (machineModels.ts). Resolución de imagen: MODEL_IMAGES[modelo] || FAMILY_IMAGE_OVERRIDES[template.image] || MACHINE_IMAGES[template.image], aplicada en formulario y PDF. Las imágenes por modelo ya funcionan también en instalaciones (lógica genérica por values.modelo).
- Nuevo parte **Recogida de enseres** (Grupo Siglhogar): pantalla /(app)/recogida.tsx accesible desde Inicio (recogida-shortcut, todos los técnicos). Lista de productos numerada (añadir/quitar), datos del cliente (nombre, DNI, fecha) y firma del cliente (mismo SignaturePad con fix de scroll). Se guarda como report category="recogida" (endpoint /api/reports existente) y aparece en "Mis informes" con etiqueta RECOGIDA. PDF propio con cabecera Grupo Siglhogar + AQUONA y textos legales (Ley 3/2014 arts. 66 bis y 76.1) en src/recogidaPdf.ts.
- Validado: 6/6 flujos frontend (testing agent, iteration_7).
- Auditoría de seguridad (a petición): CONDITIONAL PASS. Hallazgos: SEC-001 (MEDIA) token JWT en query string del PDF del Centro de Ayuda; SEC-002 (MEDIA) subida por chunks sin límite de tamaño (solo master); SEC-003 (BAJA) token de 7 días sin revocación. CORS "*", sin rate limit en login. Sin críticos. Pendiente de reforzar si el usuario lo aprueba.

## Credenciales pendientes (usuario)
- Business Central (SaaS): Tenant ID, Client ID, Client Secret, API base URL, Company ID → panel de Secrets tras desplegar.
- Infoges-c / Intranet Siglhogar: `https://siglhogar.net/intranet.php` es una INTRANET WEB (PHP, login usuario/clave por AJAX), NO una API REST. Solución actual: WebView in-app (`/(app)/intranet`) para que el técnico inicie sesión y suba el PDF manualmente. Para subida automática se necesita que su IT proporcione un endpoint REST (URL + método + campos + auth); el adaptador `integrations.infoges_upload` ya está listo para activarse vía env INFOGES_*.
- Business Central: Tenant ID, Client ID, Client Secret, API base URL (env de producción), Company ID (rellenar en .env / panel de Secrets tras desplegar).
- Infoges-c: base URL + endpoint de subida + esquema de auth; usuario/contraseña por técnico (se piden en la app al enviar).

## Backlog
- P1: Selección de modelo en Fuentes (Rialta/Pacific/Marea) como desplegable; fecha con date-picker nativo.
- P1: Validación de campos obligatorios antes de continuar.
- P2: Adjuntar fotos de la instalación al informe (object storage).
- P2: Filtro/búsqueda de informes por fecha/cliente; envío del PDF por email (Resend).
- P2: Editar/duplicar un informe existente.

## Next Tasks
- Confirmar con el usuario si los campos de las plantillas coinciden con sus PDFs y ajustar.
- Validar firma + PDF en Expo Go / build nativo.
