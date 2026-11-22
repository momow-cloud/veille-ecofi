/**
 * Classement des articles par région et par thème, par mots-clés (FR + EN).
 *
 * Pas d'IA ici, volontairement : c'est gratuit, instantané, prévisible et ça ne
 * consomme pas le quota Gemini. Pour affiner, ajoute des mots-clés ci-dessous.
 *
 * Règles d'écriture des mots-clés :
 * - en minuscules et SANS accents (le texte est normalisé avant comparaison) ;
 * - `*` final = préfixe (« ukrain* » attrape ukraine, ukrainien, ukrainian…) ;
 * - les mots sont comparés en entier, « iran » n'attrape donc pas « irangate ».
 */
import type { Region, Theme } from './constantes.ts';

export { LIBELLES_REGIONS, LIBELLES_THEMES } from './constantes.ts';
import { replierAccents } from './texte.ts';

const MOTS_REGIONS: Record<Region, string[]> = {
  'zone-euro': [
    'zone euro', 'eurozone', 'euro area', 'euro', 'euros', 'bce', 'ecb', 'lagarde', 'eurogroupe', 'eurogroup',
    'union europeenne', 'ue', 'eu', 'commission europeenne', 'european commission', 'bruxelles', 'brussels',
    'mes', 'esm', 'eurostat', 'esma', 'eba', 'eiopa', 'mecanisme europeen de stabilite', 'union bancaire',
    'banking union', 'italie', 'ital*', 'btp', 'espagne', 'spain', 'spanish', 'pays-bas', 'netherlands',
    'dutch', 'belgique', 'belgium', 'autriche', 'austria*', 'portugal', 'grece', 'greece', 'greek',
    'irlande', 'ireland', 'finlande', 'finland', 'croatie', 'croatia',
  ],
  france: [
    'france', 'francais*', 'french', 'paris', 'bercy', 'banque de france', 'bank of france', 'villeroy',
    'insee', 'acpr', 'amf', 'cac 40', 'cac40', 'oat', 'oats', 'matignon', 'elysee', 'assemblee nationale',
    'cour des comptes', 'haut conseil des finances publiques', 'urssaf', 'macron',
  ],
  allemagne: [
    'allemagne', 'german*', 'allemand*', 'berlin', 'francfort', 'frankfurt', 'bundesbank', 'bund', 'bunds',
    'dax', 'merz', 'ifo', 'zew', 'bafin', 'destatis', 'schuldenbremse', 'frein a l endettement', 'debt brake',
  ],
  'royaume-uni-suisse': [
    'royaume-uni', 'uk', 'britanni*', 'british', 'londres', 'london', 'city de londres', 'bank of england',
    'banque d angleterre', 'boe', 'bailey', 'gilt', 'gilts', 'ftse', 'sterling', 'livre sterling',
    'reeves', 'fca', 'pra', 'suisse', 'switzerland', 'swiss', 'bns', 'snb', 'franc suisse', 'swiss franc',
    'zurich', 'finma', 'ubs',
  ],
  'etats-unis': [
    'etats-unis', 'etats unis', 'united states', 'us', 'americain*', 'american*', 'usa', 'u.s', 'washington',
    'maison blanche', 'white house', 'trump', 'congres', 'congress', 'fed', 'federal reserve',
    'reserve federale', 'powell', 'fomc', 'treasury', 'treasuries', 'tresor americain', 'bessent',
    'wall street', 's&p 500', 'sp500', 'nasdaq', 'dow jones', 'sec', 'cftc', 'fdic', 'bls',
    'nonfarm payrolls', 'payrolls', 'canada', 'canadien*', 'canadian*', 'mexique', 'mexico',
  ],
  chine: [
    'chine', 'china', 'chinois*', 'chinese', 'pekin', 'beijing', 'xi jinping', 'pboc', 'banque populaire de chine',
    'people s bank of china', 'yuan', 'renminbi', 'rmb', 'shanghai', 'shenzhen', 'hong kong', 'evergrande',
    'country garden', 'hang seng', 'csrc',
  ],
  japon: [
    'japon', 'japan*', 'japonais*', 'tokyo', 'boj', 'bank of japan', 'banque du japon', 'ueda', 'yen',
    'nikkei', 'topix', 'jgb', 'jgbs', 'takaichi',
  ],
  emergents: [
    'emergent*', 'emerging market*', 'pays emergents', 'inde', 'india', 'indian', 'indien*', 'rbi', 'roupie', 'rupee',
    'bresil', 'brazil*', 'bresilien*', 'turquie', 'turkey', 'turkiye', 'turkish', 'livre turque', 'argentin*', 'milei',
    'afrique du sud', 'south africa*', 'indonesi*', 'arabie saoudite', 'saudi*', 'emirats', 'uae', 'qatar*',
    'monarchies du golfe', 'gulf states', 'nigeria*', 'egypte', 'egypt*', 'vietnam*', 'coree du sud', 'south korea*',
    'taiwan*', 'tsmc', 'russie', 'russia*', 'brics', 'pologne', 'poland', 'hongrie', 'hungary', 'afrique', 'africa*',
    'amerique latine', 'latin america*',
  ],
  monde: [
    'fmi', 'imf', 'georgieva', 'banque mondiale', 'world bank', 'ocde', 'oecd', 'bri', 'bis',
    'banque des reglements internationaux', 'bank for international settlements', 'fsb',
    'conseil de stabilite financiere', 'financial stability board', 'comite de bale', 'basel committee',
    'bale iii', 'basel iii', 'g7', 'g20', 'omc', 'wto', 'opep', 'opec', 'davos', 'economie mondiale',
    'global economy', 'world economy', 'commerce mondial', 'global trade',
  ],
};

const MOTS_THEMES: Record<Theme, string[]> = {
  'politique-monetaire': [
    'politique monetaire', 'monetary policy', 'taux directeur*', 'policy rate', 'key rate', 'interest rate*',
    'taux d interet', 'baisse des taux', 'hausse des taux', 'rate cut*', 'rate hike*', 'banque* central*',
    'central bank*', 'fed', 'fomc', 'bce', 'ecb', 'boe', 'boj', 'bns', 'snb', 'pboc', 'powell', 'lagarde',
    'bailey', 'ueda', 'schnabel', 'philip lane', 'waller', 'forward guidance', 'assouplissement quantitatif',
    'quantitative easing', 'quantitative tightening', 'resserrement quantitatif', 'dot plot', 'hawkish', 'dovish',
  ],
  inflation: [
    'inflation', 'inflationniste', 'inflationary', 'desinflation', 'disinflation', 'deflation*', 'ipc', 'cpi',
    'pce', 'ipch', 'hicp', 'prix a la consommation', 'consumer price*', 'core inflation', 'inflation sous-jacente',
    'prix a la production', 'producer price*', 'ppi', 'breakeven*', 'point mort d inflation',
  ],
  croissance: [
    'croissance', 'growth', 'economy', 'economie', 'economic', 'economique*', 'economies', 'pib', 'gdp', 'recession*', 'conjoncture', 'activite economique', 'economic activity',
    'pmi', 'ism', 'ifo', 'zew', 'climat des affaires', 'business climate', 'consommation des menages',
    'consumer spending', 'consumer confidence', 'confiance des menages', 'productivite', 'productivity',
    'previsions economiques', 'economic outlook', 'perspectives economiques', 'stagflation', 'soft landing',
    'atterrissage en douceur', 'ralentissement economique', 'economic slowdown',
  ],
  emploi: [
    'emploi', 'emplois', 'chomage', 'unemployment', 'jobless', 'payrolls', 'nonfarm', 'marche du travail',
    'labor market', 'labour market', 'salaire*', 'wage*', 'jolts', 'creations d emplois', 'job creation',
    'job growth', 'licenciement*', 'layoff*', 'france travail', 'smic', 'minimum wage',
  ],
  'finances-publiques': [
    'deficit*', 'dette publique', 'public debt', 'government debt', 'dette souveraine', 'sovereign debt',
    'budget', 'budgetaire*', 'budgetary', 'loi de finances', 'plf', 'plfss', 'finances publiques', 'public finances',
    'fiscal deficit', 'fiscal policy', 'politique budgetaire', 'agence france tresor', 'shutdown',
    'plafond de la dette', 'debt ceiling', 'notation souveraine', 'sovereign rating*', 'moody s', 'fitch',
    'standard & poor s', 'degradation de la note', 'downgrade*', 'austerite', 'austerity', 'regles budgetaires',
    'fiscal rules', 'pacte de stabilite', 'stability pact',
  ],
  commerce: [
    'droits de douane', 'tarif*', 'tariff*', 'douane*', 'customs', 'guerre commerciale', 'trade war', 'treve commerciale', 'trade truce', 'tensions commerciales', 'trade tensions',
    'accord commercial', 'trade deal', 'trade agreement', 'balance commerciale', 'trade balance', 'trade deficit',
    'deficit commercial', 'exportation*', 'exports', 'importations', 'imports', 'omc', 'wto', 'protectionnis*',
    'protectionism', 'mercosur', 'section 232', 'section 301', 'ieepa', 'controle* des exportations',
    'export control*', 'sanction*', 'embargo', 'antidumping', 'anti-dumping', 'surcapacite*', 'overcapacity',
  ],
  'energie-matieres': [
    'petrole', 'oil', 'brent', 'wti', 'baril', 'barrel*', 'opep', 'opec', 'gaz', 'gas', 'gnl', 'lng', 'ttf',
    'electricite', 'electricity', 'prix de l energie', 'energy price*', 'energie', 'energy', 'charbon', 'coal',
    'matieres premieres', 'commodit*', 'cours de l or', 'prix de l or', 'gold', 'silver', 'cuivre', 'copper',
    'lithium', 'nickel', 'aluminium', 'aluminum', 'minerai de fer', 'iron ore', 'terres rares', 'rare earth*',
    'metaux critiques', 'critical minerals', 'ble', 'wheat', 'cacao', 'cocoa', 'uranium',
  ],
  industrie: [
    'industrie*', 'industrial', 'industry', 'manufactur*', 'production industrielle', 'industrial production',
    'usine*', 'factory', 'factories', 'chaine* de valeur', 'value chain*', 'chaine* d approvisionnement',
    'supply chain*', 'semi-conducteur*', 'semiconductor*', 'puce*', 'chips', 'automobile*', 'automaker*',
    'carmaker*', 'vehicules electriques', 'electric vehicle*', 'aeronautique', 'aerospace', 'acier', 'steel',
    'chimie', 'chemical*', 'reindustrialisation', 'reshoring', 'relocalisation*', 'politique industrielle',
    'industrial policy', 'subvention*', 'subsid*', 'chips act', 'ira',
  ],
  fiscalite: [
    'fiscalite', 'impot*', 'tax', 'taxes', 'taxation', 'taxe*', 'tva', 'vat', 'impot sur les societes',
    'corporate tax', 'impot minimum mondial', 'global minimum tax', 'pilier 2', 'pillar two', 'taxe zucman',
    'zucman', 'niche* fiscale*', 'tax break*', 'credit d impot', 'tax credit', 'evasion fiscale', 'tax evasion',
    'optimisation fiscale', 'tax avoidance', 'paradis fiscal', 'tax haven*', 'prelevements obligatoires',
  ],
  immobilier: [
    'immobilier', 'real estate', 'property market', 'housing', 'logement*', 'prix des logements', 'house price*',
    'home price*', 'credit immobilier', 'mortgage*', 'hypothecaire*', 'promoteur* immobilier*', 'property developer*',
    'immobilier commercial', 'commercial real estate', 'cre', 'reit*', 'fonciere*', 'scpi', 'mises en chantier',
    'housing starts', 'permis de construire',
  ],
  actions: [
    'bourse*', 'stock market*', 'stocks', 'equities', 'equity market*', 'marche* actions', 'actions europeennes',
    'actions americaines', 'shares', 'cac 40', 'cac40', 'dax', 'ftse', 's&p 500', 'sp500', 'nasdaq', 'dow jones',
    'nikkei', 'topix', 'hang seng', 'stoxx', 'msci', 'indice boursier', 'stock index', 'capitalisation boursiere',
    'market cap*', 'valorisation*', 'valuation*', 'rachat* d actions', 'buyback*', 'dividende*', 'dividend*',
    'krach', 'sell-off', 'selloff', 'correction boursiere', 'volatilite', 'volatility', 'vix', 'bulle', 'bubble',
    'magnificent seven', 'sept magnifiques',
  ],
  'taux-obligations': [
    'obligation*', 'bond', 'bonds', 'oat', 'oats', 'bund', 'bunds', 'gilt', 'gilts', 'treasuries', 'btp', 'jgb', 'jgbs',
    'taux a 10 ans', '10-year yield', '10 year yield', 'rendement*', 'yield', 'yields', 'courbe des taux',
    'yield curve', 'spread*', 'ecart de taux', 'marche obligataire', 'bond market*', 'emission* obligataire*',
    'bond issu*', 'adjudication*', 'term premium', 'prime de terme', 'investment grade', 'obligations vertes',
    'green bond*',
  ],
  credit: [
    'credit', 'credits', 'dette privee', 'private credit', 'private debt', 'pret*', 'loan*', 'leveraged loan*',
    'clo', 'defaut* de paiement', 'default*', 'faillite*', 'bankrupt*', 'chapter 11', 'redressement judiciaire',
    'insolvab*', 'insolvency', 'restructuration de dette', 'debt restructuring', 'spread* de credit', 'credit spread*',
    'cds', 'high yield', 'junk bond*', 'agence* de notation', 'rating agenc*', 'refinancement', 'refinancing',
    'mur de la dette', 'maturity wall', 'conditions de credit', 'lending standards', 'direct lending', 'bdc',
  ],
  change: [
    'taux de change', 'exchange rate*', 'marche des changes', 'forex', 'fx', 'devise*', 'currenc*', 'dollar',
    'euro-dollar', 'eur/usd', 'yen', 'yuan', 'renminbi', 'livre sterling', 'franc suisse', 'swiss franc',
    'roupie', 'rupee', 'peso', 'lira', 'livre turque', 'real bresilien', 'rand sud-africain', 'devaluation*',
    'depreciation', 'appreciation du dollar', 'intervention sur le change', 'currency intervention', 'carry trade',
    'reserves de change', 'fx reserves', 'dollar index', 'dxy', 'dedollarisation', 'de-dollarization', 'dedollarization',
  ],
  banques: [
    'banque*', 'bank', 'banks', 'banking', 'bancaire*', 'banker*', 'banquier*', 'stabilite financiere',
    'financial stability', 'risque systemique', 'systemic risk', 'fonds propres', 'capital requirement*',
    'ratio de solvabilite', 'cet1', 'stress test*', 'test* de resistance', 'liquidite', 'liquidity',
    'ruee bancaire', 'bank run', 'bnp paribas', 'societe generale', 'credit agricole', 'bpce', 'jpmorgan',
    'goldman sachs', 'morgan stanley', 'citigroup', 'bank of america', 'hsbc', 'barclays', 'deutsche bank',
    'santander', 'unicredit', 'ubs', 'shadow banking', 'non-bank*', 'nbfi', 'non bancaire*',
  ],
  assurance: [
    'assurance*', 'assureur*', 'insurance', 'insurer*', 'reassurance', 'reinsurance', 'reassureur*', 'reinsurer*',
    'solvabilite ii', 'solvency ii', 'eiopa', 'axa', 'allianz', 'generali', 'swiss re', 'munich re', 'scor',
    'lloyd s', 'catastrophe* naturelle*', 'cat bond*', 'sinistre*', 'assurance vie', 'life insurance',
  ],
  'gestion-actifs': [
    'gestion d actifs', 'asset manag*', 'gerant*', 'fund manager*', 'fonds', 'fund', 'funds', 'etf', 'etfs',
    'private equity', 'capital-investissement', 'capital investissement', 'lbo', 'buyout*', 'venture capital',
    'capital-risque', 'levee* de fonds', 'fundraising', 'fonds souverain*', 'sovereign wealth fund*',
    'fonds de pension', 'pension fund*', 'hedge fund*', 'fonds speculatif*', 'blackrock', 'vanguard',
    'blackstone', 'kkr', 'apollo', 'carlyle', 'ardian', 'eurazeo', 'tikehau', 'amundi', 'encours', 'aum',
    'assets under management', 'decollecte', 'outflow*', 'inflow*', 'private markets', 'marches prives',
  ],
  'fusions-ipo': [
    'fusion*', 'merger*', 'acquisition*', 'rachat*', 'takeover*', 'opa', 'ope', 'offre publique', 'tender offer',
    'm&a', 'introduction* en bourse', 'ipo', 'ipos', 'cotation', 'listing', 'spac*', 'cession*', 'divestiture',
    'spin-off', 'scission', 'offre hostile', 'hostile bid', 'prise de participation',
  ],
  resultats: [
    'resultats annuels', 'resultats trimestriels', 'resultats semestriels', 'resultats du trimestre',
    'quarterly results', 'annual results', 'earnings', 'benefice*', 'profit*', 'chiffre d affaires', 'revenue*',
    'perte nette', 'net loss', 'marge*', 'margin*', 'trimestre', 'trimestriel*', 'quarter', 'quarterly', 'q1', 'q2',
    'q3', 'q4', 'semestriel*', 'guidance', 'avertissement sur resultats', 'profit warning', 'eps', 'bpa',
  ],
  regulation: [
    'regulat*', 'reglementation', 's.e.c', 'regulateur*', 'superviseur*', 'supervisor*', 'supervision', 'prudentiel*',
    'prudential', 'amf', 'esma', 'eba', 'eiopa', 'acpr', 'sec', 'cftc', 'fca', 'pra', 'finma', 'bafin', 'fsb',
    'comite de bale', 'basel committee', 'bale iii', 'basel iii', 'basel endgame', 'mifid', 'mica', 'dora', 'emir',
    'sfdr', 'csrd', 'amende*', 'fined', 'enforcement', 'conformite', 'compliance', 'blanchiment', 'money laundering',
    'aml', 'lcb-ft', 'antitrust', 'autorite de la concurrence', 'competition authority', 'union des marches de capitaux',
    'capital markets union', 'union de l epargne', 'savings and investment union',
  ],
  'crypto-mnbc': [
    'crypto*', 'bitcoin*', 'ethereum', 'stablecoin*', 'tether', 'usdc', 'blockchain', 'tokenisation', 'tokenization',
    'defi', 'euro numerique', 'digital euro', 'mnbc', 'cbdc*', 'monnaie numerique de banque centrale',
    'central bank digital currenc*', 'e-cny', 'genius act', 'mica', 'coinbase', 'binance',
  ],
};

function compiler(mots: string[]): RegExp {
  const morceaux = mots.map((mot) => {
    const prefixe = mot.endsWith('*');
    const base = replierAccents(prefixe ? mot.slice(0, -1) : mot)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/[\s-]+/g, '[\\s-]+');
    return prefixe ? `${base}[a-z0-9]*` : base;
  });
  return new RegExp(`(?<![a-z0-9])(?:${morceaux.join('|')})(?![a-z0-9])`);
}

const REGEX_REGIONS = Object.entries(MOTS_REGIONS).map(
  ([cle, mots]) => [cle as Region, compiler(mots)] as const,
);
const REGEX_THEMES = Object.entries(MOTS_THEMES).map(
  ([cle, mots]) => [cle as Theme, compiler(mots)] as const,
);

/**
 * Sigles courts et ambigus : fiables seulement en majuscules dans le texte d'origine
 * (« mes » est un possessif, « sec » un adjectif, « us » un pronom anglais).
 */
const SIGLES_SENSIBLES = new Set([
  'ue', 'eu', 'us', 'uk', 'usa', 'u.s', 'mes', 'esm', 'bis', 'bri', 'sec', 'cpi', 'ppi', 'pce', 'ipc',
  'bns', 'snb', 'fca', 'pra', 'oat', 'ira', 'cre', 'ope', 'opa', 'ipo', 'fx', 'eps', 'bpa', 'cds', 'clo', 'mica',
  'dora', 'emir', 'aml', 'bdc', 'ism', 'pmi', 'ttf', 'etf', 'aum', 'rbi', 'rmb', 'vix', 'dxy', 'plf', 'bce', 'ecb',
  'eba', 'amf', 'fsb', 'kkr', 'q1', 'q2', 'q3', 'q4', 'jgb', 'btp', 'wti', 'lng', 'gnl', 'lbo', 'ubs', 'axa', 'defi',
]);

/** Noms propres ambigus : fiables seulement avec une majuscule initiale (« Fed », « Ifo », « Bund »). */
const NOMS_SENSIBLES = new Set(['fed', 'boe', 'boj', 'ifo', 'bund', 'bunds', 'apollo', 'vanguard', 'tether', 'fitch', 'ueda', 'bailey', 'reeves', 'waller']);

function nettoyerFauxPositifs(texteOriginal: string, texteReplie: string): string {
  // Remplace par des espaces les sigles en minuscules du texte d'origine,
  // pour qu'ils ne déclenchent rien. Les longueurs restent identiques.
  return texteReplie.replace(/[a-z0-9.]+/g, (mot, index: number) => {
    const original = texteOriginal.slice(index, index + mot.length);
    if (SIGLES_SENSIBLES.has(mot)) return original === original.toUpperCase() ? mot : ' '.repeat(mot.length);
    if (NOMS_SENSIBLES.has(mot)) return /^[A-Z]/.test(original) ? mot : ' '.repeat(mot.length);
    return mot;
  });
}

export interface Classement {
  regions: Region[];
  themes: Theme[];
}

export function classer(texte: string, regionsImposees: readonly Region[] = []): Classement {
  const replie = replierAccents(texte);
  const propre = replie.length === texte.length ? nettoyerFauxPositifs(texte, replie) : replie;
  const regions = new Set<Region>(regionsImposees);
  for (const [region, regex] of REGEX_REGIONS) if (regex.test(propre)) regions.add(region);
  const themes: Theme[] = [];
  for (const [theme, regex] of REGEX_THEMES) if (regex.test(propre)) themes.push(theme);
  return { regions: [...regions], themes };
}
