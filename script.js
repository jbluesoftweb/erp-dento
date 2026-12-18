const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function avisar(texto) {
  const aviso = $("#aviso");
  aviso.textContent = texto;
  aviso.classList.add("show");
  setTimeout(() => aviso.classList.remove("show"), 2500);
}

function mostrar() {
  const id = location.hash.slice(1);
  const vista = [...$$(".view")].find((v) => v.id === id);
  // Hash desconocido (p. ej. un enlace guardado a una vista que ya no existe): va a Inicio. Sin hash o #salir: pantalla de ingreso
  if (!vista && id && id !== "salir") return location.replace("#inicio");

  $("#login").classList.toggle("d-none", Boolean(vista));
  $("#app").classList.toggle("d-none", !vista);
  if (!vista) $("#captcha").checked = false; // el captcha se desmarca al salir

  $$(".view").forEach((v) => v.classList.toggle("show", v === vista));
  $$(".sidebar a").forEach((a) => a.classList.toggle("active", a.hash === location.hash));
  if (vista?.id === "inicio") actualizarInicio(); // el panel se recalcula cada vez que se entra

  bootstrap.Offcanvas.getInstance($("#menu"))?.hide();
  window.scrollTo(0, 0);
}

// Personalización (se guarda solo en este navegador)
let marca = JSON.parse(localStorage.getItem("erpdento-marca") || "{}");

function aplicarMarca() {
  if (marca.name) $$(".js-name").forEach((e) => (e.textContent = marca.name));
  if (marca.desc) $$(".js-desc").forEach((e) => (e.textContent = marca.desc));
  if (marca.logo) {
    $$(".js-logo").forEach((e) => {
      e.src = marca.logo;
      e.classList.remove("d-none");
    });
    $$(".js-logo-generico").forEach((e) => e.classList.add("d-none"));
  }
}

function guardarMarca() {
  localStorage.setItem("erpdento-marca", JSON.stringify(marca));
  aplicarMarca();
  avisar("Personalización aplicada");
}

$("#form-marca").addEventListener("submit", (event) => {
  event.preventDefault();
  marca.name = $("#in-name").value.trim() || marca.name;
  marca.desc = $("#in-desc").value.trim() || marca.desc;

  const archivo = $("#in-logo").files[0];
  if (!archivo) return guardarMarca();

  const tipos = ["image/png", "image/jpeg", "image/webp"];
  if (!tipos.includes(archivo.type) || archivo.size > 200 * 1024) {
    return avisar("Logo no válido: PNG, JPG o WebP de hasta 200 KB");
  }

  const lector = new FileReader();
  lector.onload = () => {
    marca.logo = lector.result;
    guardarMarca();
  };
  lector.readAsDataURL(archivo);
});

// Ingreso simulado y formularios de muestra
$("#login form").addEventListener("submit", (event) => {
  event.preventDefault();
  location.hash = "inicio";
});

$$(".content form:not(#form-marca, .js-propio)").forEach((form) =>
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    avisar("Demo: no se guardan datos");
  })
);

// Olvidé mi contraseña (simulado)
$("#form-olvido").addEventListener("submit", (event) => {
  event.preventDefault();
  bootstrap.Modal.getOrCreateInstance($("#modal-olvido")).hide();
  event.target.reset();
  avisar("Demo: no se envían correos");
});

// Registros en ventanas modales: cerrar, limpiar y avisar
$$(".js-registro").forEach((form) =>
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    bootstrap.Modal.getOrCreateInstance(form.closest(".modal")).hide();
    form.reset();
    avisar("Demo: no se guardan datos");
  })
);

// Año del pie de página
$$(".js-anio").forEach((e) => (e.textContent = new Date().getFullYear()));

// Menú: deslizable en celular y tablet, ocultable en PC (se recuerda la elección)
const menu = $("#menu");
const btnMenu = $("#btn-menu");
const esPC = matchMedia("(min-width: 992px)");
const offcanvas = bootstrap.Offcanvas.getOrCreateInstance(menu);

function marcarMenu(abierto) {
  btnMenu.setAttribute("aria-expanded", String(abierto));
}

function estadoMenu() {
  marcarMenu(esPC.matches ? !$("#app").classList.contains("menu-oculto") : menu.classList.contains("show"));
}

$("#app").classList.toggle("menu-oculto", localStorage.getItem("erpdento-menu") === "oculto");

btnMenu.addEventListener("click", () => {
  if (!esPC.matches) return offcanvas.toggle();
  const oculto = $("#app").classList.toggle("menu-oculto");
  localStorage.setItem("erpdento-menu", oculto ? "oculto" : "visible");
  estadoMenu();
});

menu.addEventListener("show.bs.offcanvas", () => marcarMenu(true));
menu.addEventListener("hide.bs.offcanvas", () => marcarMenu(false));

// Al cambiar el tamaño de la ventana no debe quedar fondo oscuro ni menú bloqueado
esPC.addEventListener("change", () => {
  estadoMenu();
  if (!esPC.matches) return;
  offcanvas.hide();
  setTimeout(() => {
    if (!esPC.matches) return;
    offcanvas.hide();
    $$(".offcanvas-backdrop").forEach((fondo) => fondo.remove());
    menu.classList.remove("show", "showing", "hiding");
    document.body.style.removeProperty("overflow");
    document.body.style.removeProperty("padding-right");
    estadoMenu();
  }, 400);
});

estadoMenu();

// En celular el menú se cierra al tocar cualquier opción, incluida la actual
$$(".sidebar a").forEach((enlace) => enlace.addEventListener("click", () => offcanvas.hide()));

$$("[data-demo]").forEach((boton) =>
  boton.addEventListener("click", () => avisar("Disponible en el sistema final"))
);

$("#buscar").addEventListener("input", (event) => {
  const texto = event.target.value.toLowerCase();
  $$("#tabla-pacientes tr").forEach((fila) =>
    fila.classList.toggle("d-none", ![...fila.cells].slice(0, 2).some((c) => c.textContent.toLowerCase().includes(texto)))
  );
});

// Pacientes: Ver (solo lectura, con acceso al odontograma) y Editar (demo, no guarda)
$("#tabla-pacientes").addEventListener("click", (event) => {
  const boton = event.target.closest(".js-ver, .js-editar");
  if (!boton) return;
  const fila = boton.closest("tr");
  const [nombre, dni, celular] = [...fila.cells].slice(0, 3).map((c) => c.textContent);
  if (boton.classList.contains("js-ver")) {
    $("#ver-nombre").textContent = nombre;
    $("#ver-dni").textContent = dni;
    $("#ver-celular").textContent = celular;
    $("#ver-btn-odontograma").dataset.paciente = fila.dataset.paciente;
    bootstrap.Modal.getOrCreateInstance($("#modal-ver-paciente")).show();
    return;
  }
  const form = $("#modal-paciente form");
  $("#modal-paciente-titulo").textContent = "Editar paciente";
  form.elements.nombre.value = nombre;
  form.elements.dni.value = dni;
  form.elements.celular.value = celular;
  bootstrap.Modal.getOrCreateInstance($("#modal-paciente")).show();
});

// Al cerrar una edición, el formulario vuelve a ser «Nuevo paciente»
$("#modal-paciente").addEventListener("hidden.bs.modal", () => {
  if ($("#modal-paciente-titulo").textContent !== "Editar paciente") return;
  $("#modal-paciente form").reset();
  $("#modal-paciente-titulo").textContent = "Nuevo paciente";
});

// Pacientes de la tabla, usados por las sugerencias (datalist) de Odontograma y Consultas
function pacientes() {
  return [...$$("#tabla-pacientes tr")].map((fila) => ({
    id: fila.dataset.paciente,
    nombre: fila.cells[0].textContent.trim(),
    dni: fila.cells[1].textContent.trim(),
  }));
}

const opcionPaciente = (p) => `${p.nombre} · ${p.dni}`;

// Acepta la opción sugerida («Paciente Uno · 00000001»), el nombre exacto o el DNI exacto
function buscarPaciente(texto) {
  const buscado = texto.trim().toLowerCase();
  if (!buscado) return null;
  return pacientes().find((p) => [opcionPaciente(p), p.nombre, p.dni].some((v) => v.toLowerCase() === buscado)) || null;
}

$("#lista-pacientes").append(...pacientes().map((p) => new Option(opcionPaciente(p))));

// Consultas: fechas de ejemplo (hoy y ayer se calculan), búsqueda por paciente
const dos = (n) => String(n).padStart(2, "0");

$$("#tabla-consultas tr").forEach((fila) => {
  if (fila.dataset.dias) {
    const d = new Date();
    d.setDate(d.getDate() - Number(fila.dataset.dias));
    fila.dataset.fecha = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${fila.dataset.hora}`;
  }
  const [anio, mes, dia] = fila.dataset.fecha.slice(0, 10).split("-");
  fila.cells[2].textContent = `${dia}/${mes}/${anio}`;
});

function filtrarConsultas() {
  const texto = $("#buscar-consulta").value.trim().toLowerCase();
  $$("#tabla-consultas tr").forEach((fila) =>
    fila.classList.toggle("d-none", !fila.cells[1].textContent.toLowerCase().includes(texto))
  );
}

$("#buscar-consulta").addEventListener("input", filtrarConsultas);
$("#form-buscar-consulta").addEventListener("submit", (event) => {
  event.preventDefault();
  filtrarConsultas();
});

// Consultas: un mismo modal para Nueva y Editar (demo, no guarda)
const formConsulta = $("#form-consulta");
const modalConsulta = bootstrap.Modal.getOrCreateInstance($("#modal-consulta"));

// Reglas: el paciente (de la lista o nuevo) y la fecha siempre; Detalle y Tratamiento solo si está Terminado
function validarConsulta() {
  const campos = formConsulta.elements;
  const texto = campos.paciente.value.trim();
  const encontrado = buscarPaciente(texto);
  const nuevo = campos.nuevoNombre.value.trim() !== "";
  campos.paciente.required = !nuevo;
  campos.paciente.setCustomValidity(
    texto && !encontrado && !nuevo ? "Paciente no encontrado. Elíjalo de la lista o agréguelo como paciente nuevo." : ""
  );
  const terminado = campos.estado.value === "Terminado";
  campos.detalle.required = terminado;
  campos.tratamiento.required = terminado;
  $("#consulta-btn-odontograma").disabled = !encontrado;
}

["input", "change"].forEach((tipo) => formConsulta.addEventListener(tipo, validarConsulta));
$("#modal-consulta").addEventListener("show.bs.modal", validarConsulta);

$("#tabla-consultas").addEventListener("click", (event) => {
  const boton = event.target.closest(".js-editar-consulta");
  if (!boton) return;
  const fila = boton.closest("tr");
  const nombre = fila.cells[1].textContent.trim();
  const paciente = buscarPaciente(nombre);
  formConsulta.reset();
  formConsulta.elements.paciente.value = paciente ? opcionPaciente(paciente) : nombre;
  formConsulta.elements.fecha.value = fila.dataset.fecha;
  formConsulta.elements.estado.value = fila.cells[3].textContent.trim();
  formConsulta.dataset.profesional = fila.dataset.profesional || ""; // el select se llena al abrir (ver Profesionales)
  consultaEditando = fila;
  $("#modal-consulta-titulo").textContent = "Editar consulta";
  modalConsulta.show();
});

// Guardar (demo, solo en memoria): agrega la fila nueva o actualiza la que se edita, y recalcula Inicio
let consultaEditando = null; // fila de #tabla-consultas que se edita; null = nueva
const badgeConsulta = (estado) =>
  `<span class="badge ${estado === "Terminado" ? "text-bg-success" : "text-bg-warning"}">${escapar(estado)}</span>`;

function nuevaFilaConsulta() {
  const numero = Math.max(0, ...[...$$("#tabla-consultas tr")].map((f) => Number(f.cells[0].textContent))) + 1;
  const fila = document.createElement("tr");
  fila.innerHTML =
    `<td>${numero}</td><td></td><td></td><td></td>` +
    `<td><button type="button" class="btn btn-sm btn-outline-light js-editar-consulta"><i class="bi bi-pencil"></i> Editar</button></td>`;
  $("#tabla-consultas").append(fila);
  return fila;
}

formConsulta.addEventListener("submit", (event) => {
  event.preventDefault();
  const campos = formConsulta.elements;
  const encontrado = buscarPaciente(campos.paciente.value);
  const fila = consultaEditando || nuevaFilaConsulta();
  fila.dataset.fecha = campos.fecha.value;
  fila.dataset.profesional = campos.profesional.value;
  fila.cells[1].textContent = encontrado ? encontrado.nombre : campos.nuevoNombre.value.trim();
  fila.cells[2].textContent = fechaCorta(campos.fecha.value.slice(0, 10));
  fila.cells[3].innerHTML = badgeConsulta(campos.estado.value);
  modalConsulta.hide(); // al ocultarse se limpia el formulario
  filtrarConsultas();
  actualizarInicio();
  avisar("Consulta guardada · Demo: no se guardan datos");
});

// Al cerrar, el formulario vuelve a ser «Nueva consulta» y queda vacío
$("#modal-consulta").addEventListener("hidden.bs.modal", () => {
  formConsulta.reset();
  consultaEditando = null;
  delete formConsulta.dataset.profesional;
  $("#modal-consulta-titulo").textContent = "Nueva consulta";
  validarConsulta();
});

// «Ver odontograma»: cierra el modal y abre el odontograma del paciente (abrirOdontograma está en odontograma.js)
$("#consulta-btn-odontograma").addEventListener("click", () => {
  const paciente = buscarPaciente(formConsulta.elements.paciente.value);
  if (!paciente || !abrirOdontograma(paciente.id)) return;
  modalConsulta.hide();
});

// ---------- Caja ----------
// Datos en memoria (demo). Pensado para migrar a una base de datos:
//   tabla cajas (id, fecha, estado) y tabla pagos (id, caja_id, paciente, metodo, monto, estado).
// El total de cada caja no se guarda: siempre se calcula sumando sus pagos.
const METODOS = ["Efectivo", "Yape", "Plin", "Tarjeta", "Transferencia", "Otro"];

function diaHace(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

const pago = (paciente, metodo, monto) => ({ paciente, metodo, monto, estado: "Terminado" });

const cajas = [
  {
    fecha: diaHace(0),
    estado: "Abierta",
    pagos: [
      pago("Paciente Uno", "Efectivo", 80),
      pago("Paciente Dos", "Yape", 150),
      pago("Paciente Tres", "Plin", 60),
      pago("Paciente Cuatro", "Tarjeta", 200),
      pago("Paciente Cinco", "Transferencia", 120),
    ],
  },
  {
    fecha: diaHace(1),
    estado: "Cerrada",
    pagos: [pago("Paciente Seis", "Efectivo", 100), pago("Paciente Dos", "Yape", 80), pago("Paciente Siete", "Tarjeta", 250)],
  },
  {
    fecha: diaHace(2),
    estado: "Cerrada",
    pagos: [pago("Paciente Tres", "Efectivo", 60), pago("Paciente Ocho", "Transferencia", 180)],
  },
  {
    fecha: diaHace(3),
    estado: "Cerrada",
    pagos: [
      pago("Paciente Uno", "Plin", 50),
      pago("Paciente Cuatro", "Efectivo", 120),
      pago("Paciente Nueve", "Otro", 40),
      pago("Paciente Cinco", "Yape", 90),
    ],
  },
];

const soles = (monto) => `S/ ${monto.toFixed(2)}`;
const fechaCorta = (iso) => iso.split("-").reverse().join("/");
const sumar = (pagos) => pagos.reduce((total, p) => total + p.monto, 0);
const porMetodo = (caja, metodo) => sumar(caja.pagos.filter((p) => p.metodo === metodo));
const badgeCaja = (estado) =>
  estado === "Abierta"
    ? `<span class="badge text-bg-warning">Abierta</span>`
    : `<span class="badge text-bg-secondary"><i class="bi bi-lock-fill"></i> Cerrada</span>`;

let cajaActual = null; // caja que se ve en el Detalle

function listarCajas() {
  $("#tabla-cajas").innerHTML = cajas
    .map(
      (caja, i) =>
        `<tr><td>${i + 1}</td><td>${fechaCorta(caja.fecha)}</td><td>${soles(sumar(caja.pagos))}</td><td>${badgeCaja(caja.estado)}</td>` +
        `<td><button type="button" class="btn btn-sm btn-outline-light js-detalle-caja" data-caja="${i}"><i class="bi bi-list-ul"></i> Detalle</button></td></tr>`
    )
    .join("");
}

function diferenciaCaja() {
  const campo = $("#caja-efectivo");
  const salida = $("#caja-diferencia");
  salida.classList.toggle("d-none", campo.value === "");
  if (campo.value === "") return;
  const diferencia = Math.round((Number(campo.value) - porMetodo(cajaActual, "Efectivo")) * 100) / 100;
  const signo = diferencia > 0 ? "+" : diferencia < 0 ? "−" : "";
  const nota = diferencia > 0 ? " (sobra)" : diferencia < 0 ? " (falta)" : "";
  salida.textContent = `Diferencia: ${signo}${soles(Math.abs(diferencia))}${nota}`;
  salida.classList.toggle("text-success", diferencia === 0);
  salida.classList.toggle("text-warning", diferencia !== 0);
}

function detalleCaja() {
  const caja = cajaActual;
  const abierta = caja.estado === "Abierta";
  $("#caja-detalle-titulo").textContent = `Detalle de caja · ${fechaCorta(caja.fecha)}`;
  $("#caja-pagos").innerHTML = caja.pagos
    .map(
      (p, i) =>
        `<tr><td>${i + 1}</td><td>${escapar(p.paciente)}</td><td>${escapar(p.metodo)}</td><td>${soles(p.monto)}</td>` +
        `<td><span class="badge text-bg-success">${escapar(p.estado)}</span></td>` +
        (abierta ? `<td><button type="button" class="btn btn-sm btn-outline-light js-editar-pago" data-pago="${i}"><i class="bi bi-pencil"></i> Editar</button></td>` : "") +
        `</tr>`
    )
    .join("");
  $("#caja-total").textContent = soles(sumar(caja.pagos));
  $$(".js-caja-editable").forEach((celda) => celda.classList.toggle("d-none", !abierta));
  $("#caja-metodos").innerHTML = METODOS.filter((m) => porMetodo(caja, m) > 0)
    .map((m) => `<li><span>${escapar(m)}</span><b>${soles(porMetodo(caja, m))}</b></li>`)
    .join("");

  $("#caja-aviso-cerrada").classList.toggle("d-none", abierta);
  $("#caja-btn-reabrir").classList.toggle("d-none", abierta);
  $("#form-cerrar-caja").classList.toggle("d-none", !abierta);
  $("#caja-esperado").textContent = soles(porMetodo(caja, "Efectivo"));
  diferenciaCaja();
  $("#caja-detalle").classList.remove("d-none");
}

$("#tabla-cajas").addEventListener("click", (event) => {
  const boton = event.target.closest(".js-detalle-caja");
  if (!boton) return;
  const caja = cajas[boton.dataset.caja];
  if (caja !== cajaActual) $("#caja-efectivo").value = "";
  cajaActual = caja;
  detalleCaja();
  $("#caja-detalle").scrollIntoView({ behavior: "smooth", block: "start" });
});

$("#caja-efectivo").addEventListener("input", diferenciaCaja);

$("#form-cerrar-caja").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!confirm("Al cerrar la caja ya no se podrán editar los pagos de este día. ¿Desea continuar?")) return;
  cajaActual.estado = "Cerrada";
  $("#caja-efectivo").value = "";
  listarCajas();
  detalleCaja();
  avisar("Caja cerrada · Demo: no se guardan datos");
});

// En el sistema final solo el Administrador podrá reabrir una caja cerrada
$("#caja-btn-reabrir").addEventListener("click", () => {
  if (!confirm("Al reabrir la caja se podrán volver a editar los pagos de este día. ¿Desea continuar?")) return;
  cajaActual.estado = "Abierta";
  listarCajas();
  detalleCaja();
  avisar("Caja reabierta · Demo: no se guardan datos");
});

// Editar pago (solo con la caja abierta): cambia monto y método en memoria (demo, no se guarda).
// El paciente no se cambia aquí: el pago pertenece a una consulta.
const formPago = $("#form-pago");
const modalPago = bootstrap.Modal.getOrCreateInstance($("#modal-pago"));
let pagoEditando = null; // pago de cajaActual.pagos que se edita

$("#caja-pagos").addEventListener("click", (event) => {
  const boton = event.target.closest(".js-editar-pago");
  if (!boton || cajaActual.estado !== "Abierta") return;
  const p = cajaActual.pagos[boton.dataset.pago];
  if (!p) return;
  const campos = formPago.elements;
  formPago.reset();
  pagoEditando = p;
  campos.paciente.value = p.paciente;
  campos.monto.value = p.monto.toFixed(2);
  campos.metodo.value = p.metodo;
  modalPago.show();
});

formPago.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!pagoEditando || cajaActual.estado !== "Abierta") return;
  const campos = formPago.elements;
  const monto = Math.round(Number(campos.monto.value) * 100) / 100;
  if (!(monto >= 0.01)) return avisar("Ingrese un monto válido (mínimo S/ 0.01)");
  if (!METODOS.includes(campos.metodo.value)) return avisar("Elija un método de pago");
  pagoEditando.monto = monto;
  pagoEditando.metodo = campos.metodo.value;
  modalPago.hide(); // al ocultarse se limpia el formulario
  listarCajas();
  detalleCaja();
  actualizarInicio();
  avisar("Pago actualizado · Demo: no se guardan datos");
});

$("#modal-pago").addEventListener("hidden.bs.modal", () => {
  formPago.reset();
  pagoEditando = null;
});

listarCajas();

// ---------- Exámenes ----------
// Datos en memoria (demo): examenes[idPaciente] = [{ tipo, fecha, origen, monto, nota, archivo }].
// En el sistema final el archivo se guarda en disco o en un almacenamiento de objetos y la base de datos
// guarda solo la ruta, el tipo y los datos del examen. El cobro de los exámenes del consultorio se registrará en Caja.
const examenes = {
  1: [
    { tipo: "Radiografía panorámica", fecha: "2026-12-13", origen: "consultorio", monto: 80, nota: "Control de terceras molares", archivo: null, atencion: "4" },
    { tipo: "Foto intraoral", fecha: "2026-12-05", origen: "paciente", monto: 0, nota: "", archivo: null, atencion: "" },
  ],
};

const MAX_ARCHIVO = 5 * 1024 * 1024;
const formExamen = $("#form-examen");
let exaPaciente = null; // paciente elegido en la vista Exámenes
let exaUrls = []; // vistas previas creadas con createObjectURL para las tarjetas visibles

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const esImagen = (archivo) => archivo?.type.startsWith("image/");
const archivoValido = (archivo) => esImagen(archivo) || archivo.type === "application/pdf";
const iconoExamen = (ex) =>
  ex.archivo?.type === "application/pdf" ? "bi-file-earmark-pdf" : ex.tipo === "Foto intraoral" ? "bi-camera" : ex.tipo.startsWith("Radiografía") ? "bi-image" : "bi-file-earmark-medical";

function tarjetaExamen(ex) {
  let vista = `<i class="bi ${iconoExamen(ex)} icon" aria-hidden="true"></i>`;
  if (esImagen(ex.archivo)) {
    const url = URL.createObjectURL(ex.archivo);
    exaUrls.push(url);
    vista = `<img src="${url}" alt="Vista previa: ${escapar(ex.tipo)}">`;
  }
  const origen =
    ex.origen === "consultorio"
      ? `<span class="badge text-bg-primary">Consultorio · ${soles(ex.monto)}</span>`
      : `<span class="badge text-bg-secondary">Traído por el paciente</span>`;
  return (
    `<div class="col-sm-6 col-lg-4"><div class="card exa-tarjeta h-100">` +
    `<div class="exa-vista">${vista}</div>` +
    `<div class="p-3 d-grid gap-1">` +
    `<strong>${escapar(ex.tipo)}</strong>` +
    `<small class="muted">${fechaCorta(ex.fecha)}</small>` +
    (ex.nota ? `<p class="m-0">${escapar(ex.nota)}</p>` : "") +
    (ex.archivo ? `<small class="muted exa-archivo"><i class="bi bi-paperclip"></i> ${escapar(ex.archivo.name)}</small>` : "") +
    `<div>${origen}</div>` +
    `</div></div></div>`
  );
}

function listarExamenes() {
  // Las vistas previas anteriores ya no se usan: se liberan antes de crear las nuevas
  exaUrls.forEach((url) => URL.revokeObjectURL(url));
  exaUrls = [];
  const elegido = Boolean(exaPaciente);
  $("#exa-ayuda").classList.toggle("d-none", elegido);
  $("#exa-titulo-paciente").classList.toggle("d-none", !elegido);
  $("#exa-btn-nuevo").classList.toggle("d-none", !elegido);
  $("#exa-contenido").classList.toggle("d-none", !elegido);
  if (!elegido) return;
  $("#exa-paciente").textContent = `${exaPaciente.nombre} (DNI ${exaPaciente.dni})`;
  const lista = [...(examenes[exaPaciente.id] || [])].sort((a, b) => b.fecha.localeCompare(a.fecha));
  $("#exa-vacio").classList.toggle("d-none", lista.length > 0);
  $("#exa-lista").innerHTML = lista.map(tarjetaExamen).join("");
}

$("#exa-selector").addEventListener("submit", (event) => {
  event.preventDefault();
  const paciente = buscarPaciente($("#exa-buscar").value);
  if (!paciente) return avisar("Paciente no encontrado");
  exaPaciente = paciente;
  $("#exa-buscar").value = opcionPaciente(paciente);
  listarExamenes();
});

// Monto: visible y obligatorio solo si el examen se hizo en el consultorio
function origenExamen() {
  const consultorio = formExamen.elements.origen.value === "consultorio";
  $("#exa-monto").classList.toggle("d-none", !consultorio);
  formExamen.elements.monto.required = consultorio;
  if (!consultorio) formExamen.elements.monto.value = "";
}

formExamen.addEventListener("change", (event) => {
  if (event.target.name === "origen") origenExamen();
  if (event.target.name !== "archivo") return;
  const archivo = event.target.files[0];
  if (!archivo) return;
  if (!archivoValido(archivo)) {
    event.target.value = "";
    return avisar("Archivo no válido: solo imagen o PDF");
  }
  if (archivo.size > MAX_ARCHIVO) {
    event.target.value = "";
    avisar("Archivo demasiado grande: máximo 5 MB");
  }
});

// Al abrir: fecha de hoy y las consultas del paciente (de la tabla de Consultas) como atenciones
$("#modal-examen").addEventListener("show.bs.modal", () => {
  if (!formExamen.elements.fecha.value) formExamen.elements.fecha.value = diaHace(0);
  const consultas = [...$$("#tabla-consultas tr")].filter((fila) => fila.cells[1].textContent.trim() === exaPaciente?.nombre);
  formExamen.elements.atencion.replaceChildren(
    new Option("Sin relacionar", ""),
    ...consultas.map((fila) => new Option(`Consulta N° ${fila.cells[0].textContent} · ${fila.cells[2].textContent}`, fila.cells[0].textContent))
  );
});

$("#modal-examen").addEventListener("hidden.bs.modal", () => {
  formExamen.reset();
  origenExamen();
});

formExamen.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!exaPaciente) return;
  const campos = formExamen.elements;
  const archivo = campos.archivo.files[0] || null;
  if (archivo && (!archivoValido(archivo) || archivo.size > MAX_ARCHIVO)) {
    campos.archivo.value = "";
    return avisar("Archivo no válido: imagen o PDF de hasta 5 MB");
  }
  const consultorio = campos.origen.value === "consultorio";
  (examenes[exaPaciente.id] ||= []).push({
    tipo: campos.tipo.value,
    fecha: campos.fecha.value,
    origen: campos.origen.value,
    monto: consultorio ? Number(campos.monto.value) : 0,
    nota: campos.nota.value.trim(),
    archivo, // en la demo queda solo en memoria del navegador: no se sube ni se envía
    atencion: campos.atencion.value,
  });
  bootstrap.Modal.getOrCreateInstance($("#modal-examen")).hide(); // al ocultarse se resetea el formulario
  listarExamenes();
  avisar("Examen registrado · Demo: no se guardan datos");
});

// ---------- Profesionales ----------
// Datos en memoria (demo). Modelo pensado para la base de datos:
//   profesionales (id, nombre, cop único, especialidad, celular, estado).
//   usuarios.profesional_id es opcional, único y apunta a profesionales (un usuario puede no atender pacientes).
// En el sistema final todas las tablas llevarán creado_por, creado_en, modificado_por y modificado_en;
// el registro de actividad («quién hizo qué») se diseña aparte.
const profesionales = [
  { id: 1, nombre: "Dra. Ejemplo", cop: "000001", especialidad: "Odontología general", celular: "900 000 011", estado: "Activo" },
  { id: 2, nombre: "Dra. Muestra", cop: "000002", especialidad: "Endodoncia", celular: "900 000 012", estado: "Activo" },
];

const formProfesional = $("#form-profesional");
const modalProfesional = bootstrap.Modal.getOrCreateInstance($("#modal-profesional"));
let profEditando = null; // id del profesional que se edita; null = nuevo

const buscarProfesional = (id) => profesionales.find((p) => String(p.id) === String(id));
const profesionalesActivos = () => profesionales.filter((p) => p.estado === "Activo");
const copNormalizado = (cop) => cop.replace(/^0+(?=\d)/, ""); // «000001» y «1» son el mismo COP
const badgeProfesional = (estado) =>
  estado === "Activo" ? `<span class="badge text-bg-success">Activo</span>` : `<span class="badge text-bg-secondary">Inactivo</span>`;

function listarProfesionales() {
  $("#tabla-profesionales").innerHTML = profesionales
    .map(
      (p) =>
        `<tr><td>${escapar(p.nombre)}</td><td>${escapar(p.cop)}</td><td>${escapar(p.especialidad || "—")}</td>` +
        `<td>${escapar(p.celular || "—")}</td><td>${badgeProfesional(p.estado)}</td>` +
        `<td><button type="button" class="btn btn-sm btn-outline-light js-editar-profesional" data-id="${p.id}"><i class="bi bi-pencil"></i> Editar</button></td></tr>`
    )
    .join("");
  // Usuarios y roles muestra el nombre vigente del profesional asociado
  $$(".js-prof-asociado").forEach((celda) => (celda.textContent = buscarProfesional(celda.dataset.profesional)?.nombre || "—"));
}

$("#tabla-profesionales").addEventListener("click", (event) => {
  const boton = event.target.closest(".js-editar-profesional");
  if (!boton) return;
  const p = buscarProfesional(boton.dataset.id);
  if (!p) return;
  const campos = formProfesional.elements;
  formProfesional.reset();
  profEditando = p.id;
  campos.nombre.value = p.nombre;
  campos.cop.value = p.cop;
  campos.especialidad.value = p.especialidad;
  campos.celular.value = p.celular;
  campos.estado.value = p.estado;
  $("#modal-profesional-titulo").textContent = "Editar profesional";
  modalProfesional.show();
});

// COP: solo dígitos (se quitan los demás caracteres al escribir o pegar)
formProfesional.elements.cop.addEventListener("input", (event) => {
  event.target.value = event.target.value.replace(/\D/g, "");
});

formProfesional.addEventListener("submit", (event) => {
  event.preventDefault();
  const campos = formProfesional.elements;
  const datos = {
    nombre: campos.nombre.value.trim(),
    cop: campos.cop.value.trim(),
    especialidad: campos.especialidad.value.trim(),
    celular: campos.celular.value.trim(),
    estado: campos.estado.value,
  };
  if (!datos.nombre) return avisar("Ingrese el nombre completo");
  if (!/^\d+$/.test(datos.cop)) return avisar("El COP debe tener solo dígitos");
  const repetido = profesionales.find((p) => p.id !== profEditando && copNormalizado(p.cop) === copNormalizado(datos.cop));
  if (repetido) return avisar(`El COP ${datos.cop} ya está registrado para ${repetido.nombre}`);

  if (profEditando) Object.assign(buscarProfesional(profEditando), datos);
  else profesionales.push({ id: Math.max(0, ...profesionales.map((p) => p.id)) + 1, ...datos });
  listarProfesionales();
  modalProfesional.hide(); // al ocultarse se limpia el formulario
  avisar("Profesional guardado · Demo: no se guardan datos");
});

// Al cerrar, el formulario vuelve a ser «Nuevo profesional» y queda vacío
$("#modal-profesional").addEventListener("hidden.bs.modal", () => {
  formProfesional.reset();
  profEditando = null;
  $("#modal-profesional-titulo").textContent = "Nuevo profesional";
});

// Consultas: el select se llena con los profesionales Activos al abrir el modal.
// Si se edita una consulta cuyo profesional ahora está Inactivo, se agrega igual y queda seleccionado.
$("#modal-consulta").addEventListener("show.bs.modal", () => {
  const select = formConsulta.elements.profesional;
  const actual = buscarProfesional(formConsulta.dataset.profesional);
  const opciones = profesionalesActivos().map((p) => new Option(p.nombre, p.id));
  if (actual && actual.estado !== "Activo") opciones.push(new Option(`${actual.nombre} (inactivo)`, actual.id));
  if (!opciones.length) opciones.push(new Option("No hay profesionales activos", ""));
  select.replaceChildren(...opciones);
  if (actual) select.value = actual.id;
});

// Usuarios y roles: «Profesional asociado» solo para Administrador u Odontóloga (demo, no guarda)
const formUsuario = $("#form-usuario");
const ROLES_PROFESIONAL = ["Administrador", "Odontóloga"];

function rolUsuario() {
  const visible = ROLES_PROFESIONAL.includes(formUsuario.elements.rol.value);
  $("#usuario-profesional").classList.toggle("d-none", !visible);
  if (!visible) formUsuario.elements.profesional.value = "";
}

formUsuario.elements.rol.addEventListener("change", rolUsuario);

$("#modal-usuario").addEventListener("show.bs.modal", () => {
  const select = formUsuario.elements.profesional;
  const elegido = select.value;
  select.replaceChildren(new Option("Sin asociar", ""), ...profesionalesActivos().map((p) => new Option(p.nombre, p.id)));
  select.value = buscarProfesional(elegido)?.estado === "Activo" ? elegido : "";
  rolUsuario();
});

listarProfesionales();

// ---------- Inicio ----------
// Panel del día calculado desde #tabla-consultas (consultas de hoy) y cajas (caja de hoy); nada se escribe a mano.
function actualizarInicio() {
  const hoy = diaHace(0);
  const consultasHoy = [...$$("#tabla-consultas tr")]
    .filter((fila) => fila.dataset.fecha?.slice(0, 10) === hoy)
    .map((fila) => ({
      hora: fila.dataset.fecha.slice(11, 16),
      paciente: fila.cells[1].textContent.trim(),
      profesional: buscarProfesional(fila.dataset.profesional)?.nombre || "—",
      estado: fila.cells[3].textContent.trim(),
    }))
    .sort((a, b) => a.hora.localeCompare(b.hora));
  const cajaHoy = cajas.find((caja) => caja.fecha === hoy);

  $("#ini-consultas").textContent = consultasHoy.length;
  $("#ini-pendientes").textContent = consultasHoy.filter((c) => c.estado === "Pendiente").length;
  $("#ini-cobrado").textContent = soles(cajaHoy ? sumar(cajaHoy.pagos) : 0);
  $("#ini-caja").textContent = cajaHoy ? cajaHoy.estado : "Sin abrir";

  $("#ini-vacio").classList.toggle("d-none", consultasHoy.length > 0);
  $("#ini-tabla").classList.toggle("d-none", consultasHoy.length === 0);
  // En celular el profesional va debajo del paciente; desde tablet tiene su propia columna
  $("#ini-agenda").innerHTML = consultasHoy
    .map(
      (c) =>
        `<tr><td>${escapar(c.hora)}</td>` +
        `<td>${escapar(c.paciente)}<small class="muted d-block d-sm-none">${escapar(c.profesional)}</small></td>` +
        `<td class="d-none d-sm-table-cell">${escapar(c.profesional)}</td>` +
        `<td>${badgeConsulta(c.estado)}</td></tr>`
    )
    .join("");
}

window.addEventListener("hashchange", mostrar);
aplicarMarca();
mostrar();