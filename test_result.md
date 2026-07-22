#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

## user_problem_statement: "Cambios: (1) forma de pago Efectivo/Tarjeta/Transferencia en TODAS las categorías, con foto de boleta datáfono (tarjeta) o justificante (transferencia). (2) Campos obligatorios: Nº de serie y TDS de salida (tds_salida en revisiones, tds_osmosis en instalaciones); no se puede continuar sin rellenarlos y sale mensaje. (3) Foto de la etiqueta del Nº de serie (sin OCR). (4) Nombres cliente+técnico tras la firma."

## frontend:
##   - task: "Forma de pago (Efectivo/Tarjeta/Transferencia + foto)"
##     implemented: true
##     working: "NA"
##     file: "app/(app)/summary.tsx"
##     stuck_count: 0
##     priority: "high"
##     needs_retesting: true
##     status_history:
##         -working: "NA"
##         -agent: "main"
##         -comment: "Sección Forma de pago ahora en todas las categorías con 3 opciones. Al elegir Tarjeta o Transferencia aparece PhotoPicker (testID payment-photo). testIDs: payment-efectivo, payment-tarjeta, payment-transferencia."
##   - task: "Campos obligatorios (Nº serie + TDS salida) bloquean continuar"
##     implemented: true
##     working: "NA"
##     file: "app/(app)/form/[templateId].tsx, backend/templates_config.py"
##     stuck_count: 0
##     priority: "high"
##     needs_retesting: true
##     status_history:
##         -working: "NA"
##         -agent: "main"
##         -comment: "onContinue valida f.required; si faltan muestra toast 'Faltan campos obligatorios: ...' y no navega. Instalación osmosis tiene n_serie y tds_osmosis obligatorios; revisiones osmosis_rev tiene tds_salida y n_serie."
##   - task: "Foto de la etiqueta del Nº de serie"
##     implemented: true
##     working: "NA"
##     file: "app/(app)/form/[templateId].tsx"
##     stuck_count: 0
##     priority: "medium"
##     needs_retesting: true
##     status_history:
##         -working: "NA"
##         -agent: "main"
##         -comment: "Campos con photo=true muestran PhotoPicker 'Foto de la etiqueta' (testID photo-<key>). Se guarda en values['<key>__foto'] y sale en PDF."
##   - task: "Nombres cliente+técnico tras la firma"
##     implemented: true
##     working: "NA"
##     file: "app/(app)/summary.tsx"
##     stuck_count: 0
##     priority: "medium"
##     needs_retesting: true
##     status_history:
##         -working: "NA"
##         -agent: "main"
##         -comment: "Tarjeta 'Nombres' tras firmas con client-name-input y tech-name-input (autorrelleno técnico)."

## metadata:
##   created_by: "main_agent"
##   version: "1.1"
##   test_sequence: 6
##   run_ui: true

## test_plan:
##   current_focus:
##     - "Forma de pago (Efectivo/Tarjeta/Transferencia + foto)"
##     - "Campos obligatorios (Nº serie + TDS salida) bloquean continuar"
##   stuck_tasks: []
##   test_all: false
##   test_priority: "high_first"

## agent_communication:
##     -agent: "main"
##     -message: "Probar SOLO frontend. Login técnico: tecnico@aquona.com / Tecnico2026. Flujo: Inicio -> expandir 'Instalaciones' -> abrir plantilla 'Ósmosis' -> pulsar 'Continuar a resumen' SIN rellenar: debe salir toast de campos obligatorios (Nº serie, T.D.S agua ósmosis) y NO navegar. Luego rellenar esos campos y continuar: en Resumen verificar sección 'Forma de pago' con Efectivo/Tarjeta/Transferencia; al pulsar Tarjeta y Transferencia aparece el PhotoPicker. Verificar sección 'Nombres' tras las firmas (tech-name-input autorrelleno). El canvas de firma NO funciona en web (WebView) - no es bug. Repetir validación de obligatorios en una revisión (osmosis_rev: T.D.S de salida + Nº serie)."
