/**
 * Communiqués de politique monétaire (BCE, Fed) : où les trouver, comment en tirer les
 * paragraphes, et ce qui a changé de l'un au suivant (ajouts et suppressions, mot à mot).
 *
 * Les textes sont lus à la demande sur le site de la banque par le Worker et gardés dans le cache
 * de Cloudflare : rien n'entre dans D1. Sans zod : le front importe ce fichier par
 * `@ecofi/shared/communiques`.
 */

export type BanqueCommunique = 'bce' | 'fed';
export type LangueCommunique = 'fr' | 'en';

export interface InfoBanqueCommunique {
  id: BanqueCommunique;
  sigle: string;
  nom: string;
  /** Langues publiées ; la première est celle qui fait foi. */
  langues: LangueCommunique[];
  /** Page publique qui liste les communiqués. */
  page: string;
}

export const BANQUES_COMMUNIQUES: InfoBanqueCommunique[] = [
  {
    id: 'bce',
    sigle: 'BCE',
    nom: 'Banque centrale européenne',
    langues: ['en', 'fr'],
    page: 'https://www.ecb.europa.eu/press/govcdec/mopo/html/index.en.html',
  },
  {
    id: 'fed',
    sigle: 'Fed',
    nom: 'Réserve fédérale (FOMC)',
    langues: ['en'],
    page: 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm',
  },
];

export const banqueCommunique = (id: string) => BANQUES_COMMUNIQUES.find((b) => b.id === id);

/** Un communiqué de la liste : identifiant stable (tiré de l'adresse) et date de la décision. */
export interface EntreeCommunique {
  id: string;
  date: string;
}

export interface Paragraphe {
  /** Intertitre (BCE : « Taux d'intérêt directeurs de la BCE »…). */
  titre?: boolean;
  texte: string;
}

export interface Communique {
  banque: BanqueCommunique;
  id: string;
  date: string;
  langue: LangueCommunique;
  url: string;
  paragraphes: Paragraphe[];
}

const ID_VALIDE: Record<BanqueCommunique, RegExp> = {
  fed: /^\d{8}$/,
  bce: /^\d{6}~[0-9a-f]{6,16}$/,
};

export const idCommuniqueValide = (banque: BanqueCommunique, id: string) => ID_VALIDE[banque].test(id);

/** Adresse du communiqué sur le site de la banque. L'identifiant doit être valide. */
export function urlCommunique(banque: BanqueCommunique, id: string, langue: LangueCommunique = 'en'): string {
  if (!idCommuniqueValide(banque, id)) throw new Error(`identifiant de communiqué invalide : ${id}`);
  if (banque === 'fed') return `https://www.federalreserve.gov/newsevents/pressreleases/monetary${id}a.htm`;
  return `https://www.ecb.europa.eu/press/pr/date/20${id.slice(0, 2)}/html/ecb.mp${id}.${langue}.html`;
}

/** Pages de liste à lire : la Fed tient tout sur une page ; la BCE, une page par année. */
export function urlListeCommuniques(banque: BanqueCommunique, annee: number): string {
  if (banque === 'fed') return 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm';
  return `https://www.ecb.europa.eu/press/govcdec/mopo/${annee}/html/index_include.en.html`;
}

const triDecroissant = (entrees: EntreeCommunique[]) => {
  const vus = new Map<string, EntreeCommunique>();
  for (const e of entrees) vus.set(e.id, e);
  return [...vus.values()].sort((a, b) => b.date.localeCompare(a.date));
};

/**
 * Liste de la Fed (calendrier du FOMC) : seuls les liens HTML précédés de « Statement: ».
 * Les autres communiqués (stratégie de long terme, réunions exceptionnelles sans décision) sont ignorés.
 */
export function lireListeFed(html: string): EntreeCommunique[] {
  const entrees: EntreeCommunique[] = [];
  for (const m of html.matchAll(/<strong>\s*Statement:\s*<\/strong>[\s\S]{0,400}?href="\/newsevents\/pressreleases\/monetary(\d{8})a\.htm"/g)) {
    const id = m[1]!;
    entrees.push({ id, date: `${id.slice(0, 4)}-${id.slice(4, 6)}-${id.slice(6, 8)}` });
  }
  return triDecroissant(entrees);
}

/** Liste de la BCE (décisions de politique monétaire d'une année) : les liens `ecb.mpAAMMJJ~…`. */
export function lireListeBce(html: string): EntreeCommunique[] {
  const entrees: EntreeCommunique[] = [];
  for (const m of html.matchAll(/\/press\/pr\/date\/\d{4}\/html\/ecb\.mp(\d{6})~([0-9a-f]{6,16})\.[a-z]{2}\.html/g)) {
    const aammjj = m[1]!;
    entrees.push({ id: `${aammjj}~${m[2]}`, date: `20${aammjj.slice(0, 2)}-${aammjj.slice(2, 4)}-${aammjj.slice(4, 6)}` });
  }
  return triDecroissant(entrees);
}

const ENTITES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  laquo: '«',
  raquo: '»',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  euro: '€',
  eacute: 'é',
  egrave: 'è',
  ecirc: 'ê',
  agrave: 'à',
  acirc: 'â',
  ccedil: 'ç',
  ocirc: 'ô',
  ucirc: 'û',
  ugrave: 'ù',
  icirc: 'î',
  iuml: 'ï',
  Eacute: 'É',
  Ecirc: 'Ê',
};

/** Texte d'un fragment HTML : balises retirées, entités décodées, espaces resserrées. */
export function texteHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (tout, nom: string) => {
      if (nom[0] === '#') {
        const code = nom[1] === 'x' || nom[1] === 'X' ? parseInt(nom.slice(2), 16) : parseInt(nom.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : tout;
      }
      return ENTITES[nom] ?? tout;
    })
    .replace(/[ \t\r\n]+/g, ' ')
    .trim();
}

/** Blocs <p> et <h2>-<h4> d'un fragment, dans l'ordre. Les blocs qui portent une classe (date, heure) sont ignorés. */
function blocs(html: string): Paragraphe[] {
  const sortie: Paragraphe[] = [];
  for (const m of html.matchAll(/<(p|h[2-4])(\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    if (m[2] && /\bclass=/i.test(m[2])) continue;
    const texte = texteHtml(m[3]!).replace(/ /g, ' ').trim();
    if (!texte || /^\*+$/.test(texte)) continue;
    sortie.push(m[1]!.toLowerCase() === 'p' ? { texte } : { titre: true, texte });
  }
  return sortie;
}

/** Corps d'un communiqué du FOMC : de la première ligne jusqu'au contact presse (exclu). */
export function extraireFed(html: string): Paragraphe[] {
  const debut = html.indexOf('id="article"');
  if (debut < 0) return [];
  // Le bloc du texte, pas celui de l'en-tête (« heading col-xs-12… », où le <p> de l'heure n'est pas toujours fermé).
  const corps = html.indexOf('<div class="col-xs-12 col-sm-8 col-md-8">', debut);
  if (corps < 0) return [];
  const sortie: Paragraphe[] = [];
  for (const p of blocs(html.slice(corps))) {
    if (/^For media inquiries|^Implementation Note issued|^Last Update:/i.test(p.texte)) break;
    sortie.push(p);
  }
  return sortie;
}

/** Corps d'un communiqué de la BCE : la première section de <main>, date exclue. */
export function extraireBce(html: string): Paragraphe[] {
  const main = html.search(/<main[\s>]/);
  if (main < 0) return [];
  const debut = html.indexOf('<div class="section">', main);
  if (debut < 0) return [];
  const fin = html.indexOf('</div>', debut);
  return blocs(html.slice(debut, fin < 0 ? undefined : fin));
}

export const extraireCommunique = (banque: BanqueCommunique, html: string) => (banque === 'fed' ? extraireFed(html) : extraireBce(html));

// ── Comparaison ───────────────────────────────────────────────────────

export type SorteMorceau = 'egal' | 'ajout' | 'retrait';
export interface Morceau {
  sorte: SorteMorceau;
  /** Mots séparés par une espace. Le rendu met une espace entre deux morceaux. */
  texte: string;
}

export type SorteParagraphe = 'egal' | 'modifie' | 'ajout' | 'retrait';
export interface ParagrapheCompare {
  sorte: SorteParagraphe;
  titre: boolean;
  morceaux: Morceau[];
}

export interface Comparaison {
  paragraphes: ParagrapheCompare[];
  bilan: { modifies: number; ajoutes: number; retires: number; motsAjoutes: number; motsRetires: number };
}

const mots = (texte: string) => texte.split(/\s+/).filter(Boolean);

/** Table de la plus longue sous-suite commune, lue ensuite à l'endroit. */
function tableLcs<T>(a: T[], b: T[], egal: (x: T, y: T) => boolean): Uint32Array {
  const largeur = b.length + 1;
  const t = new Uint32Array((a.length + 1) * largeur);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      t[i * largeur + j] = egal(a[i]!, b[j]!) ? t[(i + 1) * largeur + j + 1]! + 1 : Math.max(t[(i + 1) * largeur + j]!, t[i * largeur + j + 1]!);
  return t;
}

/** Au plus autant de mots communs entre deux changements : ils sont fondus dans le changement. */
const PONT_MAX = 2;

/**
 * Lisibilité : deux changements séparés par un ou deux mots communs (« to », « the ») forment un
 * seul bloc, tout l'ancien barré puis tout le nouveau. Sans cela, un paragraphe réécrit devient
 * une mosaïque de mots accrochés aux petits mots qui se répètent.
 */
function fondre(morceaux: Morceau[]): Morceau[] {
  const sortie: Morceau[] = [];
  let i = 0;
  while (i < morceaux.length) {
    if (morceaux[i]!.sorte === 'egal') {
      sortie.push(morceaux[i]!);
      i++;
      continue;
    }
    // Bloc de changements : on avance tant que les ponts communs sont courts et suivis d'un changement.
    let fin = i;
    for (;;) {
      const pont = morceaux[fin + 1];
      const apres = morceaux[fin + 2];
      if (pont?.sorte === 'egal' && apres && apres.sorte !== 'egal' && mots(pont.texte).length <= PONT_MAX) fin += 2;
      else if (pont && pont.sorte !== 'egal') fin += 1;
      else break;
    }
    const retire: string[] = [];
    const ajoute: string[] = [];
    for (const m of morceaux.slice(i, fin + 1)) {
      if (m.sorte !== 'ajout') retire.push(m.texte);
      if (m.sorte !== 'retrait') ajoute.push(m.texte);
    }
    if (retire.length) sortie.push({ sorte: 'retrait', texte: retire.join(' ') });
    if (ajoute.length) sortie.push({ sorte: 'ajout', texte: ajoute.join(' ') });
    i = fin + 1;
  }
  return sortie;
}

/** Différence mot à mot entre deux textes ; les changements proches sont regroupés (voir `fondre`). */
export function comparerTextes(ancien: string, nouveau: string): Morceau[] {
  return fondre(diffMots(ancien, nouveau));
}

function diffMots(ancien: string, nouveau: string): Morceau[] {
  const a = mots(ancien);
  const b = mots(nouveau);
  const t = tableLcs(a, b, (x, y) => x === y);
  const largeur = b.length + 1;
  const sortie: Morceau[] = [];
  const pousser = (sorte: SorteMorceau, mot: string) => {
    const dernier = sortie.at(-1);
    if (dernier?.sorte === sorte) dernier.texte += ` ${mot}`;
    else sortie.push({ sorte, texte: mot });
  };
  let i = 0;
  let j = 0;
  // Les retraits avant les ajouts, à égalité : « ancien » barré, puis « nouveau ».
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      pousser('egal', a[i]!);
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && t[(i + 1) * largeur + j]! >= t[i * largeur + j + 1]!)) {
      pousser('retrait', a[i]!);
      i++;
    } else {
      pousser('ajout', b[j]!);
      j++;
    }
  }
  return sortie;
}

/** Part des mots communs (coefficient de Dice sur les ensembles de mots). */
export function ressemblance(a: string, b: string): number {
  const ea = new Set(mots(a.toLowerCase()));
  const eb = new Set(mots(b.toLowerCase()));
  if (ea.size === 0 && eb.size === 0) return 1;
  let communs = 0;
  for (const m of ea) if (eb.has(m)) communs++;
  return (2 * communs) / (ea.size + eb.size);
}

/** En dessous, deux paragraphes sont tenus pour différents : l'un est retiré, l'autre ajouté. */
const SEUIL_RESSEMBLANCE = 0.4;

/**
 * Aligne les paragraphes inchangés (plus longue sous-suite commune), puis, entre deux ancres,
 * apparie les paragraphes qui se ressemblent assez (dans l'ordre, au meilleur total) et les
 * compare mot à mot. Les autres sont des ajouts ou des retraits.
 */
export function comparerCommuniques(ancien: Paragraphe[], nouveau: Paragraphe[]): Comparaison {
  const paragraphes: ParagrapheCompare[] = [];
  const t = tableLcs(ancien, nouveau, (x, y) => x.texte === y.texte);
  const largeur = nouveau.length + 1;

  const traiterTrou = (a: Paragraphe[], b: Paragraphe[]) => {
    // Appariement ordonné qui maximise la somme des ressemblances au-dessus du seuil.
    const n = a.length;
    const m = b.length;
    const score = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    const sim = a.map((x) => b.map((y) => ressemblance(x.texte, y.texte)));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--) {
        const s = sim[i]![j]!;
        score[i]![j] = Math.max(score[i + 1]![j]!, score[i]![j + 1]!, s >= SEUIL_RESSEMBLANCE ? s + score[i + 1]![j + 1]! : -1);
      }
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      const s = i < n && j < m ? sim[i]![j]! : 0;
      if (i < n && j < m && s >= SEUIL_RESSEMBLANCE && score[i]![j] === s + score[i + 1]![j + 1]!) {
        paragraphes.push({ sorte: 'modifie', titre: !!(a[i]!.titre || b[j]!.titre), morceaux: comparerTextes(a[i]!.texte, b[j]!.texte) });
        i++;
        j++;
      } else if (j >= m || (i < n && score[i]![j] === score[i + 1]![j]!)) {
        paragraphes.push({ sorte: 'retrait', titre: !!a[i]!.titre, morceaux: [{ sorte: 'retrait', texte: mots(a[i]!.texte).join(' ') }] });
        i++;
      } else {
        paragraphes.push({ sorte: 'ajout', titre: !!b[j]!.titre, morceaux: [{ sorte: 'ajout', texte: mots(b[j]!.texte).join(' ') }] });
        j++;
      }
    }
  };

  let i = 0;
  let j = 0;
  let trouA: Paragraphe[] = [];
  let trouB: Paragraphe[] = [];
  while (i < ancien.length || j < nouveau.length) {
    if (i < ancien.length && j < nouveau.length && ancien[i]!.texte === nouveau[j]!.texte) {
      traiterTrou(trouA, trouB);
      trouA = [];
      trouB = [];
      paragraphes.push({ sorte: 'egal', titre: !!nouveau[j]!.titre, morceaux: [{ sorte: 'egal', texte: mots(nouveau[j]!.texte).join(' ') }] });
      i++;
      j++;
    } else if (j >= nouveau.length || (i < ancien.length && t[(i + 1) * largeur + j]! >= t[i * largeur + j + 1]!)) {
      trouA.push(ancien[i]!);
      i++;
    } else {
      trouB.push(nouveau[j]!);
      j++;
    }
  }
  traiterTrou(trouA, trouB);

  const bilan = { modifies: 0, ajoutes: 0, retires: 0, motsAjoutes: 0, motsRetires: 0 };
  for (const p of paragraphes) {
    if (p.sorte === 'modifie') bilan.modifies++;
    else if (p.sorte === 'ajout') bilan.ajoutes++;
    else if (p.sorte === 'retrait') bilan.retires++;
    for (const m of p.morceaux) {
      if (m.sorte === 'ajout') bilan.motsAjoutes += mots(m.texte).length;
      else if (m.sorte === 'retrait') bilan.motsRetires += mots(m.texte).length;
    }
  }
  return { paragraphes, bilan };
}
