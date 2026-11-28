/* Respaldo de detección de idioma en el navegador (la redirección principal la hace functions/index.js). */
(function () {
  var supported = ["es", "en", "pt"];
  var saved = (document.cookie.match(/(?:^|;\s*)rs_lang=(es|en|pt)\b/) || [])[1];
  var prefs = saved ? [saved] : (navigator.languages || [navigator.language || "en"]);
  var lang = "en";
  for (var i = 0; i < prefs.length; i++) {
    var base = String(prefs[i]).toLowerCase().split("-")[0];
    if (supported.indexOf(base) !== -1) { lang = base; break; }
  }
  var base = document.documentElement.getAttribute("data-base") || ""; // ruta base en la vista previa de GitHub Pages
  location.replace(base + "/" + lang + "/" + location.search);
})();
