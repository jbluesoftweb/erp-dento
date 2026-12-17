// Odontograma según la Norma Técnica del Odontograma (Perú).
// Demo: todo vive en memoria (arreglos JS); nada se guarda ni se envía.
// Usa $, $$, avisar(), pacientes(), buscarPaciente() y opcionPaciente() definidos en script.js.

(() => {
  // En el dibujo solo se usan negro (base), rojo (mal estado) y azul (buen estado)
  const ROJO = "#e00000";
  const AZUL = "#2a5bff";
  const NEGRO = "#000";
  const USUARIO = "Dra. Ejemplo"; // usuario ficticio de la sesión

  const HALLAZGOS = {
    caries: { nombre: "Caries", nivel: "cara", muestra: "rojo" },
    restauracion: { nombre: "Restauración", nivel: "cara", siglas: ["AM", "R", "IV", "IM", "IE"], muestra: "azul" },
    corona: { nombre: "Corona definitiva", nivel: "diente", siglas: ["CC", "CF", "CMC", "CV", "CJ"], muestra: "azul" },
    coronaTemporal: { nombre: "Corona temporal", nivel: "diente", muestra: "rojo" },
    endodoncia: { nombre: "Endodoncia", nivel: "diente", siglas: ["TC", "PC", "PP"], conEstado: true, muestra: "mixto" },
    implante: { nombre: "Implante", nivel: "diente", sigla: "IMP", conEstado: true, muestra: "mixto" },
    fractura: { nombre: "Fractura", nivel: "diente", muestra: "rojo" },
    remanente: { nombre: "Remanente radicular", nivel: "diente", sigla: "RR", muestra: "rojo" },
    ausente: { nombre: "Ausente", nivel: "diente", muestra: "azul" },
    extraer: { nombre: "Por extraer", nivel: "diente", muestra: "rojo" },
  };

  const SIGLAS = {
    AM: "Amalgama", R: "Resina", IV: "Ionómero de vidrio", IM: "Incrustación metálica", IE: "Incrustación estética",
    CC: "Corona completa", CF: "Corona fenestrada", CMC: "Corona metal cerámica", CV: "Corona veneer", CJ: "Corona jacket",
    TC: "Tratamiento de conductos", PC: "Pulpectomía", PP: "Pulpotomía",
  };

  const CARAS = { V: "vestibular", L: "lingual", M: "mesial", D: "distal", O: "oclusal" };

  // Geometría del dibujo (unidades del viewBox)
  const PASO = 44, ANCHO = 40, MEDIO = 16, MARGEN = 12, RAIZ = 26, CAJA = 18;
  const FILAS = [
    { dientes: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], arriba: true, lado: 34, y: 10, desde: 0 },
    { dientes: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65], arriba: true, lado: 30, y: 116, desde: 3 },
    { dientes: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75], arriba: false, lado: 30, y: 226, desde: 3 },
    { dientes: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38], arriba: false, lado: 34, y: 326, desde: 0 },
  ];
  const LIENZO_ANCHO = MARGEN * 2 + 15 * PASO + ANCHO + MEDIO;
  const LIENZO_ALTO = 434;

  // ---------- Datos en memoria ----------
  // Un solo odontograma por paciente. Estructura pensada para migrar a una base de datos:
  //   registros[paciente] = [registro, registro, ...]   (lista plana, del más antiguo al más nuevo)
  //   registro = { fecha, usuario, hallazgos, especificaciones, observaciones }
  // Cada registro equivale a una fila de la tabla odontograma_registros
  // (paciente, fecha, usuario, hallazgos, especificaciones, observaciones).
  // Cada «Guardar» agrega una fila nueva al final: solo INSERT, nunca UPDATE ni DELETE;
  // los registros guardados se congelan. El primer registro de cada paciente es, de hecho, el de partida.
  // Lo que se edita en pantalla es «trabajo», una copia del último registro; solo pasa a la lista al guardar.
  const registros = {};
  const actual = { paciente: null, herramienta: "caries" }; // sin paciente hasta que se elija uno
  let trabajo = null; // copia de trabajo de actual.paciente
  let base = ""; // huella del último guardado (o del punto de partida) para detectar cambios
  let pendiente = null; // diente/cara que espera el modal de sigla o estado

  const clave = (h) => (h.cara ? `${h.diente}-${h.cara}` : `${h.diente}-${h.tipo}`);
  const copiar = (lista) => lista.map((h) => ({ ...h }));
  const lista = () => (registros[actual.paciente] ??= []);

  function congelar(registro) {
    registro.hallazgos.forEach(Object.freeze);
    Object.freeze(registro.hallazgos);
    return Object.freeze(registro);
  }

  // Texto comparable de hallazgos y textos (sin importar el orden de los hallazgos)
  function huella(datos) {
    const hallazgos = datos.hallazgos.map((h) => [h.diente, h.cara || "", h.tipo, h.sigla || "", h.estado || ""].join("|")).sort();
    return JSON.stringify([hallazgos, datos.especificaciones, datos.observaciones]);
  }
  const hayCambios = () => trabajo !== null && huella(trabajo) !== base;

  // Prepara la copia de trabajo de actual.paciente: parte del último registro (o vacía si no tiene)
  function abrir() {
    const ultimo = lista().at(-1);
    trabajo = {
      hallazgos: ultimo ? copiar(ultimo.hallazgos) : [],
      especificaciones: ultimo ? ultimo.especificaciones : "",
      observaciones: ultimo ? ultimo.observaciones : "",
    };
    base = huella(trabajo);
  }

  function descripcion(h) {
    const tipo = HALLAZGOS[h.tipo];
    let texto = `Pieza ${h.diente} · ${tipo.nombre}`;
    if (h.sigla && h.sigla !== tipo.sigla) texto += ` ${h.sigla}`;
    if (h.cara) texto += ` (${CARAS[h.cara]})`;
    if (h.estado) texto += h.estado === "bueno" ? " · buen estado" : " · mal estado";
    return texto;
  }

  // Datos de muestra: Paciente Uno ya tiene su primer registro guardado
  registros[1] = [
    congelar({
      fecha: new Date(2026, 11, 2, 9, 15),
      usuario: "Dra. Muestra",
      hallazgos: [
        { diente: 18, cara: null, tipo: "extraer" },
        { diente: 16, cara: "O", tipo: "caries" },
        { diente: 26, cara: "M", tipo: "caries" },
        { diente: 12, cara: null, tipo: "fractura" },
        { diente: 21, cara: null, tipo: "endodoncia", sigla: "TC", estado: "bueno" },
        { diente: 21, cara: null, tipo: "corona", sigla: "CMC" },
        { diente: 36, cara: "O", tipo: "restauracion", sigla: "AM" },
        { diente: 37, cara: null, tipo: "ausente" },
        { diente: 46, cara: null, tipo: "implante", sigla: "IMP", estado: "bueno" },
        { diente: 48, cara: null, tipo: "remanente", sigla: "RR" },
      ],
      especificaciones: "Dentición permanente.",
      observaciones: "Control en 6 meses.",
    }),
  ];

  // ---------- Dibujo SVG ----------
  function color(h) {
    if (h.estado) return h.estado === "bueno" ? AZUL : ROJO;
    return HALLAZGOS[h.tipo].muestra === "azul" ? AZUL : ROJO;
  }

  function raices(num) {
    const cuadrante = Math.floor(num / 10);
    const pieza = num % 10;
    const superior = [1, 2, 5, 6].includes(cuadrante);
    if (cuadrante >= 5) return pieza >= 4 ? (superior ? 3 : 2) : 1;
    if (pieza >= 6) return superior ? 3 : 2;
    if (pieza === 4 && superior) return 2;
    return 1;
  }

  const linea = (x1, y1, x2, y2, c, w) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

  function dibujarDiente(num, x, fila, hallazgos) {
    const S = fila.lado;
    const cx = x + ANCHO / 2;
    const xs = cx - S / 2;
    let cajaY, raizBase, raizPunta, coronaY, numY;
    if (fila.arriba) {
      cajaY = fila.y;
      raizPunta = cajaY + CAJA + 4;
      raizBase = raizPunta + RAIZ;
      coronaY = raizBase;
      numY = coronaY + S + 13;
    } else {
      numY = fila.y + 11;
      coronaY = fila.y + 16;
      raizBase = coronaY + S;
      raizPunta = raizBase + RAIZ;
      cajaY = raizPunta + 4;
    }
    const arriba = fila.y;
    const abajo = fila.arriba ? numY + 4 : cajaY + CAJA;
    const propios = hallazgos.filter((h) => h.diente === num);
    const deDiente = (tipo) => propios.find((h) => !h.cara && h.tipo === tipo);

    let svg = `<g data-diente="${num}"><title>Pieza ${num}</title>`;
    svg += `<rect x="${x}" y="${arriba}" width="${ANCHO}" height="${abajo - arriba}" fill="none" pointer-events="all"/>`;

    // Recuadro de siglas
    svg += `<rect x="${x}" y="${cajaY}" width="${ANCHO}" height="${CAJA}" fill="#fff" stroke="${NEGRO}" stroke-width="1"/>`;
    const siglas = [];
    propios.forEach((h) => {
      if (h.sigla && !siglas.some((s) => s.texto === h.sigla)) siglas.push({ texto: h.sigla, color: color(h) });
    });
    if (siglas.length) {
      const letras = siglas.reduce((n, s) => n + s.texto.length, 0) + siglas.length - 1;
      const tam = Math.min(10, 36 / (0.62 * letras)).toFixed(1);
      const tspans = siglas.map((s) => `<tspan fill="${s.color}">${s.texto}</tspan>`).join(" ");
      svg += `<text x="${cx}" y="${cajaY + CAJA / 2}" font-size="${tam}" font-weight="700" text-anchor="middle" dominant-baseline="central" pointer-events="none">${tspans}</text>`;
    }

    // Raíces
    const n = raices(num);
    const anchoRaiz = S * 0.8;
    const posiciones = [];
    for (let i = 0; i < n; i++) {
      const rx = xs + S * 0.1 + (anchoRaiz * (i + 0.5)) / n;
      const medio = (anchoRaiz / (2 * n)) * 0.8;
      posiciones.push(rx);
      svg += `<polyline points="${rx - medio},${raizBase} ${rx},${raizPunta} ${rx + medio},${raizBase}" fill="none" stroke="${NEGRO}" stroke-width="1.2"/>`;
    }

    // Cinco caras: cuadrado exterior + cuadrado interior (oclusal)
    const k = S * 0.3;
    const o = [[xs, coronaY], [xs + S, coronaY], [xs + S, coronaY + S], [xs, coronaY + S]];
    const i = [[xs + k, coronaY + k], [xs + S - k, coronaY + k], [xs + S - k, coronaY + S - k], [xs + k, coronaY + S - k]];
    const mesialDerecha = [1, 4, 5, 8].includes(Math.floor(num / 10));
    const caras = [
      [fila.arriba ? "V" : "L", [o[0], o[1], i[1], i[0]]],
      [mesialDerecha ? "M" : "D", [o[1], o[2], i[2], i[1]]],
      [fila.arriba ? "L" : "V", [o[2], o[3], i[3], i[2]]],
      [mesialDerecha ? "D" : "M", [o[3], o[0], i[0], i[3]]],
      ["O", i],
    ];
    caras.forEach(([cara, puntos]) => {
      const h = propios.find((x) => x.cara === cara);
      const relleno = h ? color(h) : "#fff";
      svg += `<polygon class="cara${h ? "" : " vacia"}" data-cara="${cara}" points="${puntos.map((p) => p.join(",")).join(" ")}" fill="${relleno}" stroke="${NEGRO}" stroke-width="1"><title>Pieza ${num} · ${CARAS[cara]}</title></polygon>`;
    });

    svg += `<text x="${cx}" y="${numY}" font-size="11" text-anchor="middle" fill="${NEGRO}" pointer-events="none">${num}</text>`;

    // Hallazgos que se dibujan sobre el diente (no capturan toques)
    svg += `<g pointer-events="none">`;
    const endo = deDiente("endodoncia");
    if (endo) {
      const fin = fila.arriba ? raizPunta + 3 : raizPunta - 3;
      posiciones.forEach((rx) => (svg += linea(rx, raizBase, rx, fin, color(endo), 3)));
    }
    const radio = S / 2 + 4;
    if (deDiente("corona")) svg += `<circle cx="${cx}" cy="${coronaY + S / 2}" r="${radio}" fill="none" stroke="${AZUL}" stroke-width="2.5"/>`;
    if (deDiente("coronaTemporal")) svg += `<circle cx="${cx}" cy="${coronaY + S / 2}" r="${radio}" fill="none" stroke="${ROJO}" stroke-width="2.5"/>`;
    if (deDiente("fractura")) svg += linea(xs - 2, coronaY + S + 2, xs + S + 2, coronaY - 2, ROJO, 2.5);
    const yMin = Math.min(raizPunta, coronaY);
    const yMax = Math.max(raizPunta, coronaY + S);
    [["ausente", AZUL], ["extraer", ROJO]].forEach(([tipo, c]) => {
      if (!deDiente(tipo)) return;
      svg += linea(xs - 3, yMin, xs + S + 3, yMax, c, 3) + linea(xs + S + 3, yMin, xs - 3, yMax, c, 3);
    });
    svg += `</g></g>`;
    return svg;
  }

  function dibujarOdontograma(hallazgos) {
    let svg = `<svg viewBox="0 0 ${LIENZO_ANCHO} ${LIENZO_ALTO}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif" role="img" aria-label="Odontograma">`;
    svg += `<rect width="${LIENZO_ANCHO}" height="${LIENZO_ALTO}" fill="#fff"/>`;
    svg += linea(LIENZO_ANCHO / 2, 6, LIENZO_ANCHO / 2, LIENZO_ALTO - 6, NEGRO, 0.6).replace("/>", ` stroke-dasharray="4 4"/>`);
    svg += linea(6, 218, LIENZO_ANCHO - 6, 218, NEGRO, 0.6).replace("/>", ` stroke-dasharray="4 4"/>`);
    FILAS.forEach((fila) =>
      fila.dientes.forEach((num, i) => {
        const col = fila.desde + i;
        const x = MARGEN + col * PASO + (col >= 8 ? MEDIO : 0);
        svg += dibujarDiente(num, x, fila, hallazgos);
      })
    );
    return svg + "</svg>";
  }

  // ---------- Pantalla ----------
  const lienzo = $("#odo-lienzo");
  const panel = $("#odo-panel");
  const especificaciones = $("#odo-especificaciones");
  const observaciones = $("#odo-observaciones");
  const modalHallazgo = bootstrap.Modal.getOrCreateInstance($("#modal-hallazgo"));
  const modalQuitar = bootstrap.Modal.getOrCreateInstance($("#modal-quitar"));

  const escapar = (texto) =>
    String(texto).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const dos = (n) => String(n).padStart(2, "0");
  const fecha = (d) => `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`;

  function dibujarPanel() {
    const botones = Object.entries(HALLAZGOS).map(([id, h]) => [id, h.nombre, h.muestra]);
    botones.push(["quitar", "Quitar", ""]);
    panel.querySelectorAll("button").forEach((b) => b.remove());
    botones.forEach(([id, nombre, muestra]) => {
      const activo = actual.herramienta === id;
      panel.insertAdjacentHTML(
        "beforeend",
        `<button type="button" class="btn btn-sm ${activo ? "btn-primary" : "btn-outline-light"}" data-herramienta="${id}" aria-pressed="${activo}">` +
          (muestra ? `<span class="odo-muestra ${muestra}"></span>` : `<i class="bi bi-eraser"></i>`) +
          `${nombre}</button>`
      );
    });
  }

  // Botón Guardar e indicador de cambios sin guardar
  function estadoGuardar() {
    const cambios = hayCambios();
    $("#odo-btn-guardar").disabled = !cambios;
    $("#odo-sin-guardar").classList.toggle("d-none", !cambios);
  }

  // Muestra en el selector el paciente elegido (o lo deja vacío si aún no hay uno)
  function mostrarElegido() {
    const paciente = pacientes().find((p) => p.id === actual.paciente);
    $("#odo-buscar").value = paciente ? opcionPaciente(paciente) : "";
    return paciente;
  }

  function render() {
    const paciente = mostrarElegido();
    $("#odo-ayuda").classList.toggle("d-none", Boolean(paciente));
    $("#odo-titulo-paciente").classList.toggle("d-none", !paciente);
    $("#odo-contenido").classList.toggle("d-none", !paciente);
    if (!paciente) return; // sin paciente elegido: solo el selector, sin dibujo
    $("#odo-paciente").textContent = `${paciente.nombre} (DNI ${paciente.dni})`;

    const guardados = lista();
    const ultimo = guardados.at(-1);
    const cantidad = `${guardados.length} ${guardados.length === 1 ? "registro guardado" : "registros guardados"}`;
    $("#odo-meta").textContent = ultimo
      ? `Última actualización: ${fecha(ultimo.fecha)} por ${ultimo.usuario} · ${cantidad}`
      : "Sin registros guardados";

    const piezas = (tipo) => new Set(trabajo.hallazgos.filter((h) => h.tipo === tipo).map((h) => h.diente)).size;
    $("#odo-caries").textContent = piezas("caries");
    $("#odo-extraer").textContent = piezas("extraer");

    dibujarPanel();
    especificaciones.value = trabajo.especificaciones;
    observaciones.value = trabajo.observaciones;
    lienzo.innerHTML = dibujarOdontograma(trabajo.hallazgos);
    estadoGuardar();
  }

  function aplicar(diente, cara, datos) {
    const tipo = HALLAZGOS[actual.herramienta];
    const h = { diente, cara: tipo.nivel === "cara" ? cara : null, tipo: actual.herramienta, ...datos };
    if (tipo.sigla) h.sigla = tipo.sigla;
    trabajo.hallazgos = trabajo.hallazgos.filter((x) => clave(x) !== clave(h));
    trabajo.hallazgos.push(h);
    render();
  }

  function abrirHallazgo(diente, cara) {
    const tipo = HALLAZGOS[actual.herramienta];
    pendiente = { diente, cara };
    $("#modal-hallazgo-titulo").textContent = `${tipo.nombre} · pieza ${diente}${tipo.nivel === "cara" ? ` (${CARAS[cara]})` : ""}`;
    $("#hallazgo-siglas").classList.toggle("d-none", !tipo.siglas);
    $("#hallazgo-siglas-opciones").innerHTML = (tipo.siglas || [])
      .map(
        (s, n) =>
          `<input type="radio" class="btn-check" name="sigla" id="sigla-${s}" value="${s}"${n === 0 ? " checked" : ""}>` +
          `<label class="btn btn-outline-light" for="sigla-${s}" title="${SIGLAS[s]}">${s}</label>`
      )
      .join("");
    $("#hallazgo-estado").classList.toggle("d-none", !tipo.conEstado);
    $("#hallazgo-estado-sel").value = "bueno";
    modalHallazgo.show();
  }

  function abrirQuitar(diente) {
    pendiente = { diente };
    $("#modal-quitar-titulo").textContent = `Quitar hallazgo · pieza ${diente}`;
    listarQuitar();
    modalQuitar.show();
  }

  function listarQuitar() {
    const propios = trabajo.hallazgos.filter((h) => h.diente === pendiente.diente);
    $("#quitar-lista").innerHTML = propios.length
      ? propios
          .map(
            (h) =>
              `<li class="list-group-item d-flex align-items-center justify-content-between gap-2">${escapar(descripcion(h).replace(/^Pieza \d+ · /, ""))}` +
              `<button type="button" class="btn btn-sm btn-outline-light" data-quitar="${clave(h)}">Quitar</button></li>`
          )
          .join("")
      : `<li class="list-group-item muted">Esta pieza no tiene hallazgos.</li>`;
  }

  // Si hay cambios sin guardar, pide confirmación antes de descartarlos
  const puedeSalir = () =>
    !hayCambios() || confirm("Hay cambios sin guardar en el odontograma. Si continúa, se perderán. ¿Desea continuar?");

  // Cambia al paciente indicado; si hay cambios sin guardar y no se confirma, no cambia
  function elegir(paciente) {
    if (paciente !== actual.paciente) {
      if (!puedeSalir()) {
        mostrarElegido();
        return false;
      }
      actual.paciente = paciente;
      abrir();
    }
    render();
    return true;
  }

  // Abre el odontograma de un paciente desde otra vista (Pacientes → Ver, Consultas → Ver odontograma)
  window.abrirOdontograma = (paciente) => {
    if (!elegir(paciente)) return false;
    location.hash = "odontograma";
    return true;
  };

  // ---------- Eventos ----------
  // «Abrir odontograma» desde la vista del paciente (modal Ver de Pacientes)
  $("#ver-btn-odontograma").addEventListener("click", (event) => {
    if (!elegir(event.currentTarget.dataset.paciente)) return;
    bootstrap.Modal.getOrCreateInstance($("#modal-ver-paciente")).hide();
    location.hash = "odontograma";
  });

  // Selector de paciente de la vista Odontograma
  $("#odo-selector").addEventListener("submit", (event) => {
    event.preventDefault();
    const paciente = buscarPaciente($("#odo-buscar").value);
    if (!paciente) return avisar("Paciente no encontrado");
    elegir(paciente.id);
  });

  panel.addEventListener("click", (event) => {
    const boton = event.target.closest("[data-herramienta]");
    if (!boton) return;
    actual.herramienta = boton.dataset.herramienta;
    dibujarPanel();
  });

  lienzo.addEventListener("click", (event) => {
    const grupo = event.target.closest("[data-diente]");
    if (!grupo) return;
    const diente = Number(grupo.dataset.diente);
    const cara = event.target.closest("[data-cara]")?.dataset.cara || null;
    if (actual.herramienta === "quitar") return abrirQuitar(diente);
    const tipo = HALLAZGOS[actual.herramienta];
    if (tipo.nivel === "cara" && !cara) return avisar("Toque una de las 5 caras del diente");
    if (tipo.siglas || tipo.conEstado) return abrirHallazgo(diente, cara);
    aplicar(diente, cara, {});
  });

  $("#form-hallazgo").addEventListener("submit", (event) => {
    event.preventDefault();
    const tipo = HALLAZGOS[actual.herramienta];
    const datos = {};
    if (tipo.siglas) datos.sigla = event.target.elements.sigla.value;
    if (tipo.conEstado) datos.estado = $("#hallazgo-estado-sel").value;
    modalHallazgo.hide();
    aplicar(pendiente.diente, pendiente.cara, datos);
  });

  $("#quitar-lista").addEventListener("click", (event) => {
    const boton = event.target.closest("[data-quitar]");
    if (!boton) return;
    trabajo.hallazgos = trabajo.hallazgos.filter((h) => clave(h) !== boton.dataset.quitar);
    listarQuitar();
    render();
  });

  especificaciones.addEventListener("input", () => {
    trabajo.especificaciones = especificaciones.value;
    estadoGuardar();
  });
  observaciones.addEventListener("input", () => {
    trabajo.observaciones = observaciones.value;
    estadoGuardar();
  });

  // Guardar: INSERT de un registro nuevo al final; los anteriores quedan intactos (nunca UPDATE)
  $("#odo-btn-guardar").addEventListener("click", () => {
    if (!hayCambios()) return;
    lista().push(
      congelar({
        fecha: new Date(),
        usuario: USUARIO,
        hallazgos: copiar(trabajo.hallazgos),
        especificaciones: trabajo.especificaciones,
        observaciones: trabajo.observaciones,
      })
    );
    base = huella(trabajo);
    render();
    avisar("Odontograma guardado · Demo: no se guardan datos");
  });

  render();
})();
