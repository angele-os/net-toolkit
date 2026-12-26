// Les scènes qui suivent le défilement : la goutte qu'on traverse, le réseau qui se découpe,
// la feuille qui se soulève à la fin. Décor uniquement : aucune donnée, aucun calcul réseau.
import { auDefilement, borne, calme, lisse, ressort } from './mouvement.js';

const racine = document.documentElement;
const trouver = (id) => document.getElementById(id);

/* ==================== 1. La goutte et la phrase ==================== */

const entree = trouver('accueil');
const scene = trouver('scene');
const bas = trouver('scene-bas');
const lentille = trouver('lentille');
const phrase = trouver('manifeste');
// Vrai quand l'écran est rempli par le verre : la barre du haut passe alors en clair.
let dansLeVerre = false;

function animerAccueil() {
  // La phrase est découpée en mots : chacun s'éclaire à son tour. Un lecteur d'écran lit toujours une phrase normale.
  const mots = [];
  let total = 0;
  const texte = phrase.textContent;
  phrase.replaceChildren();
  texte.split(' ').forEach((mot, i) => {
    if (i > 0) phrase.append(' ');
    const span = document.createElement('span');
    span.textContent = mot;
    span.style.setProperty('--c', `${(100 / mot.length).toFixed(3)}%`);
    mots.push({ span, debut: total, long: mot.length, avant: '' });
    total += mot.length + 1;
    phrase.append(span);
  });

  const FRONT = 8; // largeur de la lumière, en lettres
  const COUVRE = 0.84; // part du trajet où la goutte remplit tout l'écran
  // Départ et arrivée en douceur, vitesse constante entre les deux.
  const allure = (p) => 0.55 * p + 0.45 * p * p * (3 - 2 * p);
  let nom, eclat, L, H, trajetZoom, trajetMots, dx, dy, K;
  let vu = window.scrollY;
  let cible = vu;
  let boucle = 0;
  let avant = 0;

  function mesurer() {
    // Le nom affiché : sur une ligne, ou sur deux si l'écran est étroit.
    const noms = [...document.querySelectorAll('.nom')];
    for (const n of noms) n.style.transform = '';
    nom = noms.find((n) => n.getClientRects().length > 0);
    eclat = nom.querySelector('.eclat');
    L = scene.clientWidth;
    H = scene.clientHeight;
    const r = nom.getBoundingClientRect();
    const s = scene.getBoundingClientRect();
    // Taille à l'écran d'une unité du dessin, puis centre de la goutte (écrit dans data-cx, data-cy).
    const u = r.width / nom.viewBox.baseVal.width;
    const ox = nom.dataset.cx * u;
    const oy = nom.dataset.cy * u;
    nom.style.transformOrigin = `${ox}px ${oy}px`;
    // Déplacement qui amène la goutte au centre de l'écran.
    dx = L / 2 - (r.left - s.left + ox);
    dy = H / 2 - (r.top - s.top + oy);
    // Agrandissement nécessaire pour que la goutte couvre l'écran jusque dans les coins.
    const couvrir = Math.hypot(L / 2 / (nom.dataset.rx * u), H / 2 / (nom.dataset.ry * u)) * 1.04;
    K = couvrir ** (1 / allure(COUVRE));
    const trajet = entree.offsetHeight - 2 * H;
    trajetZoom = (trajet * 85) / 150;
    trajetMots = trajet - trajetZoom;
  }

  function peindre(y) {
    const p = borne(y / trajetZoom, 0, 1);
    const q = lisse(0, 0.6, p);
    // K puissance p, et non K fois p : à l'œil, un zoom régulier multiplie, il n'ajoute pas.
    nom.style.transform = p > 0 ? `translate(${dx * q}px, ${dy * q}px) scale(${K ** allure(p)})` : '';

    // La ligne et les boutons s'effacent dès les premiers instants.
    const b = lisse(0, 0.17, p);
    bas.style.opacity = 1 - b;
    bas.style.transform = b > 0 ? `translateY(${b * 46}px) scale(${1 - b * 0.05})` : '';
    bas.style.pointerEvents = b > 0.6 ? 'none' : '';

    // L'intérieur du verre prend le relais, puis la phrase grandit depuis le fond.
    const f = lisse(COUVRE - 0.005, 0.97, p);
    lentille.style.opacity = f;
    nom.style.visibility = f === 1 ? 'hidden' : '';
    const a = lisse(0.8, 1, p);
    const sortie = borne((y - trajetZoom - trajetMots) / H, 0, 1);
    phrase.style.opacity = a * (1 - lisse(0.1, 0.75, sortie));
    phrase.style.transform = `translateY(${-sortie * H * 0.16}px) scale(${(0.72 + 0.28 * a) * (1 - 0.06 * sortie)})`;

    // La lumière avance dans la phrase, lettre après lettre.
    const front = borne((y - trajetZoom * 0.95) / (trajetMots * 0.92), 0, 1) * (total + FRONT);
    for (const mot of mots) {
      const v = borne(front - mot.debut, 0, mot.long + FRONT).toFixed(2);
      if (v !== mot.avant) {
        mot.avant = v;
        mot.span.style.setProperty('--f', v);
      }
    }
    dansLeVerre = p > COUVRE - 0.03;
    teinterBarre();
  }

  // Léger retard sur le défilement : la traversée reste fluide même avec une molette à crans.
  function pas(temps) {
    const dt = Math.min(temps - avant, 120);
    avant = temps;
    vu += (cible - vu) * (1 - Math.exp(-dt / 65));
    if (Math.abs(cible - vu) < 0.4) {
      vu = cible;
      boucle = 0;
    } else {
      boucle = window.requestAnimationFrame(pas);
    }
    peindre(vu);
  }

  mesurer();
  auDefilement((y, direct) => {
    cible = y;
    // Loin de l'accueil : rien à dessiner.
    if (y > entree.offsetHeight + H && vu > entree.offsetHeight) {
      vu = y;
      return;
    }
    if (direct) {
      window.cancelAnimationFrame(boucle);
      boucle = 0;
      vu = y;
      peindre(y);
    } else if (!boucle) {
      avant = window.performance.now();
      boucle = window.requestAnimationFrame(pas);
    }
  });

  const refaire = () => {
    mesurer();
    peindre(vu);
  };
  window.addEventListener('resize', refaire, { passive: true });
  document.fonts.ready.then(refaire);

  // Au clavier, atteindre un bouton effacé ramène en haut de page.
  bas.addEventListener('focusin', () => {
    if (window.scrollY > trajetZoom * 0.1) window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Le reflet de la goutte suit la souris.
  const lumiere = ressort([0, 0], 90, 13, ([x, y]) => {
    eclat.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  });
  scene.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && vu < H * 0.3) lumiere.vers([(e.clientX / L - 0.5) * 84, (e.clientY / H - 0.5) * 60]);
  }, { passive: true });
}

/* ==================== 2. Le réseau qui se découpe ==================== */

function animerDecoupe() {
  const section = trouver('decoupe');
  const tranches = [...trouver('tranches').children];
  const nomReseau = trouver('reseau-nom');
  // Une fente entre deux morceaux voisins. Chacune a son ressort : elle s'ouvre comme une matière souple.
  const fentes = tranches.slice(1).map((droite, i) => {
    const gauche = tranches[i];
    const derniere = i === tranches.length - 2;
    return ressort([0], 120, 15, ([v]) => {
      const o = Math.max(0, v).toFixed(3);
      gauche.style.setProperty('--d', o);
      gauche.style.setProperty('--t', borne(v, 0, 1).toFixed(3));
      droite.style.setProperty('--g', o);
      // Le dernier morceau n'a pas de fente à sa droite : il se colore en même temps que son voisin.
      if (derniere) droite.style.setProperty('--t', borne(v, 0, 1).toFixed(3));
      if (i === 0) nomReseau.style.opacity = borne(1 - v * 2, 0, 1).toFixed(3);
    }, 0.002);
  });
  const ouvertes = fentes.map(() => null);
  tranches[tranches.length - 1].style.setProperty('--t', '0');

  auDefilement((y, direct) => {
    const r = section.getBoundingClientRect();
    // 0 quand la scène se fige en haut de l'écran, 1 quand elle repart.
    const p = -r.top / (r.height - window.innerHeight);
    fentes.forEach((fente, i) => {
      const ouverte = p > 0.12 + i * 0.17;
      if (ouverte === ouvertes[i]) return;
      ouvertes[i] = ouverte;
      fente.vers([ouverte ? 1 : 0], { direct });
    });
  });
}

/* ==================== 3. La barre et la fin de page ==================== */

const barre = trouver('barre');
const feuille = trouver('feuille');
const fin = trouver('fin');
const finInterieur = trouver('fin-int');
const couleurNavigateur = document.querySelector('meta[name="theme-color"]');
let teinte = '';

// Texte clair ou foncé selon ce qui se trouve sous la barre. La barre du navigateur, sur téléphone, suit.
function teinterBarre() {
  const r = feuille.getBoundingClientRect();
  const surLaFin = r.bottom < 40;
  const sombre = surLaFin || (dansLeVerre && r.top > 40);
  barre.classList.toggle('est-sombre', sombre);
  const couleur = surLaFin ? '#014B3C' : sombre ? '#001711' : '#FFFFFF';
  if (couleur !== teinte) {
    teinte = couleur;
    couleurNavigateur.setAttribute('content', couleur);
  }
}

function mesurerRideau() {
  // L'effet n'a de sens que si la fin tient entière dans l'écran.
  racine.classList.toggle('rideau', !calme && fin.offsetHeight <= window.innerHeight + 1);
}

if (racine.classList.contains('anime')) {
  animerAccueil();
  animerDecoupe();
}
mesurerRideau();
window.addEventListener('resize', mesurerRideau, { passive: true });

auDefilement((y) => {
  barre.classList.toggle('est-decollee', y > 24);
  teinterBarre();
  if (!racine.classList.contains('rideau')) {
    finInterieur.style.transform = '';
    return;
  }
  // La feuille se soulève : la fin grandit de 93 à 100 % en remontant.
  const p = borne(1 - feuille.getBoundingClientRect().bottom / window.innerHeight, 0, 1);
  finInterieur.style.transform = p < 1 ? `translateY(${((1 - p) * 9).toFixed(2)}vh) scale(${(0.93 + 0.07 * p).toFixed(4)})` : '';
});

racine.dataset.pret = 'oui';
