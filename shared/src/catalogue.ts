/**
 * Catalogue de cibles : des sujets prêts à viser (banques centrales, institutions, pays, secteurs, opérations…).
 *
 * Sans dépendance : le front l'importe via « @ecofi/shared/catalogue ».
 *
 * Une cible vise soit une colonne du classement (régions, thèmes), soit des mots-clés cherchés
 * dans le titre et l'extrait (au moins un des mots). Mots-clés, syntaxe de la recherche :
 * - un mot seul est un préfixe (« sanction » attrape sanctions, sanctionné) ;
 * - entre guillemets, le mot exact (« "inde" » n'attrape pas « indépendance ») ;
 * - plusieurs mots = l'expression exacte (« droits de douane »).
 * Accents indifférents. Toujours FR + EN : la moitié des sources est anglophone.
 */
import { LIBELLES_REGIONS, LIBELLES_THEMES, REGIONS, THEMES } from './constantes.ts';
import { replierAccents } from './texte.ts';

export const FAMILLES = [
  { id: 'fronts', libelle: 'Grands dossiers en cours' },
  { id: 'regions', libelle: 'Zones' },
  { id: 'banques-centrales', libelle: 'Banques centrales' },
  { id: 'institutions', libelle: 'Institutions & régulateurs' },
  { id: 'pays', libelle: 'Pays' },
  { id: 'secteurs', libelle: 'Secteurs' },
  { id: 'operations', libelle: 'Opérations & événements de crédit' },
  { id: 'themes', libelle: 'Thèmes du classement' },
  { id: 'perso', libelle: 'Mes cibles' },
] as const;
export type Famille = (typeof FAMILLES)[number]['id'];

export interface Cible {
  id: string;
  famille: Famille;
  libelle: string;
  /** Au moins un de ces mots-clés (titre + extrait). */
  mots?: string[];
  /** Ou une zone / un thème du classement. */
  region?: string;
  theme?: string;
  /** Grands dossiers : depuis quand le dossier dure (affiché tel quel, ex. « juillet 2022 »). */
  depuis?: string;
}

const m = (famille: Famille, id: string, libelle: string, mots: string[]): Cible => ({ id, famille, libelle, mots });

/**
 * Grands dossiers en cours : les cycles et les crises qui structurent l'économie et la finance.
 * Mots-clés précis (institutions, instruments, acteurs), pas de termes génériques seuls.
 * Liste proposée par Claude le 22/11/2026, à tenir à jour à la main.
 */
const f = (id: string, libelle: string, depuis: string, mots: string[]): Cible => ({ id, famille: 'fronts', libelle, depuis, mots });

export const FRONTS: Cible[] = [
  f('f-taux', 'Cycle de taux de la Fed et de la BCE', 'juillet 2022', ['taux directeur', 'taux directeurs', 'policy rate', 'baisse des taux', 'hausse des taux', 'rate cut', 'rate cuts', 'rate hike', '"fomc"', 'conseil des gouverneurs', 'governing council']),
  f('f-dette-france', 'Dette et budget de la France', 'juin 2024', ['dette francaise', 'dette de la france', 'french debt', 'deficit public', 'deficit de la france', 'french deficit', 'french budget', 'budget de la france', 'loi de finances', '"plf"', '"oat"', 'note de la france', 'france s credit rating', 'agence france tresor']),
  f('f-tarifs', 'Droits de douane américains', 'février 2025', ['droits de douane', 'tariff', 'guerre commerciale', 'trade war', 'section 232', '"ieepa"', 'trade deal', 'accord commercial']),
  f('f-chine', 'Chine : déflation, immobilier, surcapacités', 'août 2021', ['economie chinoise', 'chinese economy', 'china s economy', 'immobilier chinois', 'china property', 'evergrande', 'country garden', 'deflation en chine', 'china deflation', 'surcapacite', 'overcapacity', '"pboc"', 'banque populaire de chine', '"yuan"', '"renminbi"', 'exportations chinoises', 'chinese exports', 'china s exports', 'excedent commercial chinois', 'china s trade surplus', 'croissance chinoise', 'china s growth', 'china gdp']),
  f('f-credit-prive', 'Crédit privé et finance non bancaire', 'mars 2023', ['private credit', 'credit prive', 'dette privee', 'private debt', 'direct lending', 'shadow banking', 'non-bank', '"nbfi"', 'leveraged loan', 'pret a effet de levier', 'finance non bancaire']),
  f('f-ia', 'IA : investissements et valorisations', 'novembre 2022', ['data center', 'centre de donnees', 'centres de donnees', 'hyperscaler', 'bulle de l ia', 'ai bubble', 'ai spending', 'ai capex', 'ai investment', 'investissements dans l ia', 'ai valuation', 'valorisation de l ia', 'ai infrastructure', 'infrastructures d ia']),
  f('f-japon', 'Japon : sortie des taux bas', 'mars 2024', ['"boj"', 'bank of japan', 'banque du japon', '"ueda"', '"jgb"', '"jgbs"', '"yen"', 'carry trade']),
  f('f-energie', 'Pétrole et gaz', 'février 2022', ['petrole', '"oil"', '"brent"', '"wti"', '"opep"', '"opec"', '"gnl"', '"lng"', 'prix du gaz', 'gas price', 'gas prices', '"ttf"']),
  f('f-fed', 'Indépendance de la Fed', 'janvier 2025', ['independance de la fed', 'fed independence', 'fed s independence', 'central bank independence', 'independance des banques centrales', 'fed chair', 'president de la fed', 'presidente de la fed', 'gouverneur de la fed', 'fed governor', 'lisa cook']),
];

export const CATALOGUE: Cible[] = [
  ...FRONTS,
  ...REGIONS.map((r) => ({ id: `r-${r}`, famille: 'regions' as const, libelle: LIBELLES_REGIONS[r], region: r })),

  m('banques-centrales', 'bce', 'BCE', ['"bce"', '"ecb"', 'banque centrale europeenne', 'european central bank', 'lagarde', 'schnabel', 'philip lane']),
  m('banques-centrales', 'fed', 'Réserve fédérale', ['"fed"', 'federal reserve', 'reserve federale', '"fomc"', 'powell']),
  m('banques-centrales', 'boe', 'Banque d’Angleterre', ['bank of england', 'banque d angleterre', '"boe"', 'andrew bailey']),
  m('banques-centrales', 'boj', 'Banque du Japon', ['bank of japan', 'banque du japon', '"boj"', '"ueda"']),
  m('banques-centrales', 'bns', 'Banque nationale suisse', ['banque nationale suisse', 'swiss national bank', '"bns"', '"snb"']),
  m('banques-centrales', 'pboc', 'Banque populaire de Chine', ['banque populaire de chine', 'people s bank of china', '"pboc"']),
  m('banques-centrales', 'bdf', 'Banque de France', ['banque de france', 'bank of france', 'villeroy']),

  m('institutions', 'fmi', 'FMI', ['"fmi"', '"imf"', 'fonds monetaire international', 'international monetary fund', 'georgieva']),
  m('institutions', 'ocde', 'OCDE', ['"ocde"', '"oecd"']),
  m('institutions', 'bri', 'BRI & Comité de Bâle', ['"bri"', 'bank for international settlements', 'banque des reglements internationaux', 'comite de bale', 'basel committee', 'bale iii', 'basel iii']),
  m('institutions', 'fsb', 'Conseil de stabilité financière', ['"fsb"', 'financial stability board', 'conseil de stabilite financiere']),
  m('institutions', 'banque-mondiale', 'Banque mondiale', ['banque mondiale', 'world bank']),
  m('institutions', 'regulateurs-ue', 'Régulateurs européens (ESMA, EBA, EIOPA)', ['"esma"', '"eba"', '"eiopa"', 'autorite bancaire europeenne', 'european banking authority']),
  m('institutions', 'regulateurs-fr', 'AMF & ACPR', ['"amf"', 'autorite des marches financiers', '"acpr"', 'autorite de controle prudentiel']),
  m('institutions', 'sec', 'SEC & CFTC', ['"sec"', 'securities and exchange commission', '"cftc"']),
  m('institutions', 'statistiques', 'INSEE & Eurostat', ['"insee"', 'eurostat']),

  m('pays', 'italie', 'Italie', ['italie', 'italy', 'italien', 'italian', '"btp"', 'meloni']),
  m('pays', 'espagne', 'Espagne', ['espagne', 'spain', 'espagnol', 'spanish']),
  m('pays', 'inde', 'Inde', ['"inde"', '"india"', 'indien', 'indian', 'reserve bank of india', '"rbi"', 'roupie', 'rupee']),
  m('pays', 'bresil', 'Brésil', ['bresil', 'brazil', 'bresilien', 'brazilian', 'lula', 'real bresilien']),
  m('pays', 'turquie', 'Turquie', ['turquie', 'turkey', 'turkiye', 'turkish', 'livre turque', '"lira"']),
  m('pays', 'golfe', 'Monarchies du Golfe', ['arabie saoudite', 'saudi', 'emirats', 'emirati', '"uae"', 'qatar', 'koweit', 'kuwait', 'fonds souverain', 'sovereign wealth fund']),
  m('pays', 'argentine', 'Argentine', ['argentin', 'milei', 'buenos aires']),
  m('pays', 'asie-tech', 'Corée du Sud & Taïwan', ['coree du sud', 'south korea', 'taiwan', 'tsmc', 'samsung']),
  m('pays', 'russie', 'Russie : économie et sanctions', ['russie', 'russia', 'russian economy', 'economie russe', 'sanctions contre la russie', 'avoirs russes', 'russian assets']),
  m('pays', 'amerique-nord', 'Canada & Mexique', ['canada', 'canadian', 'canadien', 'mexique', 'mexico', 'mexican', 'mexicain', 'usmca', 'aceum']),

  m('secteurs', 'banques-fr', 'Banques françaises', ['bnp paribas', 'societe generale', 'credit agricole', '"bpce"', 'credit mutuel', 'la banque postale']),
  m('secteurs', 'banques-us', 'Grandes banques américaines', ['jpmorgan', 'goldman sachs', 'morgan stanley', 'citigroup', 'bank of america', 'wells fargo']),
  m('secteurs', 'majors', 'Majors pétrolières', ['totalenergies', 'exxon', 'chevron', 'shell', '"bp"', 'aramco']),
  m('secteurs', 'luxe', 'Luxe', ['luxe', 'luxury', '"lvmh"', 'hermes', 'kering', 'chanel', 'richemont']),
  m('secteurs', 'automobile', 'Automobile', ['automobile', 'automaker', 'carmaker', 'stellantis', 'renault', 'volkswagen', 'tesla', '"byd"', 'toyota']),
  m('secteurs', 'semi', 'Semi-conducteurs', ['semi-conducteur', 'semiconductor', 'chipmaker', 'nvidia', 'tsmc', 'asml', 'intel']),
  m('secteurs', 'big-tech', 'Grandes technologiques américaines', ['microsoft', '"apple"', 'alphabet', 'google', '"amazon"', '"meta"', 'nvidia', 'magnificent seven', 'sept magnifiques']),
  m('secteurs', 'defense', 'Industrie de défense', ['industrie de defense', 'defense industry', 'rheinmetall', 'thales', 'dassault', 'safran', 'lockheed', 'rearmement', 'rearmament']),
  m('secteurs', 'assureurs', 'Assureurs', ['"axa"', 'allianz', 'generali', 'swiss re', 'munich re', '"scor"']),

  m('operations', 'ipo', 'Introductions en bourse', ['introduction en bourse', 'introductions en bourse', '"ipo"', '"ipos"', 'mise en bourse', 'listing']),
  m('operations', 'fusions', 'Fusions-acquisitions', ['fusion', 'merger', 'acquisition', 'takeover', '"opa"', 'offre publique', 'tender offer']),
  m('operations', 'private-equity', 'Private equity', ['private equity', 'capital-investissement', 'capital investissement', '"lbo"', 'buyout', 'kkr', 'blackstone', 'apollo', 'carlyle', 'ardian']),
  m('operations', 'defauts', 'Défauts & restructurations', ['defaut de paiement', 'default', 'faillite', 'bankruptcy', 'chapter 11', 'redressement judiciaire', 'restructuration de dette', 'debt restructuring', 'insolvency']),
  m('operations', 'notations', 'Notations souveraines', ['note souveraine', 'notation souveraine', 'sovereign rating', 'credit rating', 'moody s', 'fitch', 's p global', 'standard poor s', 'degrade la note', 'downgrade']),
  m('operations', 'or', 'Or', ['"gold"', 'cours de l or', 'prix de l or', 'gold price']),
  m('operations', 'stablecoins', 'Stablecoins & euro numérique', ['stablecoin', 'tether', '"usdc"', 'euro numerique', 'digital euro', '"cbdc"', 'genius act']),

  ...THEMES.map((t) => ({ id: `t-${t}`, famille: 'themes' as const, libelle: LIBELLES_THEMES[t], theme: t })),
];

/** Filtres d'API d'une sélection : OU dans une même famille, ET entre familles. */
export function filtresSelection(cibles: Cible[]): { regions: string[]; themes: string[]; mots: string[][] } {
  const regions = cibles.flatMap((c) => (c.region ? [c.region] : []));
  const themes = cibles.flatMap((c) => (c.theme ? [c.theme] : []));
  const parFamille = new Map<string, string[]>();
  for (const c of cibles) {
    if (!c.mots?.length) continue;
    parFamille.set(c.famille, [...(parFamille.get(c.famille) ?? []), ...c.mots]);
  }
  return { regions, themes, mots: [...parFamille.values()] };
}

const jetons = (texte: string) => replierAccents(texte).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/**
 * Le texte contient-il au moins un des mots-clés ? Même règle que la recherche plein texte
 * du Worker : un mot seul est un préfixe, entre guillemets ou à plusieurs mots il est exact.
 */
export function correspondMots(texte: string, mots: string[]): boolean {
  const t = jetons(texte);
  return mots.some((m) => {
    const exact = m.includes('"') || m.trim().includes(' ');
    const cherche = jetons(m.replace(/"/g, ''));
    if (cherche.length === 0) return false;
    for (let i = 0; i + cherche.length <= t.length; i++) {
      const ok = cherche.every((x, k) => {
        const mot = t[i + k] as string;
        return k === cherche.length - 1 && !exact ? mot.startsWith(x) : mot === x;
      });
      if (ok) return true;
    }
    return false;
  });
}

/**
 * Grands dossiers dont parle un sujet : un titre suffit ; dans les extraits, il en faut deux
 * (un mot en passant ne fait pas le sujet).
 */
export function frontsDe(titres: string[], resumes: string[] = [], fronts: Cible[] = FRONTS): Cible[] {
  return fronts.filter((f) => {
    const mots = f.mots ?? [];
    return titres.some((t) => correspondMots(t, mots)) || resumes.filter((r) => correspondMots(r, mots)).length >= 2;
  });
}

export const frontParId = (id: string): Cible | undefined => FRONTS.find((f) => f.id === id);

/**
 * Âge (jours) au-delà duquel « Le fond » d'un grand dossier est refait d'office. Étalé pour que les
 * fiches ne se refassent pas toutes le même jour : 13 jours pour les deux premiers grands dossiers,
 * 14 pour les deux suivants… 18 pour les 11ᵉ et 12ᵉ, puis la boucle reprend à 13 (ordre de FRONTS).
 * Avec les 9 grands dossiers du 05/12/2026 : de 13 (cycle de taux) à 17 jours (Fed).
 */
export function joursFraicheurFond(id: string): number {
  const rang = Math.max(FRONTS.findIndex((f) => f.id === id), 0);
  return 13 + Math.floor((rang % 12) / 2);
}
