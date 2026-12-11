/* ==========================================================================
   LOOP — intro.js
   Chargé dans le <head>, AVANT l'affichage de la page (fichier minuscule).
   - Ajoute la classe "js" : les animations ne s'activent que si le
     JavaScript fonctionne (sinon tout le contenu reste visible).
   - L'écran de chargement (logo LOOP) est géré par loader.js.
   ========================================================================== */
(function () {
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

})();
