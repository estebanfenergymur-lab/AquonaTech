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

## Backlog
- P1: Selección de modelo en Fuentes (Rialta/Pacific/Marea) como desplegable; fecha con date-picker nativo.
- P1: Validación de campos obligatorios antes de continuar.
- P2: Adjuntar fotos de la instalación al informe (object storage).
- P2: Filtro/búsqueda de informes por fecha/cliente; envío del PDF por email (Resend).
- P2: Editar/duplicar un informe existente.

## Next Tasks
- Confirmar con el usuario si los campos de las plantillas coinciden con sus PDFs y ajustar.
- Validar firma + PDF en Expo Go / build nativo.
