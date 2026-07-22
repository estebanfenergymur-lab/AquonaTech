# AQUONA field-service form templates.
# Field types used by the frontend renderer:
#   text | number | textarea | date | checklist | checkbox | gasnogas
# checklist -> options list, single-select.
# Each template has an "image" key mapping to src/machines.ts (MACHINE_IMAGES).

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


def _cl(key, label, opts=None):
    return {"key": key, "label": label, "type": "checklist", "options": opts or REV_OPTS}


REV_CLIENTE = [
    {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
    {"key": "fecha", "label": "Fecha", "type": "date"},
    {"key": "razon_social", "label": "Cliente / Razón social", "type": "text"},
    {"key": "n_cliente", "label": "Nº Cliente", "type": "text"},
    {"key": "direccion", "label": "Dirección instalación", "type": "text"},
    {"key": "tel_movil", "label": "Teléfono", "type": "text", "keyboard": "phone"},
]

OSMOSIS_REV_ELEMENTS = [
    {"key": "tds_red", "label": "T.D.S Agua red", "type": "text", "keyboard": "decimal"},
    {"key": "tds_salida", "label": "T.D.S de salida", "type": "text", "keyboard": "decimal"},
    {"key": "n_serie", "label": "Nº serie del dispositivo", "type": "text"},
    _cl("desinfeccion_peroxido", "Desinfección con peróxido"),
    _cl("corte_latiguillo", "Corte en latiguillo de conexión"),
    _cl("niveles_ent_sal", "Comprobación niveles ENT/SAL"),
    _cl("cierre_llave", "Cierre sistema llave paso de alimentación"),
    _cl("comprob_llave", "Comprob. estado llave de paso de alimentación"),
    _cl("pivotes", "Colocación de pivotes de montaje de los filtros"),
    _cl("electrovalvulas", "Comprob. de electro válvulas y bomba impulsora"),
    _cl("nuevos_filtros", "Colocación de nuevos filtros"),
    _cl("nueva_membrana", "Colocación de nueva membrana"),
    _cl("puesta_marcha", "Puesta en marcha en general"),
    _cl("revision_general", "Revisión general de todo el sistema"),
    _cl("collarin", "Revisión collarín desagüe"),
    _cl("estanqueidad", "Comprobación de estanqueidad del sistema"),
    _cl("estado_conservacion", "Estado de conservación del sistema (Recomd.)"),
]

OZONO_REV_PARTS = [
    _cl(k, l, ["Bien", "Mal"]) for k, l in [
        ("transformador", "Transformador"), ("llave_corte", "Llave de corte"),
        ("grifo", "Grifo"), ("selector", "Selector"), ("manguera", "Manguera"),
        ("latiguillos", "Latiguillos"), ("carcasa", "Carcasa"),
    ]
]

DEFAULT_ECOFROG_TASKS = [
    "Limpieza general", "Limpieza de filtro / prefiltro", "Comprobación del nivel Redox",
    "Revisión de sonda / electrodo", "Revisión de la bomba dosificadora",
    "Comprobación de fugas y conexiones", "Verificación de programación / temporizador",
    "Comprobación de producción de ozono",
]


def _materials(names):
    return [{"key": "mat_" + str(i), "label": n, "type": "checkbox"} for i, n in enumerate(names)]


OBS = {"key": "observaciones", "label": "Observaciones", "type": "textarea"}

# Client data used in the newer installation parts (short version)
def cliente_inst(extra=None):
    base = [
        {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
        {"key": "fecha", "label": "Fecha", "type": "date"},
        {"key": "razon_social", "label": "Razón social / Nombre", "type": "text"},
        {"key": "n_cliente", "label": "Nº Cliente", "type": "text"},
        {"key": "n_serie", "label": "Nº serie", "type": "text"},
        {"key": "lugar_instalacion", "label": "Lugar instalación", "type": "text"},
        {"key": "distancia_toma", "label": "Distancia de la toma", "type": "text"},
        {"key": "tel_movil", "label": "Teléfono", "type": "text", "keyboard": "phone"},
    ]
    if extra:
        base += extra
    return base


OSMOSIS_MATERIALS = _materials([
    "Ladrón corriente suco doble", "Manguera de corriente 3x1", "Alargador corriente con 3 bases",
    "Base enchufe aérea hembra", "Clavija aérea macho", "Base enchufe superficie suco",
    "Canaleta", "Tubería", "Latiguillos", "Adaptador grifo pared (Ud)", "Reducciones, ampliaciones",
    "Llave de paso entrada ósmosis", "Grifo ósmosis", "Conexiones rápidas, otros",
    "Presión de piloto flujo de agua",
])

FUENTES_MATERIALS = _materials([
    "Ladrón corriente suco doble", "Manguera de corriente 3x1", "Alargador corriente con 3 bases",
    "Base enchufe aérea hembra", "Clavija aérea macho", "Base enchufe superficie suco",
    "Canaleta", "Tubería", "Latiguillos", "Adaptador grifo pared (Ud)", "Reducciones, ampliaciones",
    "Llave de paso entrada ósmosis", "Conexiones rápidas, otros", "Presión de piloto flujo de agua",
])

OZONO_MATERIALS = _materials([
    "Reducción 3/4 H - 1/2 M", "Latiguillos 1 1/2 H - H", "Latiguillos 1 1/2 M - H",
    "Distribuidor doble", 'Ladrón fijo "T"', "Ladrón cable",
])

SMART_MATERIALS = _materials([
    "Ladrón corriente suco doble", "Manguera de corriente 3x1", "Alargador corriente con 3 bases",
    "Adaptador grifo pared (Ud)", "Base enchufe aérea hembra", "Reducción, ampliaciones",
    "Base enchufe superficie suco", "Bridas", "Clavija aérea macho", "Latiguillos",
])

ORION_INST_MATERIALS = _materials([
    "Latiguillos", "Reducciones", "Llaves de paso", "Bypass", "Codos", "Te's", "Desagüe", "Prefiltro",
])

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

TEMPLATES = [
    # ---------------- REVISIONES ----------------
    {
        "id": "orion_2_0", "name": "ORION 2.0", "subtitle": "Dispositivo Ecológico Antical",
        "category": "revisiones", "image": "orion",
        "sections": [
            {"title": "Datos del cliente", "fields": CLIENTE_FIELDS},
            {"title": "Elementos a revisar o sustituir", "fields": ORION_REVISION_ELEMENTS},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "orion_antical", "name": "ORION Antical", "subtitle": "Dispositivo Ecológico Contra la Cal",
        "category": "revisiones", "image": "orion",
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
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    # ---------------- INSTALACIONES ----------------
    {
        "id": "orion_2_0_inst", "name": "ORION 2.0", "subtitle": "Parte de instalación · Antical",
        "category": "instalaciones", "image": "orion",
        "sections": [
            {"title": "Datos del cliente", "fields": cliente_inst([
                {"key": "presion_agua", "label": "Presión de agua", "type": "text", "keyboard": "decimal"},
            ])},
            {"title": "Anotaciones del servicio técnico-instalador", "fields": [
                {"key": "regulador_temp", "label": "Regulador de temperatura", "type": "text"},
                {"key": "tds_red", "label": "T.D.S agua red", "type": "text", "keyboard": "decimal"},
                {"key": "tds_osmosis", "label": "T.D.S agua ósmosis", "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Materiales consumibles utilizados", "fields": ORION_INST_MATERIALS + [
                {"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"},
            ]},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "black_star", "name": "Black Star", "subtitle": "Parte de instalación · Embotelladora",
        "category": "instalaciones", "image": "blackstar",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "razon_social", "label": "Razón social / Nombre", "type": "text"},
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
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "osmosis", "name": "Ósmosis", "subtitle": "RIO · Rainbow · Vyrta",
        "category": "instalaciones", "image": "osmosis",
        "sections": [
            {"title": "Datos del cliente", "fields": cliente_inst([
                {"key": "modelo", "label": "Modelo", "type": "checklist", "options": ["RIO", "Rainbow", "Vyrta"]},
                {"key": "color", "label": "Color (Rainbow)", "type": "text"},
                {"key": "grifo_encimera", "label": "Grifo en encimera o fregadero", "type": "checkbox"},
                {"key": "grifo_3_vias", "label": "Grifo de 3 vías", "type": "checkbox"},
            ])},
            {"title": "Anotaciones del servicio técnico-instalador", "fields": [
                {"key": "presion_agua", "label": "Presión de agua", "type": "text", "keyboard": "decimal"},
                {"key": "tds_red", "label": "T.D.S agua red", "type": "text", "keyboard": "decimal"},
                {"key": "tds_osmosis", "label": "T.D.S agua ósmosis", "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Materiales consumibles utilizados", "fields": OSMOSIS_MATERIALS + [
                {"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"},
            ]},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "oslo", "name": "OSLO Ósmosis", "subtitle": "Parte de instalación · Ósmosis",
        "category": "instalaciones", "image": "osmosis",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "razon_social", "label": "Razón social / Nombre", "type": "text"},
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
            {"title": "Materiales consumibles utilizados", "fields": OSMOSIS_MATERIALS + [
                {"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"},
            ]},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "fuentes", "name": "Fuentes", "subtitle": "Rialta · Pacific · Marea",
        "category": "instalaciones", "image": "fuentes",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                {"key": "modelo", "label": "Modelo", "type": "checklist", "options": ["Rialta", "Pacific", "Marea"]},
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "razon_social", "label": "Razón social / Nombre", "type": "text"},
                {"key": "n_cliente", "label": "Nº Cliente", "type": "text"},
                {"key": "n_serie", "label": "Nº serie", "type": "text"},
                {"key": "distancia_toma", "label": "Distancia de la toma", "type": "text"},
            ]},
            {"title": "Anotaciones del servicio técnico-instalador", "fields": [
                {"key": "presion_agua", "label": "Presión de agua", "type": "text", "keyboard": "decimal"},
                {"key": "tds_red", "label": "T.D.S agua red", "type": "text", "keyboard": "decimal"},
                {"key": "tds_osmosis", "label": "T.D.S agua ósmosis", "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Materiales consumibles utilizados", "fields": FUENTES_MATERIALS + [
                {"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"},
            ]},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "smart_water", "name": "Smart Water", "subtitle": "Parte de instalación",
        "category": "instalaciones", "image": "smartwater",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "razon_social", "label": "Razón social / Nombre", "type": "text"},
                {"key": "n_cliente", "label": "Nº Cliente", "type": "text"},
                {"key": "n_serie", "label": "Nº serie", "type": "text"},
                {"key": "lugar_instalacion", "label": "Lugar instalación", "type": "text"},
            ]},
            {"title": "Anotaciones del servicio técnico-instalador", "fields": [
                {"key": "presion_agua", "label": "Presión de agua", "type": "text", "keyboard": "decimal"},
                {"key": "superficie", "label": "Superficie", "type": "text"},
                {"key": "dureza_agua", "label": "Dureza del agua", "type": "text"},
                {"key": "material_tuberias", "label": "Material tuberías", "type": "text"},
                {"key": "diametro_tuberia", "label": "Diámetro tubería", "type": "text"},
                {"key": "abrazaderas", "label": "Abrazaderas", "type": "checklist", "options": ["15", "18", "22"]},
            ]},
            {"title": "Materiales utilizados", "fields": SMART_MATERIALS + [
                {"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"},
            ]},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "ozono", "name": "Ozono", "subtitle": "EcofrogPro · Dual Clean · Industrial",
        "category": "instalaciones", "image": "ozono",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                {"key": "modelo", "label": "Modelo", "type": "checklist", "options": ["EcofrogPro", "Dual Clean 2.0", "Ecofrog Industrial"]},
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "razon_social", "label": "Razón social / Nombre", "type": "text"},
                {"key": "n_cliente", "label": "Nº Cliente", "type": "text"},
                {"key": "direccion", "label": "Dirección instalación", "type": "text"},
            ]},
            {"title": "Anotaciones del servicio técnico-instalador", "fields": [
                {"key": "n_serie", "label": "Nº de serie", "type": "text"},
                {"key": "nivel_redox", "label": 'Nivel Redox "Mv"', "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Materiales utilizados", "fields": OZONO_MATERIALS + [
                {"key": "otros_materiales", "label": "Otros materiales", "type": "textarea"},
            ]},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "ecofrog_revision", "name": "Revisión Ecofrog", "subtitle": "Mantenimiento ozono (Ecochek)",
        "category": "ecofrog", "image": "ozono",
        "sections": [
            {"title": "Datos generales", "fields": [
                {"key": "n_contrato", "label": "Nº Contrato", "type": "text"},
                {"key": "fecha", "label": "Fecha", "type": "date"},
                {"key": "hora_inicio", "label": "Hora inicio / Horario", "type": "text"},
                {"key": "razon_social", "label": "Cliente / Razón social", "type": "text"},
                {"key": "direccion", "label": "Dirección instalación", "type": "text"},
                {"key": "tel_movil", "label": "Teléfono", "type": "text", "keyboard": "phone"},
                {"key": "marca_modelo", "label": "Marca / Modelo", "type": "checklist", "options": ["EcofrogPro", "Dual Clean 2.0", "Ecofrog Industrial"]},
                {"key": "n_serie", "label": "Nº de serie", "type": "text"},
            ]},
            {"title": "Estado y mediciones", "fields": [
                {"key": "estado_general", "label": "Estado general del dispositivo", "type": "textarea"},
                {"key": "nivel_redox", "label": 'Nivel Redox "Mv"', "type": "text", "keyboard": "decimal"},
                {"key": "accesibilidad_equipo", "label": "Accesibilidad al equipo", "type": "checkbox"},
            ]},
            {"title": "Operaciones de mantenimiento", "fields": [
                {"key": "op_limpieza_general", "label": "Limpieza general", "type": "checklist", "options": ["Realizada", "No", "N.A."]},
                {"key": "op_filtro_prefiltro", "label": "Limpieza de filtro / prefiltro", "type": "checklist", "options": ["Realizada", "No", "N.A."]},
                {"key": "op_nivel_redox", "label": "Comprobación del nivel Redox", "type": "checklist", "options": ["Realizada", "No", "N.A."]},
                {"key": "op_sonda", "label": "Revisión de sonda / electrodo", "type": "checklist", "options": ["Realizada", "No", "N.A."]},
                {"key": "op_bomba", "label": "Revisión de la bomba dosificadora", "type": "checklist", "options": ["Realizada", "No", "N.A."]},
                {"key": "op_fugas", "label": "Comprobación de fugas y conexiones", "type": "checklist", "options": ["Realizada", "No", "N.A."]},
                {"key": "op_programacion", "label": "Verificación de programación / temporizador", "type": "checklist", "options": ["Realizada", "No", "N.A."]},
                {"key": "op_produccion_ozono", "label": "Comprobación de producción de ozono", "type": "checklist", "options": ["Realizada", "No", "N.A."]},
            ]},
            {"title": "Incidencias", "fields": [
                {"key": "incidencias", "label": "Incidencias detectadas", "type": "textarea"},
            ]},
            {"title": "Recomendaciones al cliente", "fields": [
                {"key": "recomendaciones", "label": "Consejos, alertas, mantenimiento recomendado", "type": "textarea"},
            ]},
            {"title": "Estado final del equipo", "fields": [
                {"key": "estado_final", "label": "Estado final", "type": "checklist", "options": ["Equipo operativo", "Operativo con observaciones", "Requiere intervención", "Fuera de garantía"]},
                {"key": "observaciones_finales", "label": "Observaciones finales", "type": "textarea"},
            ]},
        ],
    },
    {
        "id": "fuentes_rev", "name": "Fuentes", "subtitle": "Parte de revisión",
        "category": "revisiones", "image": "fuentes",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                _cl("modelo", "Modelo", ["Rialta", "Rialta XS", "Pacific", "Pacific XS", "Marea", "Fresh", "Fresh XS"]),
            ] + REV_CLIENTE},
            {"title": "Elementos a revisar o sustituir", "fields": OSMOSIS_REV_ELEMENTS},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "oslo_rev", "name": "OSLO Ósmosis", "subtitle": "Parte de revisión",
        "category": "revisiones", "image": "osmosis",
        "sections": [
            {"title": "Datos del cliente", "fields": REV_CLIENTE},
            {"title": "Elementos a revisar o sustituir", "fields": OSMOSIS_REV_ELEMENTS},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "osmosis_rev", "name": "Ósmosis", "subtitle": "Parte de revisión",
        "category": "revisiones", "image": "osmosis",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                _cl("modelo", "Modelo", ["RIO", "Rainbow", "Vyrta", "Rain", "8G", "Gold Pro", "I-Pure"]),
            ] + REV_CLIENTE},
            {"title": "Elementos a revisar o sustituir", "fields": OSMOSIS_REV_ELEMENTS},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "osmosis_gold_rev", "name": "Ósmosis GOLD", "subtitle": "Parte de revisión",
        "category": "revisiones", "image": "osmosis",
        "sections": [
            {"title": "Datos del cliente", "fields": REV_CLIENTE},
            {"title": "Elementos a revisar o sustituir", "fields": OSMOSIS_REV_ELEMENTS + [
                _cl("vaciado_sistema", "Vaciado del sistema"),
                _cl("tres_vaciados", "3 vaciados depósito (Recomd.)"),
            ]},
            {"title": "Observaciones", "fields": [OBS]},
        ],
    },
    {
        "id": "ozono_rev", "name": "Ozono", "subtitle": "Parte de revisión",
        "category": "revisiones", "image": "ozono",
        "sections": [
            {"title": "Datos del cliente", "fields": [
                _cl("modelo", "Modelo", ["Dual Clean", "Dual Tech", "Elektra"]),
            ] + REV_CLIENTE},
            {"title": "Datos del dispositivo", "fields": [
                _cl("empresa_instaladora", "Empresa instaladora", ["Montado por Supernova", "Ajeno a Supernova"]),
                {"key": "n_serie", "label": "Nº serie", "type": "text"},
                {"key": "nivel_redox", "label": 'Nivel Redox "Mv"', "type": "text", "keyboard": "decimal"},
            ]},
            {"title": "Desperfectos de conexiones", "fields": OZONO_REV_PARTS},
            {"title": "Cambio de filtros", "fields": [
                _cl("estado_filtro", "Estado del filtro cambiado", ["Rosa", "Morado", "Azul"]),
                _cl("cambio_filtros", "Cambio de filtros", ["Sí", "No"]),
            ]},
            {"title": "Observaciones", "fields": [OBS]},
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



# ---------------- Required / photo-capable field normalization ----------------
# Serial-number fields: mandatory + allow attaching a photo of the label.
# TDS output fields: mandatory (tds_salida in revisiones, tds_osmosis in instalaciones).
_SERIAL_KEYS = {"n_serie", "n_serie_embotelladora", "n_serie_osmosis"}
_TDS_OUTPUT_KEYS = {"tds_salida", "tds_osmosis"}


def _normalize_required(templates):
    for t in templates:
        for sec in t.get("sections", []):
            for f in sec.get("fields", []):
                k = f.get("key", "")
                if k in _SERIAL_KEYS or k.startswith("n_serie"):
                    f["required"] = True
                    f["photo"] = True
                elif k in _TDS_OUTPUT_KEYS:
                    f["required"] = True
    return templates


_normalize_required(TEMPLATES)
