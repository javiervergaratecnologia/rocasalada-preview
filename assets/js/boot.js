/* Se ejecuta antes de pintar: evita el parpadeo del aviso de edad para quien ya confirmó. */
(function (d) {
  var html = d.documentElement;
  html.className += " js";
  try {
    if (localStorage.getItem("rs_age_ok") === "1") html.setAttribute("data-age", "ok");
  } catch (e) { /* almacenamiento bloqueado: se vuelve a preguntar */ }
})(document);
