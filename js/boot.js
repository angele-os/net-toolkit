// Exécuté dans le <head>, avant le premier affichage : si les animations sont permises, ajoute la classe
// « anime » (voir style.css). Sans script, ou si scene.js ne se charge pas, la page reste complète et lisible.
(function () {
  'use strict';
  const racine = document.documentElement;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) racine.classList.add('anime');
  window.addEventListener('load', function () {
    // data-pret est posé par scene.js à la fin de son travail.
    if (!racine.dataset.pret) racine.classList.remove('anime');
  });
})();
