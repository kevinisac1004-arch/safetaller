"use strict";

/* SafeTaller - Validaciones del formulario y calculo educativo del riesgo. */
(function (global) {
  const mensajes = {
    codigo: "Utiliza el formato INS-0001.",
    fechaInspeccion: "Selecciona una fecha de inspección válida.",
    area: "Ingresa el área inspeccionada.",
    inspector: "Ingresa un nombre de inspector de al menos tres caracteres.",
    tipoPeligro: "Selecciona un tipo de peligro.",
    descripcion: "La descripción debe tener entre 15 y 500 caracteres.",
    consecuencia: "Describe una consecuencia posible.",
    probabilidad: "Selecciona la probabilidad preliminar.",
    severidad: "Selecciona la severidad preliminar.",
    medida: "La medida correctiva debe tener entre 10 y 500 caracteres.",
    responsable: "Ingresa un responsable de al menos tres caracteres.",
    fechaLimite: "La fecha límite debe ser igual o posterior a la fecha de inspección.",
    estado: "Selecciona un estado válido.",
    observaciones: "Las observaciones no deben superar 500 caracteres."
  };

  const nombresProbabilidad = { "1": "Baja", "2": "Media", "3": "Alta" };
  const nombresSeveridad = { "1": "Leve", "2": "Moderada", "3": "Grave" };

  function normalizarTexto(valor) {
    return String(valor || "").trim().replace(/\s+/g, " ");
  }

  function fechaValida(valor) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor || "")) return false;
    const fecha = new Date(`${valor}T00:00:00`);
    return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
  }

  function calcularRiesgo(probabilidad, severidad) {
    const p = Number(probabilidad);
    const s = Number(severidad);
    if (![1, 2, 3].includes(p) || ![1, 2, 3].includes(s)) {
      return { numero: 0, texto: "Sin calcular", clase: "", probabilidad: "", severidad: "" };
    }
    const numero = p * s;
    let texto = "Bajo";
    if ([3, 4].includes(numero)) texto = "Medio";
    if (numero === 6) texto = "Alto";
    if (numero === 9) texto = "Crítico";
    return {
      numero,
      texto,
      clase: `riesgo-${texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`,
      probabilidad: nombresProbabilidad[String(p)],
      severidad: nombresSeveridad[String(s)]
    };
  }

  function errorDeCampo(campo, formulario) {
    const valor = normalizarTexto(campo.value);
    const id = campo.id;
    const idEditar = formulario?.querySelector("#registro-id")?.value || "";

    switch (id) {
      case "codigo":
        if (!/^INS-\d{4}$/.test(valor.toUpperCase())) return mensajes.codigo;
        if (global.SafeTallerDatos?.existeCodigo(valor, idEditar)) return `El código ${valor.toUpperCase()} ya existe.`;
        break;
      case "fechaInspeccion":
        if (!fechaValida(valor)) return mensajes.fechaInspeccion;
        break;
      case "area":
        if (valor.length < 2) return mensajes.area;
        break;
      case "inspector":
        if (valor.length < 3) return mensajes.inspector;
        break;
      case "tipoPeligro":
        if (!valor) return mensajes.tipoPeligro;
        break;
      case "descripcion":
        if (valor.length < 15 || valor.length > 500) return mensajes.descripcion;
        break;
      case "consecuencia":
        if (valor.length < 5) return mensajes.consecuencia;
        break;
      case "probabilidad":
        if (!["1", "2", "3"].includes(valor)) return mensajes.probabilidad;
        break;
      case "severidad":
        if (!["1", "2", "3"].includes(valor)) return mensajes.severidad;
        break;
      case "medida":
        if (valor.length < 10 || valor.length > 500) return mensajes.medida;
        break;
      case "responsable":
        if (valor.length < 3) return mensajes.responsable;
        break;
      case "fechaLimite": {
        const fechaInspeccion = formulario?.querySelector("#fechaInspeccion")?.value || "";
        if (!fechaValida(valor) || !fechaValida(fechaInspeccion) || valor < fechaInspeccion) return mensajes.fechaLimite;
        break;
      }
      case "estado":
        if (!["Pendiente", "En proceso", "Cerrado"].includes(valor)) return mensajes.estado;
        break;
      case "observaciones":
        if (campo.value.length > 500) return mensajes.observaciones;
        break;
      default:
        if (campo.required && !valor) return "Este campo es obligatorio.";
    }
    return "";
  }

  function mostrarError(campo, mensaje) {
    if (!campo.id) return;
    const contenedor = campo.closest(".campo");
    const salida = document.getElementById(`error-${campo.id}`);
    campo.setAttribute("aria-invalid", mensaje ? "true" : "false");
    contenedor?.classList.toggle("campo-error", Boolean(mensaje));
    if (salida) salida.textContent = mensaje;
  }

  function validarCampo(campo, formulario = campo.form) {
    if (!campo || !campo.matches("input, select, textarea")) return true;
    if (["registro-id", "nivelNumero", "nivelTexto"].includes(campo.id)) return true;
    const mensaje = errorDeCampo(campo, formulario);
    mostrarError(campo, mensaje);
    return !mensaje;
  }

  function limpiarErrores(formulario) {
    formulario.querySelectorAll("[aria-invalid]").forEach((campo) => campo.setAttribute("aria-invalid", "false"));
    formulario.querySelectorAll(".campo-error").forEach((campo) => campo.classList.remove("campo-error"));
    formulario.querySelectorAll(".error-campo").forEach((salida) => { salida.textContent = ""; });
    const resumen = document.getElementById("resumen-errores");
    if (resumen) {
      resumen.hidden = true;
      const lista = resumen.querySelector("ul");
      if (lista) lista.innerHTML = "";
    }
  }

  function validarFormulario(formulario) {
    const campos = [...formulario.querySelectorAll("input, select, textarea")]
      .filter((campo) => !["hidden", "submit", "button", "reset"].includes(campo.type));
    const errores = [];
    for (const campo of campos) {
      if (!validarCampo(campo, formulario)) {
        const etiqueta = formulario.querySelector(`label[for="${campo.id}"]`)?.textContent.replace("*", "").trim() || campo.name || campo.id;
        errores.push({ campo, etiqueta, mensaje: errorDeCampo(campo, formulario) });
      }
    }
    const resumen = document.getElementById("resumen-errores");
    if (resumen) {
      const lista = resumen.querySelector("ul");
      resumen.hidden = errores.length === 0;
      if (lista) {
        lista.innerHTML = "";
        errores.forEach(({ campo, etiqueta, mensaje }) => {
          const item = document.createElement("li");
          const enlace = document.createElement("a");
          enlace.href = `#${campo.id}`;
          enlace.textContent = `${etiqueta}: ${mensaje}`;
          enlace.addEventListener("click", () => setTimeout(() => campo.focus(), 0));
          item.appendChild(enlace);
          lista.appendChild(item);
        });
      }
    }
    if (errores.length) {
      resumen?.focus();
      setTimeout(() => errores[0].campo.focus(), 80);
      return false;
    }
    return true;
  }

  function actualizarContador(campo) {
    const salida = document.getElementById(`contador-${campo.id}`);
    if (!salida) return;
    const maximo = Number(campo.maxLength) > 0 ? campo.maxLength : 500;
    salida.textContent = `${campo.value.length} de ${maximo} caracteres`;
  }

  function obtenerDatosFormulario(formulario) {
    const datos = Object.fromEntries(new FormData(formulario).entries());
    const riesgo = calcularRiesgo(datos.probabilidad, datos.severidad);
    return {
      id: datos.id || "",
      codigo: normalizarTexto(datos.codigo).toUpperCase(),
      fechaInspeccion: datos.fechaInspeccion,
      area: normalizarTexto(datos.area),
      inspector: normalizarTexto(datos.inspector),
      tipoPeligro: datos.tipoPeligro,
      descripcion: normalizarTexto(datos.descripcion),
      consecuencia: normalizarTexto(datos.consecuencia),
      probabilidad: riesgo.probabilidad,
      severidad: riesgo.severidad,
      nivelNumero: riesgo.numero,
      nivelTexto: riesgo.texto,
      medida: normalizarTexto(datos.medida),
      responsable: normalizarTexto(datos.responsable),
      fechaLimite: datos.fechaLimite,
      estado: datos.estado,
      observaciones: normalizarTexto(datos.observaciones),
      esSimulado: false
    };
  }

  global.SafeTallerValidaciones = {
    normalizarTexto, fechaValida, calcularRiesgo, validarCampo,
    validarFormulario, limpiarErrores, actualizarContador, obtenerDatosFormulario
  };
})(window);
