/**
 * Constantes partagées, sans dépendance : le front les importe via
 * « @ecofi/shared/constantes » pour ne pas embarquer zod.
 */

/**
 * Zones économiques. Le type garde le nom « Region » (colonne `regions` de D1, filtres du fil) ;
 * l'interface dit « Zones ».
 */
export const REGIONS = [
  'zone-euro',
  'france',
  'allemagne',
  'royaume-uni-suisse',
  'etats-unis',
  'chine',
  'japon',
  'emergents',
  'monde',
] as const;
export type Region = (typeof REGIONS)[number];

export const THEMES_ECONOMIE = [
  'politique-monetaire',
  'inflation',
  'croissance',
  'emploi',
  'finances-publiques',
  'commerce',
  'energie-matieres',
  'industrie',
  'fiscalite',
  'immobilier',
] as const;

export const THEMES_FINANCE = [
  'actions',
  'taux-obligations',
  'credit',
  'change',
  'banques',
  'assurance',
  'gestion-actifs',
  'fusions-ipo',
  'resultats',
  'regulation',
  'crypto-mnbc',
] as const;

export const THEMES = [...THEMES_ECONOMIE, ...THEMES_FINANCE] as const;
export type Theme = (typeof THEMES)[number];

/** Les thèmes en deux familles, pour l'affichage (accueil, filtres du fil). */
export const FAMILLES_THEMES: { id: 'economie' | 'finance'; libelle: string; themes: readonly Theme[] }[] = [
  { id: 'economie', libelle: 'Économie', themes: THEMES_ECONOMIE },
  { id: 'finance', libelle: 'Finance', themes: THEMES_FINANCE },
];

export const TYPES_SOURCE = ['media', 'think-tank', 'institution', 'revue'] as const;

export const STATUTS_PIECE = ['idee', 'plan', 'redaction', 'publie'] as const;
export type StatutPiece = (typeof STATUTS_PIECE)[number];

/** Sorties de l'IA qu'on peut juger utiles ou inutiles (pour régler les prompts sur des preuves). */
export const TYPES_AVIS = ['briefing', 'atelier', 'essentiel', 'fond', 'precedents', 'hebdo'] as const;
export type TypeAvis = (typeof TYPES_AVIS)[number];
export const LIBELLES_TYPES_AVIS: Record<TypeAvis, string> = {
  briefing: 'Briefing',
  atelier: 'Atelier',
  essentiel: 'L’essentiel',
  fond: 'Le fond',
  precedents: 'Ça rappelle…',
  hebdo: 'La semaine',
};
export const MOTIFS_UTILE = ['angle-neuf', 'signal-faible', 'fait-reviser', 'bien-source'] as const;
export const MOTIFS_INUTILE = ['generique', 'deja-su', 'faux', 'mal-source', 'trop-long', 'hors-sujet'] as const;
export type MotifAvis = (typeof MOTIFS_UTILE)[number] | (typeof MOTIFS_INUTILE)[number];
export const LIBELLES_MOTIFS: Record<MotifAvis, string> = {
  'angle-neuf': 'Angle neuf',
  'signal-faible': 'Signal faible repéré',
  'fait-reviser': 'M’a fait réviser',
  'bien-source': 'Bien sourcé',
  generique: 'Générique',
  'deja-su': 'Déjà su',
  faux: 'Faux',
  'mal-source': 'Mal sourcé',
  'trop-long': 'Trop long',
  'hors-sujet': 'Hors sujet',
};

export const ACTIONS_ATELIER = ['plan', 'contradiction', 'angles', 'angles-morts', 'oublis', 'precedents'] as const;
export type ActionAtelier = (typeof ACTIONS_ATELIER)[number];

export const LIBELLES_REGIONS: Record<Region, string> = {
  'zone-euro': 'Zone euro',
  france: 'France',
  allemagne: 'Allemagne',
  'royaume-uni-suisse': 'Royaume-Uni & Suisse',
  'etats-unis': 'États-Unis',
  chine: 'Chine',
  japon: 'Japon',
  emergents: 'Émergents',
  monde: 'Monde & multilatéral',
};

export const LIBELLES_THEMES: Record<Theme, string> = {
  'politique-monetaire': 'Politique monétaire',
  inflation: 'Inflation',
  croissance: 'Croissance & conjoncture',
  emploi: 'Emploi & salaires',
  'finances-publiques': 'Finances publiques & dette souveraine',
  commerce: 'Commerce & droits de douane',
  'energie-matieres': 'Énergie & matières premières',
  industrie: 'Industrie & chaînes de valeur',
  fiscalite: 'Fiscalité',
  immobilier: 'Immobilier',
  actions: 'Marchés actions',
  'taux-obligations': 'Taux & obligations',
  credit: 'Crédit & dette privée',
  change: 'Change',
  banques: 'Banques & stabilité financière',
  assurance: 'Assurance',
  'gestion-actifs': 'Gestion d’actifs & private equity',
  'fusions-ipo': 'Fusions-acquisitions & introductions en bourse',
  resultats: 'Résultats d’entreprises',
  regulation: 'Régulation & supervision',
  'crypto-mnbc': 'Crypto-actifs & monnaies numériques de banque centrale',
};

export const LIBELLES_ACTIONS: Record<ActionAtelier, string> = {
  plan: 'Deux plans possibles',
  contradiction: 'Avocat du diable',
  angles: 'Angles peu traités',
  'angles-morts': 'Angles morts',
  oublis: 'Qu’est-ce que j’oublie ?',
  precedents: 'Précédents historiques',
};

/**
 * Grille d'analyse d'un dossier : les dimensions qu'une analyse complète ne doit pas oublier.
 * Sert au modèle d'état des lieux (écran Dossiers, MCP) et à l'action « Qu'est-ce que j'oublie ? ».
 */
export const GRILLE_ANALYSE = [
  { id: 'acteurs', libelle: 'Acteurs', question: 'Banques centrales, États, régulateurs, investisseurs, entreprises : objectif, contrainte, levier, fonction de réaction.' },
  { id: 'mecanismes', libelle: 'Mécanismes de transmission', question: 'Par quels canaux le choc passe (taux, crédit, change, prix d’actifs, anticipations, budget) et avec quel délai.' },
  { id: 'chiffres', libelle: 'Ordres de grandeur', question: 'Les chiffres qui comptent, leur tendance, leurs révisions ; ce qui est mesuré et ce qui ne l’est pas.' },
  { id: 'marches', libelle: 'Ce que les prix intègrent', question: 'Ce que les marchés semblent anticiper (courbe, spreads, change) et l’écart avec le scénario des institutions.' },
  { id: 'institutions', libelle: 'Institutions et règles', question: 'Mandats, règles budgétaires, cadre prudentiel, juridictions : ce qui contraint ou autorise.' },
  { id: 'politique', libelle: 'Économie politique', question: 'Élections, coalitions, opinion, intérêts organisés : ce qui limite les décideurs.' },
  { id: 'contagion', libelle: 'Contagion et liens', question: 'Effets de second tour, débordements entre pays, secteurs et classes d’actifs ; liens avec tes autres dossiers.' },
  { id: 'temps', libelle: 'Calendrier et temporalités', question: 'Échéances datées (réunions, publications, refinancements), tendances lourdes, ce qui est réversible ou non.' },
] as const;

/** Modèle proposé quand l'état des lieux d'un dossier est vide. */
export const MODELE_ETAT = `## Faits acquis
-

## Acteurs (objectif · contrainte · levier)
-

## Mécanismes en jeu
-

## Questions ouvertes
-
`;

/**
 * Version archivée (archive.today) d'un article payant : le dernier instantané. C'est un simple
 * lien que MOH ouvre lui-même : l'outil ne va jamais chercher ni ne stocke le texte (règles
 * « RSS seulement » et « jamais le texte intégral »). Seulement pour les sites où l'on a vu
 * l'article entier sur archive.ph ; ailleurs, aucun lien (undefined).
 */
export function lienArchive(url: string): string | undefined {
  let adresse: string;
  try {
    const u = new URL(url);
    if (!ARCHIVE_LISIBLE.has(u.hostname.replace(/^www\./, ''))) return undefined;
    // Les paramètres (?syn-… du FT) ne sont pas dans l'adresse archivée.
    u.search = '';
    u.hash = '';
    // Articles collectés avant le 17/11/2026 : l'URL gardée avait perdu son www et son slash
    // final, et archive.ph ne compare que des adresses exactes. On les rétablit.
    const hote = u.hostname.replace(/^www\./, '');
    if (u.hostname.split('.').length === 2 && !SANS_WWW.has(u.hostname)) u.hostname = `www.${u.hostname}`;
    if (AVEC_SLASH.has(hote) && !u.pathname.endsWith('/')) u.pathname += '/';
    adresse = u.toString();
  } catch {
    return undefined;
  }
  return `https://archive.ph/newest/${adresse}`;
}

/**
 * Sites dont archive.ph donne l'article entier (vérifié pour la veille géopolitique le 16/11/2026,
 * un article chacun ; à revérifier sur des articles économiques).
 */
const ARCHIVE_LISIBLE = new Set([
  'nytimes.com',
  'ft.com',
  'washingtonpost.com',
]);

/** Sites payants servis sans www. */
const SANS_WWW = new Set<string>();
/** Sites payants dont les articles finissent par un slash. */
const AVEC_SLASH = new Set(['washingtonpost.com']);
