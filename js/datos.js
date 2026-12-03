"use strict";

/* SafeTaller - Persistencia local, importacion y exportacion de datos. */
(function (global) {
  const CLAVE_REGISTROS = "safetaller_registros";
  const CLAVE_FILTROS = "safetaller_filtros";

  const datosSimulados = [
    {
      id: "sim-001", codigo: "INS-0001", fechaInspeccion: "2026-11-03",
      area: "Zona de elevadores", inspector: "Inspector de prueba",
      tipoPeligro: "Mecánico",
      descripcion: "Herramienta manual colocada en una zona de paso cercana al elevador.",
      consecuencia: "Posible tropiezo, caída al mismo nivel o golpe durante el desplazamiento.",
      probabilidad: "Media", severidad: "Moderada", nivelNumero: 4, nivelTexto: "Medio",
      medida: "Retirar la herramienta y habilitar un lugar señalizado para su almacenamiento.",
      responsable: "Responsable de mantenimiento", fechaLimite: "2026-11-20",
      estado: "En proceso", observaciones: "Registro de demostración.",
      esSimulado: true, fechaCreacion: "2026-11-03T10:00:00.000Z", fechaActualizacion: "2026-11-08T10:00:00.000Z"
    },
    {
      id: "sim-002", codigo: "INS-0002", fechaInspeccion: "2026-11-04",
      area: "Área de diagnóstico", inspector: "Inspector de prueba",
      tipoPeligro: "Eléctrico",
      descripcion: "Cable de extensión dispuesto sin protección junto a una superficie de tránsito.",
      consecuencia: "Posible deterioro del aislamiento, contacto eléctrico o tropiezo.",
      probabilidad: "Alta", severidad: "Grave", nivelNumero: 9, nivelTexto: "Crítico",
      medida: "Retirar la extensión del tránsito y verificar el estado del cable antes de reutilizarlo.",
      responsable: "Técnico de demostración", fechaLimite: "2026-11-12",
      estado: "Pendiente", observaciones: "Clasificación educativa y preliminar.",
      esSimulado: true, fechaCreacion: "2026-11-04T11:00:00.000Z", fechaActualizacion: "2026-11-04T11:00:00.000Z"
    },
    {
      id: "sim-003", codigo: "INS-0003", fechaInspeccion: "2026-11-05",
      area: "Almacén de repuestos", inspector: "Inspector de prueba",
      tipoPeligro: "Locativo",
      descripcion: "Materiales almacenados fuera de la zona demarcada y próximos a la circulación.",
      consecuencia: "Posible obstrucción del paso, tropiezo o caída de objetos.",
      probabilidad: "Media", severidad: "Moderada", nivelNumero: 4, nivelTexto: "Medio",
      medida: "Reubicar los materiales dentro de la zona identificada y mantener libre la circulación.",
      responsable: "Responsable de mantenimiento", fechaLimite: "2026-11-15",
      estado: "Cerrado", observaciones: "Medida simulada como verificada.",
      esSimulado: true, medidaVerificada: true, fechaRevision: "2026-11-10",
      fechaCreacion: "2026-11-05T09:00:00.000Z", fechaActualizacion: "2026-11-10T09:00:00.000Z"
    },
    {
      id: "sim-004", codigo: "INS-0004", fechaInspeccion: "2026-11-06",
      area: "Área de cambio de neumáticos", inspector: "Inspector de prueba",
      tipoPeligro: "Ergonómico",
      descripcion: "Manipulación manual de una rueda sin apoyo mecánico durante una tarea demostrativa.",
      consecuencia: "Posible sobreesfuerzo y molestia musculoesquelética.",
      probabilidad: "Alta", severidad: "Moderada", nivelNumero: 6, nivelTexto: "Alto",
      medida: "Utilizar ayuda mecánica disponible y revisar la técnica de manipulación antes de la tarea.",
      responsable: "Técnico de demostración", fechaLimite: "2026-11-22",
      estado: "En proceso", observaciones: "Dato simulado para fines académicos.",
      esSimulado: true, fechaCreacion: "2026-11-06T12:00:00.000Z", fechaActualizacion: "2026-11-09T12:00:00.000Z"
    },
    {
      id: "sim-005", codigo: "INS-0005", fechaInspeccion: "2026-11-07",
      area: "Zona de lubricación", inspector: "Inspector de prueba",
      tipoPeligro: "Químico",
      descripcion: "Recipiente de demostración colocado sin una identificación visible de su contenido.",
      consecuencia: "Posible uso incorrecto, contacto no previsto o mezcla incompatible.",
      probabilidad: "Baja", severidad: "Grave", nivelNumero: 3, nivelTexto: "Medio",
      medida: "Mantener el recipiente cerrado e identificarlo según la información validada del producto.",
      responsable: "Responsable de mantenimiento", fechaLimite: "2026-11-25",
      estado: "Pendiente", observaciones: "No representa una sustancia ni empresa real.",
      esSimulado: true, fechaCreacion: "2026-11-07T08:00:00.000Z", fechaActualizacion: "2026-11-07T08:00:00.000Z"
    },
    {
      id: "sim-006", codigo: "INS-0006", fechaInspeccion: "2026-11-08",
      area: "Zona de almacenamiento temporal", inspector: "Inspector de prueba",
      tipoPeligro: "Incendio",
      descripcion: "Material combustible de demostración ubicado cerca de una posible fuente de ignición.",
      consecuencia: "Posible inicio y propagación de un incendio.",
      probabilidad: "Alta", severidad: "Grave", nivelNumero: 9, nivelTexto: "Crítico",
      medida: "Separar el material y verificar las condiciones del área con una persona competente.",
      responsable: "Responsable del taller", fechaLimite: "2026-11-18",
      estado: "Pendiente", observaciones: "Ejemplo exclusivamente académico.",
      esSimulado: true, fechaCreacion: "2026-11-08T13:00:00.000Z", fechaActualizacion: "2026-11-08T13:00:00.000Z"
    }
  ];

  function almacenamientoDisponible() {
    try {
      const prueba = "__safetaller_prueba__";
      localStorage.setItem(prueba, prueba);
      localStorage.removeItem(prueba);
      return true;
    } catch (error) {
      return false;
    }
  }

  function clonar(valor) {
    return JSON.parse(JSON.stringify(valor));
  }

  function obtenerRegistros() {
    if (!almacenamientoDisponible()) return [];
    try {
      const contenido = localStorage.getItem(CLAVE_REGISTROS);
      if (!contenido) return [];
      const registros = JSON.parse(contenido);
      return Array.isArray(registros) ? registros : [];
    } catch (error) {
      console.error("SafeTaller: no se pudieron leer los registros.", error);
      return [];
    }
  }

  function guardarRegistros(registros) {
    if (!almacenamientoDisponible()) {
      throw new Error("El almacenamiento local no está disponible.");
    }
    if (!Array.isArray(registros)) {
      throw new TypeError("Los registros deben enviarse como un arreglo.");
    }
    localStorage.setItem(CLAVE_REGISTROS, JSON.stringify(registros));
    global.dispatchEvent(new CustomEvent("safetaller:datos-actualizados", { detail: { total: registros.length } }));
    return registros;
  }

  function generarId() {
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      return global.crypto.randomUUID();
    }
    return `st-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function existeCodigo(codigo, idExcluir = "") {
    const normalizado = String(codigo || "").trim().toUpperCase();
    return obtenerRegistros().some((registro) =>
      String(registro.codigo || "").toUpperCase() === normalizado && registro.id !== idExcluir
    );
  }

  function siguienteCodigo() {
    const numeros = obtenerRegistros()
      .map((registro) => /^INS-(\d{4})$/.exec(String(registro.codigo || "").toUpperCase()))
      .filter(Boolean)
      .map((coincidencia) => Number(coincidencia[1]));
    const siguiente = numeros.length ? Math.max(...numeros) + 1 : 1;
    return `INS-${String(siguiente).padStart(4, "0")}`;
  }

  function crearRegistro(datos) {
    const codigo = String(datos.codigo || "").trim().toUpperCase();
    if (existeCodigo(codigo)) throw new Error(`El código ${codigo} ya existe.`);
    const ahora = new Date().toISOString();
    const registro = {
      ...datos,
      id: datos.id || generarId(),
      codigo,
      esSimulado: Boolean(datos.esSimulado),
      fechaCreacion: datos.fechaCreacion || ahora,
      fechaActualizacion: ahora
    };
    const registros = obtenerRegistros();
    registros.push(registro);
    guardarRegistros(registros);
    return registro;
  }

  function actualizarRegistro(id, cambios) {
    const registros = obtenerRegistros();
    const indice = registros.findIndex((registro) => registro.id === id);
    if (indice < 0) throw new Error("No se encontró el registro solicitado.");
    const codigo = String(cambios.codigo || registros[indice].codigo).trim().toUpperCase();
    if (existeCodigo(codigo, id)) throw new Error(`El código ${codigo} ya existe.`);
    registros[indice] = {
      ...registros[indice],
      ...cambios,
      id,
      codigo,
      fechaCreacion: registros[indice].fechaCreacion,
      fechaActualizacion: new Date().toISOString()
    };
    guardarRegistros(registros);
    return registros[indice];
  }

  function eliminarRegistro(id) {
    const registros = obtenerRegistros();
    const filtrados = registros.filter((registro) => registro.id !== id);
    if (filtrados.length === registros.length) return false;
    guardarRegistros(filtrados);
    return true;
  }

  function obtenerRegistroPorId(id) {
    return obtenerRegistros().find((registro) => registro.id === id) || null;
  }

  function descargarArchivo(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function exportarJSON() {
    const registros = obtenerRegistros();
    const paquete = {
      sistema: "SafeTaller",
      version: 1,
      fechaExportacion: new Date().toISOString(),
      advertencia: "Datos almacenados localmente. La clasificación de riesgo es educativa y preliminar.",
      registros
    };
    const fecha = new Date().toISOString().slice(0, 10);
    descargarArchivo(`safetaller_registros_${fecha}.json`, JSON.stringify(paquete, null, 2), "application/json");
    return paquete;
  }

  function validarRegistroImportado(registro, indice) {
    const obligatorios = ["codigo", "fechaInspeccion", "area", "inspector", "tipoPeligro", "descripcion", "consecuencia", "probabilidad", "severidad", "nivelTexto", "medida", "responsable", "fechaLimite", "estado"];
    if (!registro || typeof registro !== "object" || Array.isArray(registro)) {
      throw new Error(`El elemento ${indice + 1} no es un registro válido.`);
    }
    for (const campo of obligatorios) {
      if (registro[campo] === undefined || String(registro[campo]).trim() === "") {
        throw new Error(`El registro ${indice + 1} no contiene el campo obligatorio: ${campo}.`);
      }
    }
    if (!/^INS-\d{4}$/.test(String(registro.codigo).toUpperCase())) {
      throw new Error(`El registro ${indice + 1} tiene un código inválido.`);
    }
    if (!["Pendiente", "En proceso", "Cerrado"].includes(registro.estado)) {
      throw new Error(`El registro ${indice + 1} tiene un estado inválido.`);
    }
    return true;
  }

  async function importarJSON(archivo) {
    if (!(archivo instanceof File)) throw new Error("Selecciona un archivo JSON válido.");
    if (archivo.size > 2 * 1024 * 1024) throw new Error("El archivo supera el límite académico de 2 MB.");
    let contenido;
    try {
      contenido = JSON.parse(await archivo.text());
    } catch (error) {
      throw new Error("El archivo no contiene un JSON válido.");
    }
    const importados = Array.isArray(contenido) ? contenido : contenido.registros;
    if (!Array.isArray(importados)) throw new Error("La estructura del archivo no corresponde a SafeTaller.");
    importados.forEach(validarRegistroImportado);

    const actuales = obtenerRegistros();
    const codigos = new Set(actuales.map((r) => r.codigo.toUpperCase()));
    const aceptados = [];
    const omitidos = [];
    for (const original of importados) {
      const registro = clonar(original);
      registro.codigo = registro.codigo.toUpperCase();
      if (codigos.has(registro.codigo)) {
        omitidos.push(registro.codigo);
        continue;
      }
      registro.id = generarId();
      registro.esSimulado = Boolean(registro.esSimulado);
      registro.fechaCreacion = registro.fechaCreacion || new Date().toISOString();
      registro.fechaActualizacion = new Date().toISOString();
      codigos.add(registro.codigo);
      aceptados.push(registro);
    }
    guardarRegistros([...actuales, ...aceptados]);
    return { importados: aceptados.length, omitidos };
  }

  function cargarDatosSimulados() {
    const actuales = obtenerRegistros();
    const codigos = new Set(actuales.map((r) => String(r.codigo).toUpperCase()));
    const nuevos = datosSimulados.filter((r) => !codigos.has(r.codigo.toUpperCase())).map(clonar);
    if (nuevos.length) guardarRegistros([...actuales, ...nuevos]);
    return nuevos.length;
  }

  function limpiarDatosSimulados() {
    const actuales = obtenerRegistros();
    const restantes = actuales.filter((registro) => registro.esSimulado !== true);
    const eliminados = actuales.length - restantes.length;
    guardarRegistros(restantes);
    return eliminados;
  }

  function obtenerFiltros() {
    try {
      return JSON.parse(sessionStorage.getItem(CLAVE_FILTROS)) || {};
    } catch (error) {
      return {};
    }
  }

  function guardarFiltros(filtros) {
    sessionStorage.setItem(CLAVE_FILTROS, JSON.stringify(filtros || {}));
  }

  const api = {
    CLAVE_REGISTROS, CLAVE_FILTROS, datosSimulados, almacenamientoDisponible,
    obtenerRegistros, guardarRegistros, crearRegistro, actualizarRegistro,
    eliminarRegistro, obtenerRegistroPorId, generarId, existeCodigo,
    siguienteCodigo, exportarJSON, importarJSON, cargarDatosSimulados,
    limpiarDatosSimulados, obtenerFiltros, guardarFiltros
  };

  global.SafeTallerDatos = api;
  Object.assign(global, {
    obtenerRegistros, guardarRegistros, crearRegistro, actualizarRegistro,
    eliminarRegistro, obtenerRegistroPorId, generarId, existeCodigo,
    exportarJSON, importarJSON, limpiarDatosSimulados
  });
})(window);
