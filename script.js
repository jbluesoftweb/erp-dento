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

  $$(".view").forEach((v) => v.classList.toggle("show", v === vista));
  $$(".sidebar a").forEach((a) => a.classList.toggle("active", a.hash === location.hash));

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

$$("[data-demo]").forEach((boton) =>
  boton.addEventListener("click", () => avisar("Disponible en el sistema final"))
);

$("#buscar").addEventListener("input", (event) => {
  const texto = event.target.value.toLowerCase();
  $$("#tabla-pacientes tr").forEach((fila) =>
    fila.classList.toggle("d-none", !fila.textContent.toLowerCase().includes(texto))
  );
});

window.addEventListener("hashchange", mostrar);
aplicarMarca();
mostrar();