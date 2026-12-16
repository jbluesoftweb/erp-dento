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

  $("#login").classList.toggle("d-none", Boolean(vista));
  $("#app").classList.toggle("d-none", !vista);
  if (!vista) $("#captcha").checked = false; // el captcha se desmarca al salir

  $$(".view").forEach((v) => v.classList.toggle("show", v === vista));
  const seccion = id === "odontograma" ? "#pacientes" : location.hash; // el odontograma pertenece a Pacientes
  $$(".sidebar a").forEach((a) => a.classList.toggle("active", a.hash === seccion));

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

$$(".content form:not(#form-marca)").forEach((form) =>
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

window.addEventListener("hashchange", mostrar);
aplicarMarca();
mostrar();