"use strict";

/* SafeTaller - Interfaz, automatizaciones, consultas, seguimiento y reportes. */
(function (global) {
  const D = global.SafeTallerDatos;
  const V = global.SafeTallerValidaciones;

  const $ = (selector, contexto = document) => contexto.querySelector(selector);
  const $$ = (selector, contexto = document) => [...contexto.querySelectorAll(selector)];

  function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>'"]/g, (caracter) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    })[caracter]);
  }

  function hoyLocal() {
    const ahora = new Date();
    const local = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }

  function formatearFecha(valor) {
    if (!valor) return "Sin fecha";
    const fecha = new Date(`${valor}T00:00:00`);
    return Number.isNaN(fecha.getTime()) ? valor : new Intl.DateTimeFormat("es-PE").format(fecha);
  }

  function diasRestantes(fechaLimite) {
    if (!fechaLimite) return null;
    const hoy = new Date(`${hoyLocal()}T00:00:00`);
    const limite = new Date(`${fechaLimite}T00:00:00`);
    return Math.ceil((limite - hoy) / 86400000);
  }

  function textoDias(registro) {
    if (registro.estado === "Cerrado") return "Medida cerrada";
    const dias = diasRestantes(registro.fechaLimite);
    if (dias === null) return "Sin fecha límite";
    if (dias < 0) return `Medida vencida hace ${Math.abs(dias)} día${Math.abs(dias) === 1 ? "" : "s"}`;
    if (dias === 0) return "La medida vence hoy";
    return `Faltan ${dias} día${dias === 1 ? "" : "s"}`;
  }

  function estaVencida(registro) {
    const dias = diasRestantes(registro.fechaLimite);
    return registro.estado !== "Cerrado" && dias !== null && dias < 0;
  }

  function claseTexto(valor) {
    return String(valor || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
  }

  function insignia(valor, tipo = "estado") {
    const prefijo = tipo === "nivel" ? "nivel" : "estado";
    return `<span class="insignia ${prefijo}-${claseTexto(valor)}">${escaparHTML(valor)}</span>`;
  }

  function mostrarMensaje(contenedor, texto, tipo = "exito") {
    if (!contenedor) return;
    contenedor.hidden = false;
    contenedor.className = `alerta alerta-${tipo}`;
    contenedor.textContent = texto;
    contenedor.setAttribute("role", tipo === "error" ? "alert" : "status");
  }

  function marcarPaginaActiva() {
    const pagina = document.body.dataset.pagina;
    $$("[data-pagina]").forEach((enlace) => {
      if (enlace.dataset.pagina === pagina) {
        enlace.classList.add("activo");
        enlace.setAttribute("aria-current", "page");
      }
    });
  }

  function iniciarMenu() {
    const botonMenu = $(".boton-menu");
    const menu = $("#menu-principal");
    if (botonMenu && menu) {
      botonMenu.addEventListener("click", () => {
        const abierto = botonMenu.getAttribute("aria-expanded") === "true";
        botonMenu.setAttribute("aria-expanded", String(!abierto));
        menu.classList.toggle("abierta", !abierto);
      });
    }

   $$(".boton-submenu").forEach((boton) => {
      boton.addEventListener("click", () => {
        const abierto = boton.getAttribute("aria-expanded") === "true";
        $$(".boton-submenu").forEach((otro) => {
          if (otro !== boton) otro.setAttribute("aria-expanded", "false");
        });
        boton.setAttribute("aria-expanded", String(!abierto));
      });
    });

    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape") {
        $$(".boton-submenu").forEach((boton) => {
          if (boton.getAttribute("aria-expanded") === "true") {
            boton.setAttribute("aria-expanded", "false");
            boton.focus();
          }
        });
      }
    });

    document.addEventListener("click", (evento) => {
      if (!evento.target.closest(".con-submenu")) {
        $$(".boton-submenu").forEach((boton) => boton.setAttribute("aria-expanded", "false"));
      }
    });
  }

  function resumen(registros = D.obtenerRegistros()) {
    return {
      total: registros.length,
      pendientes: registros.filter((r) => r.estado === "Pendiente").length,
      proceso: registros.filter((r) => r.estado === "En proceso").length,
      cerrados: registros.filter((r) => r.estado === "Cerrado").length,
      altos: registros.filter((r) => ["Alto", "Crítico"].includes(r.nivelTexto)).length,
      vencidas: registros.filter(estaVencida).length
    };
  }

  function actualizarIndicadoresInicio() {
    const datos = resumen();
    Object.entries(datos).forEach(([clave, valor]) => {
      $$(`[data-indicador="${clave}"]`).forEach((elemento) => { elemento.textContent = valor; });
    });
  }

  function iniciarPaginaInicio() {
    if (document.body.dataset.pagina !== "inicio") return;
    actualizarIndicadoresInicio();
    $("#btn-cargar-simulados")?.addEventListener("click", () => {
      const cantidad = D.cargarDatosSimulados();
      actualizarIndicadoresInicio();
      const mensaje = cantidad
        ? `Se cargaron ${cantidad} registros simulados con fines exclusivamente académicos.`
        : "Los seis registros simulados ya se encuentran cargados.";
      mostrarMensaje($("#mensajes-globales"), mensaje, "exito");
    });
  }

  function actualizarRiesgoFormulario() {
    const probabilidad = $("#probabilidad");
    const severidad = $("#severidad");
    const salida = $("#resultado-riesgo");
    if (!probabilidad || !severidad || !salida) return;
    const riesgo = V.calcularRiesgo(probabilidad.value, severidad.value);
    salida.className = `tarjeta resultado-riesgo ${riesgo.clase}`.trim();
    $("strong", salida).textContent = riesgo.numero ? `${riesgo.numero} - ${riesgo.texto}` : "Sin calcular";
    $("small", salida).textContent = riesgo.numero
      ? "Clasificación educativa y preliminar. Revisa el resultado antes de guardar."
      : "Selecciona probabilidad y severidad.";
    $("#nivelNumero").value = riesgo.numero || "";
    $("#nivelTexto").value = riesgo.texto === "Sin calcular" ? "" : riesgo.texto;
  }

  function fijarValoresIniciales(formulario) {
    const editando = $("#registro-id")?.value;
    if (!editando) {
      $("#codigo").value = D.siguienteCodigo();
      $("#fechaInspeccion").value = hoyLocal();
      $("#estado").value = "Pendiente";
    }
    $$("textarea[maxlength]", formulario).forEach(V.actualizarContador);
    actualizarRiesgoFormulario();
  }

  function cargarRegistroParaEdicion(formulario) {
    const parametros = new URLSearchParams(location.search);
    const id = parametros.get("editar");
    if (!id) return false;
    const registro = D.obtenerRegistroPorId(id);
    if (!registro) return false;
    const mapa = {
      id: "registro-id", codigo: "codigo", fechaInspeccion: "fechaInspeccion", area: "area",
      inspector: "inspector", tipoPeligro: "tipoPeligro", descripcion: "descripcion",
      consecuencia: "consecuencia", medida: "medida", responsable: "responsable",
      fechaLimite: "fechaLimite", estado: "estado", observaciones: "observaciones"
    };
    Object.entries(mapa).forEach(([propiedad, idCampo]) => {
      const campo = document.getElementById(idCampo);
      if (campo) campo.value = registro[propiedad] ?? "";
    });
    const valoresP = { Baja: "1", Media: "2", Alta: "3" };
    const valoresS = { Leve: "1", Moderada: "2", Grave: "3" };
    $("#probabilidad").value = valoresP[registro.probabilidad] || "";
    $("#severidad").value = valoresS[registro.severidad] || "";
    $("#estado-formulario").textContent = `Editando ${registro.codigo}`;
    document.title = `Editar ${registro.codigo} | SafeTaller`;
    return true;
  }

  function iniciarFormularioInspeccion() {
    const formulario = $("#form-inspeccion");
    if (!formulario) return;
    const edicion = cargarRegistroParaEdicion(formulario);
    fijarValoresIniciales(formulario);

    [$("#probabilidad"), $("#severidad")].forEach((campo) => campo?.addEventListener("change", actualizarRiesgoFormulario));
    $$(`input:not([type="hidden"]), select, textarea`, formulario).forEach((campo) => {
      campo.addEventListener("blur", () => V.validarCampo(campo, formulario));
      campo.addEventListener("input", () => {
        if (campo.matches("textarea[maxlength]")) V.actualizarContador(campo);
        if (campo.getAttribute("aria-invalid") === "true") V.validarCampo(campo, formulario);
        $("#estado-formulario").textContent = "Cambios sin guardar";
      });
    });

    formulario.addEventListener("submit", (evento) => {
      evento.preventDefault();
      actualizarRiesgoFormulario();
      if (!V.validarFormulario(formulario)) return;
      try {
        const datos = V.obtenerDatosFormulario(formulario);
        const registro = datos.id
          ? D.actualizarRegistro(datos.id, datos)
          : D.crearRegistro(datos);
        mostrarMensaje($("#mensaje-exito"), `La inspección ${registro.codigo} se guardó correctamente en el almacenamiento local.`, "exito");
        $("#estado-formulario").textContent = "Guardado";
        if (!datos.id) {
          formulario.reset();
          V.limpiarErrores(formulario);
          fijarValoresIniciales(formulario);
        }
        $("#mensaje-exito")?.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (error) {
        mostrarMensaje($("#mensaje-exito"), error.message || "No fue posible guardar el registro.", "error");
      }
    });

    $("#btn-limpiar")?.addEventListener("click", () => {
      if (!global.confirm("¿Deseas limpiar el formulario? Los cambios no guardados se perderán.")) return;
      formulario.reset();
      $("#registro-id").value = edicion ? $("#registro-id").value : "";
      V.limpiarErrores(formulario);
      if (edicion) cargarRegistroParaEdicion(formulario);
      fijarValoresIniciales(formulario);
      $("#codigo")?.focus();
    });
  }

  function filtrosConsulta() {
    return {
      busqueda: $("#busqueda")?.value.trim().toLowerCase() || "",
      peligro: $("#filtro-peligro")?.value || "",
      nivel: $("#filtro-nivel")?.value || "",
      estado: $("#filtro-estado")?.value || "",
      orden: $("#orden-fecha")?.value || "desc"
    };
  }

  function registrosFiltradosConsulta() {
    const f = filtrosConsulta();
    const registros = D.obtenerRegistros().filter((r) => {
      const texto = [r.codigo, r.area, r.inspector, r.responsable, r.descripcion].join(" ").toLowerCase();
      return (!f.busqueda || texto.includes(f.busqueda)) &&
        (!f.peligro || r.tipoPeligro === f.peligro) &&
        (!f.nivel || r.nivelTexto === f.nivel) &&
        (!f.estado || r.estado === f.estado);
    });
    registros.sort((a, b) => f.orden === "asc"
      ? String(a.fechaInspeccion).localeCompare(String(b.fechaInspeccion))
      : String(b.fechaInspeccion).localeCompare(String(a.fechaInspeccion)));
    D.guardarFiltros(f);
    return registros;
  }

  function botonesAccion(registro) {
    return `<div class="acciones-tabla">
      <button class="boton boton-secundario" type="button" data-accion="ver" data-id="${escaparHTML(registro.id)}">Ver</button>
      <a class="boton boton-secundario" href="registro.html?editar=${encodeURIComponent(registro.id)}">Editar</a>
      <a class="boton boton-secundario" href="seguimiento.html?id=${encodeURIComponent(registro.id)}">Actualizar estado</a>
      <button class="boton boton-peligro" type="button" data-accion="eliminar" data-id="${escaparHTML(registro.id)}">Eliminar</button>
    </div>`;
  }

  function renderConsultas() {
    const cuerpo = $("#tabla-registros tbody");
    const tarjetas = $("#tarjetas-registros");
    if (!cuerpo || !tarjetas) return;
    const registros = registrosFiltradosConsulta();
    cuerpo.innerHTML = registros.map((r) => `<tr>
      <th scope="row">${escaparHTML(r.codigo)}</th><td>${formatearFecha(r.fechaInspeccion)}</td>
      <td>${escaparHTML(r.area)}</td><td>${escaparHTML(r.tipoPeligro)}</td>
      <td>${insignia(r.nivelTexto, "nivel")}</td><td>${escaparHTML(r.responsable)}</td>
      <td>${formatearFecha(r.fechaLimite)}${estaVencida(r) ? '<br><span class="insignia estado-vencido">Medida vencida</span>' : ""}</td>
      <td>${insignia(r.estado)}</td><td>${botonesAccion(r)}</td></tr>`).join("");
    tarjetas.innerHTML = registros.map((r) => `<article class="tarjeta-registro">
      <h3>${escaparHTML(r.codigo)}</h3><dl>
      <div><dt>Fecha</dt><dd>${formatearFecha(r.fechaInspeccion)}</dd></div>
      <div><dt>Área</dt><dd>${escaparHTML(r.area)}</dd></div>
      <div><dt>Peligro</dt><dd>${escaparHTML(r.tipoPeligro)}</dd></div>
      <div><dt>Nivel</dt><dd>${insignia(r.nivelTexto, "nivel")}</dd></div>
      <div><dt>Responsable</dt><dd>${escaparHTML(r.responsable)}</dd></div>
      <div><dt>Fecha límite</dt><dd>${formatearFecha(r.fechaLimite)}<br>${escaparHTML(textoDias(r))}</dd></div>
      <div><dt>Estado</dt><dd>${insignia(r.estado)}</dd></div></dl>${botonesAccion(r)}</article>`).join("");
    $("#contador-resultados").textContent = `${registros.length} registro${registros.length === 1 ? "" : "s"} encontrado${registros.length === 1 ? "" : "s"}`;
    $("#sin-resultados").hidden = registros.length !== 0;
    $(".tabla-responsive")?.toggleAttribute("hidden", registros.length === 0);
    tarjetas.hidden = registros.length === 0;
  }

  function detalleHTML(registro) {
    return `<h2 id="titulo-dialogo-detalle">Detalle ${escaparHTML(registro.codigo)}</h2>
      <p>${registro.esSimulado ? '<span class="insignia estado-pendiente">Dato simulado</span>' : ""}</p><dl>
      <div><dt>Fecha</dt><dd>${formatearFecha(registro.fechaInspeccion)}</dd></div>
      <div><dt>Área</dt><dd>${escaparHTML(registro.area)}</dd></div>
      <div><dt>Inspector</dt><dd>${escaparHTML(registro.inspector)}</dd></div>
      <div><dt>Peligro</dt><dd>${escaparHTML(registro.tipoPeligro)}</dd></div>
      <div><dt>Descripción</dt><dd>${escaparHTML(registro.descripcion)}</dd></div>
      <div><dt>Consecuencia</dt><dd>${escaparHTML(registro.consecuencia)}</dd></div>
      <div><dt>Riesgo</dt><dd>${registro.nivelNumero} - ${insignia(registro.nivelTexto, "nivel")}</dd></div>
      <div><dt>Medida</dt><dd>${escaparHTML(registro.medida)}</dd></div>
      <div><dt>Responsable</dt><dd>${escaparHTML(registro.responsable)}</dd></div>
      <div><dt>Fecha límite</dt><dd>${formatearFecha(registro.fechaLimite)}. ${escaparHTML(textoDias(registro))}</dd></div>
      <div><dt>Estado</dt><dd>${insignia(registro.estado)}</dd></div>
      <div><dt>Observaciones</dt><dd>${escaparHTML(registro.observaciones || "Sin observaciones adicionales")}</dd></div></dl>`;
  }

  function iniciarConsultas() {
    if (document.body.dataset.pagina !== "consultas") return;
    const guardados = D.obtenerFiltros();
    const asignaciones = { busqueda: "#busqueda", peligro: "#filtro-peligro", nivel: "#filtro-nivel", estado: "#filtro-estado", orden: "#orden-fecha" };
    Object.entries(asignaciones).forEach(([clave, selector]) => { if ($(selector) && guardados[clave] !== undefined) $(selector).value = guardados[clave]; });
    renderConsultas();
    ["#busqueda", "#filtro-peligro", "#filtro-nivel", "#filtro-estado", "#orden-fecha"].forEach((selector) => {
      $(selector)?.addEventListener(selector === "#busqueda" ? "input" : "change", renderConsultas);
    });
    $("#btn-limpiar-filtros")?.addEventListener("click", () => {
      ["#busqueda", "#filtro-peligro", "#filtro-nivel", "#filtro-estado"].forEach((s) => { if ($(s)) $(s).value = ""; });
      $("#orden-fecha").value = "desc";
      renderConsultas();
    });
    $("[data-accion='limpiar-filtros']")?.addEventListener("click", () => $("#btn-limpiar-filtros").click());
    $("#btn-exportar")?.addEventListener("click", () => {
      D.exportarJSON();
      mostrarMensaje($("#mensajes-consulta"), "El archivo JSON fue preparado para su descarga.", "exito");
    });
    $("#archivo-importar")?.addEventListener("change", async (evento) => {
      try {
        const resultado = await D.importarJSON(evento.target.files[0]);
        renderConsultas();
        mostrarMensaje($("#mensajes-consulta"), `Se importaron ${resultado.importados} registros. Se omitieron ${resultado.omitidos.length} códigos duplicados.`, "exito");
      } catch (error) {
        mostrarMensaje($("#mensajes-consulta"), error.message, "error");
      } finally {
        evento.target.value = "";
      }
    });
    $("#btn-datos-simulados")?.addEventListener("click", () => {
      const cantidad = D.cargarDatosSimulados();
      renderConsultas();
      mostrarMensaje($("#mensajes-consulta"), cantidad ? `Se cargaron ${cantidad} registros simulados.` : "Los datos simulados ya estaban cargados.", "exito");
    });
    $("#btn-limpiar-simulados")?.addEventListener("click", () => {
      if (!global.confirm("¿Deseas eliminar únicamente los datos simulados? Los registros creados por el usuario se conservarán.")) return;
      const eliminados = D.limpiarDatosSimulados();
      renderConsultas();
      mostrarMensaje($("#mensajes-consulta"), `Se eliminaron ${eliminados} registros simulados.`, "exito");
    });

    let idEliminar = "";
    let focoOrigen = null;
    document.addEventListener("click", (evento) => {
      const boton = evento.target.closest("[data-accion]");
      if (!boton) return;
      if (boton.dataset.accion === "ver") {
        const registro = D.obtenerRegistroPorId(boton.dataset.id);
        if (!registro) return;
        focoOrigen = boton;
        $("#contenido-detalle").innerHTML = detalleHTML(registro);
        $("#dialogo-detalle").setAttribute("aria-labelledby", "titulo-dialogo-detalle");
        $("#dialogo-detalle").showModal();
      }
      if (boton.dataset.accion === "eliminar") {
        idEliminar = boton.dataset.id;
        focoOrigen = boton;
        $("#dialogo-eliminar").showModal();
        $("[data-cancelar-eliminacion]")?.focus();
      }
    });
    $("[data-cerrar-dialogo]")?.addEventListener("click", () => { $("#dialogo-detalle").close(); focoOrigen?.focus(); });
    $("[data-cancelar-eliminacion]")?.addEventListener("click", () => { $("#dialogo-eliminar").close(); focoOrigen?.focus(); });
    $("[data-confirmar-eliminacion]")?.addEventListener("click", () => {
      if (idEliminar && D.eliminarRegistro(idEliminar)) {
        $("#dialogo-eliminar").close();
        renderConsultas();
        mostrarMensaje($("#mensajes-consulta"), "El registro fue eliminado.", "exito");
      }
    });
  }

  function filtrosSeguimiento() {
    return {
      area: $("#seg-area")?.value.toLowerCase().trim() || "",
      responsable: $("#seg-responsable")?.value.toLowerCase().trim() || "",
      estado: $("#seg-estado")?.value || "",
      fecha: $("#seg-fecha")?.value || "",
      vencidas: Boolean($("#seg-vencidas")?.checked)
    };
  }

  function renderSeguimiento() {
    const lista = $("#lista-seguimiento");
    if (!lista) return;
    const todos = D.obtenerRegistros();
    const r = resumen(todos);
    const mapa = { pendientes: r.pendientes, proceso: r.proceso, cerradas: r.cerrados, vencidas: r.vencidas };
    Object.entries(mapa).forEach(([k, v]) => $$(`[data-seguimiento="${k}"]`).forEach((e) => { e.textContent = v; }));
    const f = filtrosSeguimiento();
    const registros = todos.filter((x) =>
      (!f.area || x.area.toLowerCase().includes(f.area)) &&
      (!f.responsable || x.responsable.toLowerCase().includes(f.responsable)) &&
      (!f.estado || x.estado === f.estado) &&
      (!f.fecha || x.fechaLimite <= f.fecha) &&
      (!f.vencidas || estaVencida(x))
    ).sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite));
    lista.innerHTML = registros.map((x) => `<article class="tarjeta-seguimiento ${estaVencida(x) ? "vencida" : ""} ${x.estado === "Cerrado" ? "cerrada" : ""}">
      <div class="cabecera-medida"><div><h3>${escaparHTML(x.codigo)}</h3><p>${insignia(x.nivelTexto, "nivel")} ${insignia(x.estado)}</p></div><strong>${escaparHTML(textoDias(x))}</strong></div>
      <p><strong>Observación:</strong> ${escaparHTML(x.descripcion)}</p><p><strong>Medida:</strong> ${escaparHTML(x.medida)}</p>
      <div class="detalle-medida"><p><strong>Área:</strong><br>${escaparHTML(x.area)}</p><p><strong>Responsable:</strong><br>${escaparHTML(x.responsable)}</p><p><strong>Fecha límite:</strong><br>${formatearFecha(x.fechaLimite)}</p></div>
      <div class="linea-estados" aria-label="Progreso: ${escaparHTML(x.estado)}"><span class="${x.estado === "Pendiente" ? "actual" : ""}">Pendiente</span><span aria-hidden="true">→</span><span class="${x.estado === "En proceso" ? "actual" : ""}">En proceso</span><span aria-hidden="true">→</span><span class="${x.estado === "Cerrado" ? "actual" : ""}">Cerrado</span></div>
      <button class="boton boton-primario" type="button" data-actualizar-seguimiento="${escaparHTML(x.id)}">Actualizar estado</button></article>`).join("");
    $("#contador-seguimiento").textContent = `${registros.length} medida${registros.length === 1 ? "" : "s"}`;
    $("#sin-seguimiento").hidden = registros.length !== 0;
  }

  function iniciarSeguimiento() {
    if (document.body.dataset.pagina !== "seguimiento") return;
    renderSeguimiento();
    ["#seg-area", "#seg-responsable", "#seg-estado", "#seg-fecha", "#seg-vencidas"].forEach((selector) => {
      $(selector)?.addEventListener(selector === "#seg-area" || selector === "#seg-responsable" ? "input" : "change", renderSeguimiento);
    });
    $("#btn-limpiar-seguimiento")?.addEventListener("click", () => {
      ["#seg-area", "#seg-responsable", "#seg-estado", "#seg-fecha"].forEach((s) => { if ($(s)) $(s).value = ""; });
      $("#seg-vencidas").checked = false;
      renderSeguimiento();
    });
    document.addEventListener("click", (evento) => {
      const boton = evento.target.closest("[data-actualizar-seguimiento]");
      if (!boton) return;
      const registro = D.obtenerRegistroPorId(boton.dataset.actualizarSeguimiento);
      if (!registro) return;
      $("#seguimiento-id").value = registro.id;
      $("#seguimiento-codigo").textContent = `${registro.codigo}: ${registro.medida}`;
      $("#nuevo-estado").value = registro.estado;
      $("#fecha-revision").value = hoyLocal();
      $("#comentario-seguimiento").value = registro.comentarioSeguimiento || "";
      $("#medida-verificada").checked = Boolean(registro.medidaVerificada);
      $("#dialogo-seguimiento").showModal();
    });
    $("[data-cerrar-seguimiento]")?.addEventListener("click", () => $("#dialogo-seguimiento").close());
    $("#form-seguimiento")?.addEventListener("submit", (evento) => {
      evento.preventDefault();
      const id = $("#seguimiento-id").value;
      const estado = $("#nuevo-estado").value;
      const verificada = $("#medida-verificada").checked;
      if (estado === "Cerrado" && !verificada) {
        mostrarMensaje($("#mensajes-seguimiento"), "Confirma que la medida fue verificada antes de cerrar la observación.", "error");
        $("#medida-verificada").focus();
        return;
      }
      D.actualizarRegistro(id, {
        estado,
        fechaRevision: $("#fecha-revision").value,
        comentarioSeguimiento: $("#comentario-seguimiento").value.trim(),
        medidaVerificada: verificada
      });
      $("#dialogo-seguimiento").close();
      renderSeguimiento();
      mostrarMensaje($("#mensajes-seguimiento"), "El estado fue actualizado correctamente.", "exito");
    });
    const idInicial = new URLSearchParams(location.search).get("id");
    if (idInicial) setTimeout(() => $(`[data-actualizar-seguimiento="${CSS.escape(idInicial)}"]`)?.click(), 0);
  }

  function filtrosReporte() {
    return {
      desde: $("#rep-desde")?.value || "", hasta: $("#rep-hasta")?.value || "",
      area: $("#rep-area")?.value.trim().toLowerCase() || "", peligro: $("#rep-peligro")?.value || "",
      nivel: $("#rep-nivel")?.value || "", estado: $("#rep-estado")?.value || ""
    };
  }

  function registrosReporte() {
    const f = filtrosReporte();
    return D.obtenerRegistros().filter((r) =>
      (!f.desde || r.fechaInspeccion >= f.desde) && (!f.hasta || r.fechaInspeccion <= f.hasta) &&
      (!f.area || r.area.toLowerCase().includes(f.area)) && (!f.peligro || r.tipoPeligro === f.peligro) &&
      (!f.nivel || r.nivelTexto === f.nivel) && (!f.estado || r.estado === f.estado)
    );
  }

  function renderBarras(contenedor, registros, propiedad, categorias) {
    if (!contenedor) return;
    const total = registros.length;
    contenedor.innerHTML = categorias.map((categoria) => {
      const cantidad = registros.filter((r) => r[propiedad] === categoria).length;
      const porcentaje = total ? Math.round(cantidad * 100 / total) : 0;
      return `<div class="fila-barra"><div class="rotulo-barra"><span>${escaparHTML(categoria)}</span><span>${cantidad} (${porcentaje} %)</span></div><div class="pista-barra" role="img" aria-label="${escaparHTML(categoria)}: ${cantidad} registros, ${porcentaje} por ciento"><div class="valor-barra ${claseTexto(categoria)}" style="width:${porcentaje}%"></div></div></div>`;
    }).join("");
  }

  function renderReportes() {
    if (document.body.dataset.pagina !== "reportes") return;
    const registros = registrosReporte();
    const r = resumen(registros);
    Object.entries(r).forEach(([clave, valor]) => $$(`[data-reporte="${clave}"]`).forEach((e) => { e.textContent = valor; }));
    renderBarras($("#barras-peligro"), registros, "tipoPeligro", ["Mecánico", "Eléctrico", "Locativo", "Ergonómico", "Químico", "Incendio", "Otro"]);
    renderBarras($("#barras-nivel"), registros, "nivelTexto", ["Bajo", "Medio", "Alto", "Crítico"]);
    renderBarras($("#barras-estado"), registros, "estado", ["Pendiente", "En proceso", "Cerrado"]);
    const proximas = registros.filter((x) => x.estado !== "Cerrado").sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite));
    $("#tabla-proximas tbody").innerHTML = proximas.map((x) => `<tr><th scope="row">${escaparHTML(x.codigo)}</th><td>${escaparHTML(x.area)}</td><td>${escaparHTML(x.medida)}</td><td>${escaparHTML(x.responsable)}</td><td>${formatearFecha(x.fechaLimite)}</td><td>${escaparHTML(textoDias(x))}</td><td>${insignia(x.estado)}</td></tr>`).join("");
  }

  function iniciarReportes() {
    if (document.body.dataset.pagina !== "reportes") return;
    renderReportes();
    ["#rep-desde", "#rep-hasta", "#rep-area", "#rep-peligro", "#rep-nivel", "#rep-estado"].forEach((selector) => {
      $(selector)?.addEventListener(selector === "#rep-area" ? "input" : "change", renderReportes);
    });
    $("#btn-limpiar-reporte")?.addEventListener("click", () => {
      ["#rep-desde", "#rep-hasta", "#rep-area", "#rep-peligro", "#rep-nivel", "#rep-estado"].forEach((s) => { if ($(s)) $(s).value = ""; });
      renderReportes();
    });
    $("#btn-imprimir")?.addEventListener("click", () => global.print());
  }

  function iniciarContacto() {
    const formulario = $("#form-contacto");
    if (!formulario) return;
    formulario.addEventListener("submit", (evento) => {
      evento.preventDefault();
      if (!formulario.checkValidity()) {
        formulario.reportValidity();
        mostrarMensaje($("#mensaje-contacto"), "Revisa los campos del formulario antes de continuar.", "error");
        return;
      }
      mostrarMensaje($("#mensaje-contacto"), "Tu mensaje de demostración fue validado localmente. No se envió información a un servidor.", "exito");
      formulario.reset();
    });
  }

  function iniciar() {
    if (!D || !V) {
      console.error("SafeTaller: no se cargaron los módulos datos.js y validaciones.js.");
      return;
    }
    marcarPaginaActiva();
    iniciarMenu();
    iniciarPaginaInicio();
    iniciarFormularioInspeccion();
    iniciarConsultas();
    iniciarSeguimiento();
    iniciarReportes();
    iniciarContacto();
    global.addEventListener("safetaller:datos-actualizados", () => {
      actualizarIndicadoresInicio();
      if (document.body.dataset.pagina === "consultas") renderConsultas();
      if (document.body.dataset.pagina === "seguimiento") renderSeguimiento();
      if (document.body.dataset.pagina === "reportes") renderReportes();
    });
  }

  document.addEventListener("DOMContentLoaded", iniciar);
  global.SafeTallerApp = { hoyLocal, formatearFecha, diasRestantes, estaVencida, resumen, renderConsultas, renderSeguimiento, renderReportes };
})(window);
