// Outils d'animation partagés par scene.js et commandes.js. Aucun calcul réseau ici.

// Vrai si le système demande « moins de mouvement » : les ressorts vont alors droit au but.
export const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Garde x entre a et b.
export const borne = (x, a, b) => Math.min(b, Math.max(a, x));

// Passe en douceur de 0 à 1 quand x va de a à b (départ et arrivée ralentis).
export function lisse(a, b, x) {
  const t = borne((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/* Toutes les réactions au défilement passent ici : une seule fois par image affichée. */
const suivis = [];
let prevu = false;

function prevenir(direct) {
  prevu = false;
  for (const f of suivis) f(window.scrollY, direct === true);
}

export function auDefilement(f) {
  suivis.push(f);
  f(window.scrollY, true);
}

// À appeler après un saut : tout se met en place d'un coup, sans animation.
export const toutPlacer = () => prevenir(true);

function programmer() {
  if (prevu) return;
  prevu = true;
  window.requestAnimationFrame(() => prevenir(false));
}

window.addEventListener('scroll', programmer, { passive: true });
window.addEventListener('resize', programmer, { passive: true });

/**
 * Ressort amorti sur plusieurs valeurs à la fois, comme un poids au bout d'un élastique.
 * @param {number[]} depart   valeurs de départ
 * @param {number} raideur    force de rappel : plus elle est grande, plus c'est rapide
 * @param {number} amorti     freinage : plus il est petit, plus ça rebondit
 * @param {(valeurs: number[]) => void} rendre  appelée à chaque image avec les valeurs du moment
 */
export function ressort(depart, raideur, amorti, rendre, seuil = 0.05) {
  let x = [...depart];
  let cible = [...depart];
  let raideurs = x.map(() => raideur);
  const vitesse = x.map(() => 0);
  let boucle = 0;
  let avant = 0;

  function pas(temps) {
    // Petits pas de 11 ms au plus : même mouvement sur un écran à 60 ou à 120 images par seconde.
    const ecoule = borne((temps - avant) / 1000, 0.001, 0.1);
    const etapes = Math.ceil(ecoule / 0.011);
    const dt = ecoule / etapes;
    avant = temps;
    for (let n = 0; n < etapes; n++) {
      for (let i = 0; i < x.length; i++) {
        vitesse[i] += ((cible[i] - x[i]) * raideurs[i] - vitesse[i] * amorti) * dt;
        x[i] += vitesse[i] * dt;
      }
    }
    const repos = x.every((v, i) => Math.abs(cible[i] - v) < seuil && Math.abs(vitesse[i]) < seuil * 20);
    if (repos) x = [...cible];
    rendre(x);
    boucle = repos ? 0 : window.requestAnimationFrame(pas);
  }

  return {
    vers(nouvelle, { direct = false, raideurs: autres } = {}) {
      cible = [...nouvelle];
      if (autres) raideurs = autres;
      if (calme || direct) {
        window.cancelAnimationFrame(boucle);
        boucle = 0;
        x = [...cible];
        vitesse.fill(0);
        rendre(x);
      } else if (!boucle) {
        avant = window.performance.now();
        boucle = window.requestAnimationFrame(pas);
      }
    },
  };
}
