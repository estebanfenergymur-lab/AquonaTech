# AQUONA field-service form templates.
# Field types used by the frontend renderer:
#   text | number | textarea | date | checklist | checkbox | gasnogas
# checklist -> options list, single-select (Revisado / Sustituido / N.A.)

CLIENTE_FIELDS = [
    {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
    {"key": "fecha", "label": "Fecha", "type": "date"},
    {"key": "razon_social", "label": "Razón social / Nombre", "type": "text"},
    {"key": "direccion", "label": "Dirección de instalación", "type": "text"},
    {"key": "poblacion", "label": "Población instalación", "type": "text"},
    {"key": "provincia", "label": "Provincia", "type": "text"},
    {"key": "tel_fijo", "label": "Teléfono fijo", "type": "text", "keyboard": "phone"},
    {"key": "tel_movil", "label": "Teléfono móvil", "type": "text", "keyboard": "phone"},
    {"key": "persona_contacto", "label": "Persona de contacto", "type": "text"},
]

REV_OPTS = ["Revisado", "Sustituido", "N.A."]

ORION_REVISION_ELEMENTS = [
    {"key": "presion_red", "label": "Presión de agua de red", "type": "text", "hint": "bar", "keyboard": "decimal"},
    {"key": "junta_principal", "label": "Hidratación o sustitución de la junta principal de cierre", "type": "checklist", "options": REV_OPTS},
    {"key": "filtro_pf", "label": "Sustitución filtro P.F (atrapa microplásticos, parásitos y aguas marrones)", "type": "checklist", "options": REV_OPTS},
    {"key": "cartucho_perlas", "label": "Sustitución cartucho de perlas de lluvia (tratamiento bactericida)", "type": "checklist", "options": REV_OPTS},
    {"key": "revisar_juntas", "label": "Revisar juntas, mangueras y conectores", "type": "checklist", "options": REV_OPTS},
    {"key": "revisar_programador", "label": "Revisar programador (configuración según características de la vivienda)", "type": "checklist", "options": REV_OPTS},
    {"key": "pila_desague", "label": "Reponer la pila de distribución de desagüe", "type": "checklist", "options": REV_OPTS},
    {"key": "latiguillos", "label": "Sustitución o ajuste de latiguillos", "type": "checklist", "options": REV_OPTS},
    {"key": "llave_paso", "label": "Comprobación estado llave de paso de alimentación", "type": "checklist", "options": REV_OPTS},
    {"key": "salida_grifos", "label": "Comprobación de salida de agua en los grifos", "type": "checklist", "options": REV_OPTS},
    {"key": "collarin", "label": "Revisión collarín desagüe", "type": "checklist", "options": REV_OPTS},
    {"key": "revision_general", "label": "Revisión general de todo el sistema", "type": "checklist", "options": REV_OPTS},
    {"key": "estado_conservacion", "label": "Estado de conservación del sistema. Recomendaciones", "type": "checklist", "options": REV_OPTS},
    {"key": "estanqueidad", "label": "Comprobación de estanqueidad del sistema", "type": "checklist", "options": REV_OPTS},
]

FIRMAS_NOTE = {"key": "observaciones", "label": "Observaciones", "type": "textarea"}


def _materials(names):
    return [{"key": "mat_" + str(i), "label": n, "type": "checkbox"} for i, n in enumerate(names)]


TEMPLATES = [
    # ---------------- REVISIONES ----------------
    {
        "id": "orion_2_0",
        "name": "ORION 2.0",
        "subtitle": "Dispositivo Ecológico Antical",
        "category": "revisiones",
        "sections": [
            {"title": "Datos del cliente", "fields": CLIENTE_FIELDS},
            {"title": "Elementos a revisar o sustituir", "fields": ORION_REVISION_ELEMENTS},
            {"title": "Observaciones", "fields": [FIRMAS_NOTE]},
        ],
    },
    {
        "id": "orion_antical",
        "name": "ORION Antical",
        "subtitle": "Dispositivo Ecológico Contra la Cal",
        "category": "revisiones",
        "sections": [
            {"title": "Datos del cliente", "fields": CLIENTE_FIELDS},
            {"title": "Elementos a revisar o sustituir", "fields": [
                {"key": "presion_red", "label": "Presión de agua de red", "type": "text", "hint": "bar", "keyboard": "decimal"},
                {"key": "junta_principal", "label": "Hidratación o sustitución de la junta principal de cierre", "type": "checklist", "options": REV_OPTS},
                {"key": "filtro_pf", "label": "Sustitución filtro P.F (atrapa microplásticos, parásitos y aguas marrones)", "type": "checklist", "options": REV_OPTS},
                {"key": "cartucho_perlas", "label": "Sustitución cartucho de perlas de lluvia (trata legionela, E.coli, Pseudomonas y arsénico)", "type": "checklist", "options": REV_OPTS},
                {"key": "revisar_juntas", "label": "Revisar juntas, mangueras y conectores", "type": "checklist", "options": REV_OPTS},
                {"key": "revisar_programador", "label": "Revisar programador (configuración según características de la vivienda)", "type": "checklist", "options": REV_OPTS},
                {"key": "pila_desague", "label": "Reponer la pila de distribución de desagüe", "type": "checklist", "options": REV_OPTS},
                {"key": "latiguillos", "label": "Sustitución o ajuste de latiguillos", "type": "checklist", "options": REV_OPTS},
                {"key": "llave_paso", "label": "Comprobación estado llave de paso de alimentación", "type": "checklist", "options": REV_OPTS},
                {"key": "salida_grifos", "label": "Comprobación de salida de agua en los grifos", "type": "checklist", "options": REV_OPTS},
                {"key": "collarin", "label": "Revisión collarín desagüe", "type": "checklist", "options": REV_OPTS},
                {"key": "revision_general", "label": "Revisión general de todo el sistema", "type": "checklist", "options": REV_OPTS},
                {"key": "estado_conservacion", "label": "Estado de conservación del sistema. Recomendaciones", "type": "checklist", "options": REV_OPTS},
                {"key": "estanqueidad", "label": "Comprobación de estanqueidad del sistema", "type": "checklist", "options": REV_OPTS},
            ]},
            {"title": "Observaciones", "fields": [FIRMAS_NOTE]},
        ],
    },
    # ---------------- INSTALACIONES ----------------
    {
        "id": "black_star",
        "name": "Black Star",
        "subtitle": "Parte de instalación · Embotelladora",
        "category": "instalaciones",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "n_cliente", "label": "Nº Cliente", "type": "text"},
                {"key": "n_serie_embotelladora", "label": "Nº serie embotelladora", "type": "text"},
                {"key": "n_serie_osmosis", "label": "Nº serie ósmosis", "type": "text"},
                {"key": "lugar_instalacion", "label": "Lugar instalación", "type": "text"},
                {"key": "distancia_toma", "label": "Distancia de la toma", "type": "text"},
                {"key": "gas", "label": "Configuración", "type": "gasnogas"},
            ]},
            {"title": "Anotaciones del servicio técnico-instalador", "fields": [
                {"key": "presion_agua", "label": "Presión de agua", "type": "text", "keyboard": "decimal"},
                {"key": "tds_red", "label": "T.D.S agua red", "type": "text", "keyboard": "decimal"},
                {"key": "tds_osmosis", "label": "T.D.S agua ósmosis", "type": "text", "keyboard": "decimal"},
                {"key": "desinfeccion_peroxido", "label": "Desinfección con peróxido", "type": "checkbox"},
                {"key": "presion_gas", "label": "Presión del gas", "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Materiales consumibles utilizados", "fields": _materials([
                "Ladrón corriente suco doble", "Manguera de corriente 3x1", "Llave de paso entrada ósmosis",
                "Canaleta", "Conexiones rápidas, otros", "Tubería", "Botellas serigrafía Aquona",
                "Reducciones, ampliaciones",
            ]) + [
                {"key": "n_botellas", "label": "Nº botellas entregadas", "type": "text", "keyboard": "numeric"},
                {"key": "tuberia_medidas", "label": "Tubería (medidas: 3/8, 1/4, 5/16, 1/4-5/16, 1/4-3/8)", "type": "text"},
                {"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"},
            ]},
            {"title": "Programación", "fields": [
                {"key": "idioma", "label": "Idioma", "type": "text"},
                {"key": "volumen", "label": "Volumen", "type": "text"},
            ]},
            {"title": "Observaciones", "fields": [FIRMAS_NOTE]},
        ],
    },
    {
        "id": "fuentes",
        "name": "Fuentes",
        "subtitle": "Rialta / Pacific / Marea",
        "category": "instalaciones",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "n_cliente", "label": "Nº Cliente", "type": "text"},
                {"key": "n_serie", "label": "Nº serie", "type": "text"},
                {"key": "modelo", "label": "Modelo (Rialta / Pacific / Marea / XS)", "type": "text"},
                {"key": "lugar_instalacion", "label": "Lugar instalación", "type": "text"},
                {"key": "distancia_toma", "label": "Distancia de la toma", "type": "text"},
                {"key": "presion_agua", "label": "Presión de agua", "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Anotaciones del servicio técnico-instalador", "fields": [
                {"key": "depurador_bomba", "label": "Depurador con bomba o sin", "type": "text"},
                {"key": "tds_red", "label": "T.D.S agua red", "type": "text", "keyboard": "decimal"},
                {"key": "tds_osmosis", "label": "T.D.S agua ósmosis", "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Materiales consumibles utilizados", "fields": _materials([
                "Ladrón corriente suco doble", "Manguera de corriente 3x1", "Alargador corriente con 3 bases",
                "Base enchufe aérea hembra", "Clavija aérea macho", "Base enchufe superficie suco",
                "Canaleta", "Tubería", "Latiguillos", "Adaptador grifo pared (Ud)", "Reducciones, ampliaciones",
                "Llave de paso entrada ósmosis", "Conexiones rápidas, otros", "Presión de piloto flujo de agua",
            ]) + [{"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"}]},
            {"title": "Observaciones", "fields": [FIRMAS_NOTE]},
        ],
    },
    {
        "id": "oslo",
        "name": "OSLO Ósmosis",
        "subtitle": "Parte de instalación · Ósmosis",
        "category": "instalaciones",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "n_cliente", "label": "Nº Cliente", "type": "text"},
                {"key": "n_serie", "label": "Nº serie", "type": "text"},
                {"key": "lugar_instalacion", "label": "Lugar instalación", "type": "text"},
                {"key": "distancia_toma", "label": "Distancia de la toma", "type": "text"},
                {"key": "grifo_encimera", "label": "Grifo en encimera o fregadero", "type": "checkbox"},
                {"key": "grifo_3_vias", "label": "Grifo de 3 vías", "type": "checkbox"},
            ]},
            {"title": "Anotaciones del servicio técnico-instalador", "fields": [
                {"key": "presion_agua", "label": "Presión de agua", "type": "text", "keyboard": "decimal"},
                {"key": "tds_red", "label": "T.D.S agua red", "type": "text", "keyboard": "decimal"},
                {"key": "tds_osmosis", "label": "T.D.S agua ósmosis", "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Materiales consumibles utilizados", "fields": _materials([
                "Ladrón corriente suco doble", "Manguera de corriente 3x1", "Alargador corriente con 3 bases",
                "Base enchufe aérea hembra", "Clavija aérea macho", "Base enchufe superficie suco",
                "Canaleta", "Tubería", "Latiguillos", "Adaptador grifo pared (Ud)", "Reducciones, ampliaciones",
                "Llave de paso entrada ósmosis", "Grifo ósmosis", "Conexiones rápidas, otros",
                "Presión de piloto flujo de agua",
            ]) + [{"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"}]},
            {"title": "Observaciones", "fields": [FIRMAS_NOTE]},
        ],
    },
]

DEFAULT_PRICES = [
    {"name": "Revisión estándar", "category": "revision", "price": 45.0, "unit": "ud"},
    {"name": "Revisión completa", "category": "revision", "price": 75.0, "unit": "ud"},
    {"name": "Filtro P.F", "category": "extra", "price": 25.0, "unit": "ud"},
    {"name": "Cartucho perlas de lluvia", "category": "extra", "price": 35.0, "unit": "ud"},
    {"name": "Junta principal de cierre", "category": "extra", "price": 12.0, "unit": "ud"},
    {"name": "Pila distribución desagüe", "category": "extra", "price": 8.0, "unit": "ud"},
    {"name": "Latiguillo", "category": "extra", "price": 6.5, "unit": "ud"},
    {"name": "Membrana ósmosis", "category": "extra", "price": 55.0, "unit": "ud"},
    {"name": "Grifo ósmosis", "category": "extra", "price": 40.0, "unit": "ud"},
    {"name": "Botella serigrafía Aquona", "category": "extra", "price": 9.0, "unit": "ud"},
    {"name": "Mano de obra", "category": "extra", "price": 30.0, "unit": "h"},
]
