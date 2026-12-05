# Archive du HANDOFF

> Notes du Journal sorties de HANDOFF.md, la plus récente en haut. Ne pas lire en entier : grep -n, puis sed -n.

### 27/11/2026 (3) — Carte thermique des chiffres (déployé)

Idée 4 du rapport quantleak, demandée par MOH. Dans **Chiffres** : onglet « Carte » en mode
terminal (après Mouvements), section « Carte thermique » sur téléphone (après Mouvements). Une
tuile par série, par famille, sur **1 J, 1 S, 1 M ou 1 A** ; les séries mensuelles (BCE, OCDE)
seulement sur 1 M et 1 A ; taux directeur et CFTC exclus (leurs panneaux). Couleur **bleue
pour une hausse, ambre pour une baisse** (jetons `--carte-hausse` / `--carte-baisse`, pas de
vert ni de rouge : pas de jugement), plus soutenue selon l'ampleur **en écarts-types des
variations de même horizon de la série** (pleine à 3 σ), écart-type pris autour de zéro pour que
le signe reste celui de la variation. Tuile : sigle, flèche, écart (formaterEcart), score σ ;
pâle si la série a plus de 7 jours de retard. En terminal, une tuile ouvre le graphique.

- Calcul : `shared/src/carte.ts` (sans zod, `@ecofi/shared/carte`), 5 tests. Composant :
  `web/src/components/CarteThermique.tsx`. Aucune nouvelle donnée, aucun appel réseau : les
  séries déjà chargées par `/api/series`.
- Vérifié dans le navigateur avec la base locale (instance de test sur 8789, phrase de passe de
  test) : téléphone 375 px clair et sombre, terminal 1440 px clair et sombre, 1 J / 1 M / 1 A,
  clic sur une tuile → graphique ; console propre, pas de défilement horizontal.
- 273 tests verts, typecheck propre, build OK. **Poussé et déployé le 27/11 à la demande de MOH (Worker `44f4b927`)** ; vérifié en ligne sans session : page 200, carte présente dans le front, API 401 ; pas testé connecté en ligne.

### 27/11/2026 (2) — Écran « Communiqués » : ce qui a changé d’un communiqué au suivant (déployé)

Point 6 du rapport quantleak, demandé par MOH. Nouvel écran **Communiqués** (onglet après
Chiffres) : BCE ou Fed, deux communiqués de politique monétaire au choix (par défaut les deux
derniers), le texte du plus récent avec les **retraits barrés** et les **ajouts soulignés**,
un bilan (paragraphes modifiés, ajoutés, retirés ; mots), « Changements seuls », liens vers
les deux originaux. BCE : anglais par défaut (la version qui fait foi), français au choix ; la
Fed ne publie qu’en anglais.

- **Sources vérifiées par appel réel le 27/11.** Fed : liens « Statement » de
  `fomccalendars.htm` (47 communiqués depuis 2021), page `monetaryAAAAMMJJa.htm` ; pas de
  `robots.txt` (404). BCE : `press/govcdec/mopo/AAAA/html/index_include.en.html` (liens
  `ecb.mpAAMMJJ~hash`), page en 24 langues ; `robots.txt` permet ces chemins, **Crawl-delay 5**.
- **Rien dans D1.** Le Worker lit les pages à la demande (`worker/src/communiques.ts`), les
  garde en mémoire (liste 6 h, textes une semaine) et pose `cache-control: private` (liste 1 h,
  textes 7 jours) ; le middleware de `index.ts` ne remet plus `no-store` sur une réponse qui a
  déjà un cache privé. `caches.default` ne marche pas sur workers.dev (doc Cloudflare), d’où la
  mémoire. Appels au même site en file, **5 s d’écart pour la BCE**, 1 s pour la Fed : une
  première lecture BCE prend 10 à 15 s (l’écran le dit).
- **Comparaison dans le navigateur** (`shared/src/communiques.ts`) : paragraphes identiques
  alignés, les autres appariés par ressemblance (seuil 0,4), puis mot à mot ; deux changements
  séparés par un ou deux mots communs sont fondus en un bloc (sinon un paragraphe réécrit est
  illisible).
- Vérifié dans le navigateur (instance locale sur 8789 avec une phrase de passe de test, pas
  celle de MOH) : BCE anglais et français, Fed, grand écran sombre, téléphone 375 px clair ;
  console propre. Exemple Fed 16/09 → 28/10 : « raise … by 1/4 percentage point to » devient
  « maintain … at », vote 12–0 devenu 10–2. Écran au style éditorial (pas de mode terminal
  propre). Visiteurs : lecture permise. Pas d’outil MCP pour l’instant.
- 268 tests verts (13 nouveaux), typecheck propre, build OK. **Poussé et déployé le 27/11 à la demande de MOH (Worker `856c5ea7`).** Vérifié en ligne sans session : page 200, écran présent dans le front, API 401 (session requise) ; pas testé connecté en ligne (phrase de passe de MOH).

### 27/11/2026 — Quota d'écriture de D1 épuisé ; séries : n'écrire que ce qui change (local)

**Incident.** Après le déploiement des actions européennes (Worker `031274b5`, poussé à la
demande de MOH), le workflow Historique des séries a échoué (500 du Worker à l'envoi), deux fois.
`wrangler tail` (lecture seule) a donné la cause : « Your account has exceeded D1's free tier
daily row write limit » (100 000 lignes par jour, **pour tout le compte Cloudflare**). Les deux
relevés historiques du 26/11 (banques centrales le matin, ~38 000 observations ; CFTC à 14 h 06,
~48 600), qui **réécrivaient toutes les observations**, plus les collectes, l'ont épuisé.
Conséquence : **les collectes de l'éco-fi échouent depuis 14 h 47 UTC et celles de la géopo depuis
16 h 17 UTC** (même compte ; vu en lecture seule, rien touché côté géopo). Le quota revient à
minuit UTC ; rien n'est perdu en base, les articles encore dans les flux seront repris.

**Correctif (poussé, Tests verts, déployé le 26/11 à 23 h 04 UTC : Worker `cf3431cf`).** `enregistrerSeries` : l'upsert ne réécrit plus une
observation inchangée (`WHERE series_observations.valeur IS NOT excluded.valeur`) ; mesuré en
local : un envoi identique écrit 0 ligne (contre 2 lignes par observation avant : la ligne et
l'index de clé primaire). L'heure du relevé (« Relevé le ») passe par une seule ligne de `meta`
(`series:releve`) ; `ecritures` rend les lignes réellement écrites. `historique.ts` : un envoi en
échec est refait une fois après 5 s, puis nommé, et les autres séries partent quand même. Test
ajouté (worker). 255 tests verts, typecheck propre. Après déploiement, un relevé historique
n'écrira plus que les observations nouvelles (les ~3 000 mois de l'OCDE) ou révisées.

**À faire dès minuit UTC (quota revenu)** : vérifier que la collecte de 0 h 47 UTC passe (et celle de la géopo), puis relancer le workflow Historique des séries (sur demande de MOH) pour écrire l’historique de l’OCDE.

### 26/11/2026 (4) — Actions européennes, indices mensuels de l’OCDE (déployé, historique bloqué)

Après l'écart de Boursorama (CGU), MOH a choisi les indices mensuels de l'OCDE. API SDMX sans clé
(`OECD.SDD.STES,DSD_STES@DF_FINMARK,4.0/{pays}.M.SHARE.IX.....?format=csv`), pas de `robots.txt`
(404), conditions de l'OCDE : réutilisation et rediffusion permises en citant la source ; l'OCDE peut
couper une IP qui charge trop l'API. Cinq séries (`source: 'ocde'`, mensuelles, base 2015 = 100,
famille « Actions européennes (OCDE, mensuel) », dans la liste des chiffres) : France, Allemagne,
zone euro (EA20), Italie, Royaume-Uni ; CSV lu comme celui de la BCE. Elles tournent par moitié
comme la BCE (`seriesDuPassage`). Mots-clés des mouvements (CAC 40, DAX, Euro Stoxx…) ; fenêtre des
articles : le mois même. **Piège trouvé** : le `fetch` de Node envoie `Accept-Language: *`, que
l'OCDE refuse par une **erreur 500** (curl passait) ; le collecteur envoie désormais
`accept-language: fr` (testé). Les essais ont aussi déclenché un **429** de l'OCDE : rester poli.
Historique chargé en local par le collecteur corrigé : 600 mois chacune depuis 1976 (zone euro 479,
depuis 1986), dernier point oct. 2026. Vérifié par le MCP local : les cinq séries sortent de
`lire_indicateurs` (dernier, précédent, un an), et sont classées parmi les 38 mouvements (Italie
−3,6 %, −1,3 σ, la plus forte). La session locale avait expiré, et la phrase d'essai de
`worker/.dev.vars` ne faisait qu'un caractère : le Worker en exige 12 (`LONGUEUR_MIN_PHRASE`),
la connexion admin locale était donc impossible. **Remplacée le 26/11** (MOH avait levé les
permissions) par une phrase d'essai locale de 24 caractères, seule ligne modifiée du fichier.
Écran vérifié ensuite : 1440 px sombre (famille sous les indices, France et Allemagne superposées,
source OCDE sous le graphique), 375 px clair (famille repliée, « 5 séries ») et sombre (graphique
de l'Italie sur 5 ans) ; sous-titre des Chiffres complété ; seule erreur console : le 401 d'avant
la connexion. 254 tests verts, typecheck propre. **Ni poussé ni déployé.**

### 26/11/2026 (3) — Panneau « Positionnement » (CFTC) (déployé)

MOH : « continue avec la CFTC ». API publique Socrata de la CFTC (`publicreporting.cftc.gov`, jeu
`6dca-aqww`, rapport Legacy, futures seuls), sans clé ; `robots.txt` permet `/resource/` (délai
d'une seconde : un seul appel par passage). **21 codes de contrat vérifiés par appel réel** (rapport
du 17/11) : six devises, Treasuries 2, 10, 30 ans, E-mini S&P 500, Nasdaq, Dow, VIX, WTI, Brent
(NYMEX), gaz, or, argent, cuivre, bitcoin, ether. `shared/src/cftc.ts` : `MARCHES_CFTC`,
`SERIES_CFTC` (source `cftc`, nouvelle fréquence `hebdomadaire`, famille `cftc`, hors liste des
chiffres, dans `TOUTES_LES_SERIES`), `urlCftc` (tous les marchés d'un appel), `lireJsonCftc`
(position nette des non-commerciaux = achats − ventes), `lirePosition` (variation sur la semaine,
indice 0–100 sur 156 semaines, au moins 52), `estExtreme` (≤ 10 ou ≥ 90), `blocPositions`
(briefing). `series.ts` : `nomSource`, `sigleSource`, `libellePrecedente` passent par des tables.
Collecte : `releverCftc` (huit semaines ; dix ans en historique : 1,7 Mo, 1,3 s) ; **les séries
partent par lots de 40** (`main.ts`) : avec la CFTC, un passage dépassait la limite de 60 séries
par envoi du Worker. Worker : `lirePositions`, route `/api/positions` (visiteurs compris), bloc dans
le contexte du briefing et consigne (signal faible seulement si un article touche le marché, « position
encombrée », pas de prédiction), `positions` dans `lire_indicateurs`. Écran : onglet
« Positionnement » (dernier) en mode terminal, avec jauge 0–100 ; section sur téléphone sous les
banques centrales ; filtre Tous / Extrêmes. Données réelles (historique chargé en local) : cinq
extrêmes au 17/11, euro (4), dollar australien (0), gaz (3), WTI (9), franc suisse (90). Vérifié :
1440 px sombre, 375 px clair et sombre ; aucune erreur console après démarrage du serveur.
253 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `1ff4dd3c` (le push a d’abord échoué : DNS de github.com en panne passagère) ; accueil et `/chiffres` 200, `/api/positions` sans session 401, le panneau est dans le bundle en ligne. Workflow Historique des séries lancé ensuite : 112 séries, 48 648 observations, aucun échec (CFTC : 522 semaines depuis 2016, bitcoin depuis 2018, ether depuis 2021) ; `lire_indicateurs` en ligne rend les 21 marchés et les cinq mêmes extrêmes qu’en local. Pas regardé en ligne connecté.

### 26/11/2026 (2) — Panneau « Mouvements » et « Ce que le fil en dit » (déployé)

Troisième piste du rapport, reprise sur « continue ». `shared/src/mouvements.ts` : `lireMouvement`
(dernière variation rapportée à l'écart-type des 250 séances ou des 60 mois précédents ; rendement
logarithmique pour un prix ou un indice, écart en points pour un taux ; séries « changements »
exclues), `classerMouvements` (par |score| ; écarte une série quotidienne en retard de plus de
7 jours), `horsNorme` (≥ 2 σ **sur le score arrondi**, tel qu'il s'affiche), `blocMouvements`
(briefing), `MOTS_SERIES` (mots-clés FTS par série, resserrés après essai : « yuan » seul ramenait le
chiffre d'affaires de Xiaomi), `fenetreArticles` (séance : la veille → trois jours après ; moyenne
mensuelle de marché : le mois même ; statistique : du 25 à la fin du mois suivant). Worker : filtre
`jusque` dans `listerArticles`, route `/api/mouvements/:id/articles?periode=` (visiteurs compris),
bloc « Mouvements hors norme » dans `/api/ingest/contexte` et consigne du briefing (rapporter la
cause **attribuée** ; une seule puce sans explication si aucun article n'en parle), `mouvements` dans
`lire_indicateurs`. Écran : onglet « Mouvements » (deuxième, après Graphique) en mode terminal ;
première section des Chiffres sur téléphone (6 lignes, puis « Toutes les séries ») ; `/api/series`
chargé une seule fois (Indicateurs reçoit le chargement). Vérifié en local avec les vraies données :
1440 px sombre et clair, 375 px clair et sombre ; l'indice de stress (−2,5 σ) et l'euro-yuan
(−2,1 σ) sont hors norme ; articles trouvés pour le stress, état vide honnête sinon ; aucune erreur
console. 245 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `cc30f432` ; accueil et `/chiffres` 200, `/api/mouvements/…/articles` sans session 401, le panneau est dans le bundle en ligne ; `lire_indicateurs` (MCP, en ligne) rend les 33 mouvements, mêmes deux hors norme qu’en local. Pas regardé en ligne connecté.

### 26/11/2026 — Panneau « Banques centrales » (déployé)

Reprise après une coupure (plus de jetons Claude chez MOH). Vérifié avant : collectes réussies,
les trois séries de stress relevées en ligne, briefing du 26/11 écrit par Gemini 3.8 après des
503 passagers (pas le secours). Puis, deuxième piste du rapport : **taux directeurs de 38 banques
centrales** d'après la BRI (jeu WS_CBPOL, sans clé). `shared/src/banques.ts` : la liste (codes
de la BRI, noms, avancées / émergentes), `urlBri` (tous les pays d'un appel, `detail=dataonly`),
`lireCsvBri` (saute les `NaN`), `lireBanque` (taux, date et ampleur du dernier mouvement,
variation et nombre de mouvements sur douze mois), `syntheseBanques`, `blocBanques` (briefing).
Ce sont des séries `source: 'bri'`, `frequence: 'changements'`, famille `banque`, dans
`TOUTES_LES_SERIES` mais hors de la liste des chiffres. Collecte (`releverBri`) : **un seul
appel** pour toutes (400 jours en relevé courant, 268 Ko ; depuis 1999 en historique, 7 Mo,
2 s) ; en relevé courant la valeur du bord de fenêtre n'est pas envoyée (ce n'est pas un
mouvement) et une banque immobile n'envoie rien (`main.ts`, `historique.ts` filtrent les
listes vides). Route `/api/banques-centrales` (visiteurs compris), `lire_indicateurs` (MCP),
contexte du briefing. Écran : onglet « Banques centrales » à droite des Chiffres en mode
terminal ; section sur téléphone (8 mouvements les plus récents, puis « Toutes les banques »).
Synthèse avec les vraies données : sur douze mois, 17 plus haut, 11 plus bas, 10 inchangées ;
sur trente jours, 8 hausses et 1 baisse (Banxico). Vérifié en local (38/38 banques, 4 330
changements) : 1440 px sombre, 375 px clair et sombre (noms sur deux lignes, date courte) ;
aucune erreur console. 237 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `fb0f189c` ; accueil et `/chiffres` 200, `/api/banques-centrales` sans session 401, le panneau est dans le bundle en ligne ; workflow Historique des séries lancé ensuite (MOH) : 91 séries, 37 986 observations, aucun échec ; `lire_indicateurs` en ligne rend les 38 banques et la même synthèse (17 / 11 / 10 ; 8 hausses, 1 baisse sur 30 jours). Pas regardé en ligne connecté.

### 25/11/2026 (4) — 61 liens passés au crible ; famille « Stress et financement » (déployé)

MOH : « ouvre tous les liens ». Les 61 liens de quantleak.zip/bloomberg lus (accueil par
Firecrawl, requête ciblée) et les organismes publics appelés pour de vrai : rapport dans
`docs/alternatives-bloomberg.md` (sources sans clé, trou CAC/DAX/or, bloqués, idées
d'interface, ordre). Puis la première piste : **famille « Stress et financement »** dans
Chiffres. Nouvelle source **`ofr`** (`series.ts` : `lireCsvOfr`, `sigleSource`) : indice de
stress financier de l'OFR, CSV public quotidien (500 Ko, tout depuis 2000) ; plus le **SOFR**
et l'**IORB** par FRED (un SOFR au-dessus de l'IORB = tension sur le repo : 3,94 contre
3,90 % au 24/11). L'OFR et FRED sont relevés à chaque passage (`seriesDuPassage` : tout sauf
la BCE). `lire_indicateurs` (MCP) et le briefing les reçoivent avec les autres séries. Vérifié
en local avec le vrai historique (800 séances chacune) : 1440 px sombre (tableau, graphique de
l'indice avec sa ligne zéro, SOFR et IORB superposés), 375 px clair ; aucune erreur console.
230 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker
`d70ecae4` ; accueil et `/chiffres` 200, `/api/series` sans session 401, la famille est dans
le bundle en ligne. Historique non lancé (MOH) ; pas regardé en ligne connecté.

### 25/11/2026 (3) — Courbe des taux (déployé)

MOH a fait lire la liste quantleak.zip/bloomberg (61 alternatives gratuites) ; Claude en a tiré
les pistes compatibles (Décisions). MOH a ensuite **autorisé le scraping** (CLAUDE.md corrigé)
et laissé Claude choisir : **courbe des taux**, la fonction GC d'un terminal, sans nouvelle
source. `shared/src/courbes.ts` : 19 points (FRED DGS1MO … DGS30, sauf le 2 et le 10 ans déjà
suivis ; BCE `YC/B.U2.EUR.4F.G_N_A.SV_C_YM.SR_*`, AAA zone euro, taux au comptant), **clés
vérifiées par appel réel** (relevé du 24/11). Ce sont des séries ordinaires (`TOUTES_LES_SERIES`,
même collecte, même table, famille `courbe`) mais hors de `/api/series` et de la liste des
chiffres. La BCE quotidienne prend quatre ans en relevé historique (`urlSerie`). Route
`/api/courbes` (visiteurs compris) : courbe à la dernière séance, il y a une semaine, un mois, un
an (valeur au plus tard à la date, dix jours de tolérance), pentes 10a−2a et 10a−3m en pb. Les
pentes entrent dans le contexte du briefing (`blocCourbes`) et `lire_indicateurs` (MCP) rend
les courbes. Écran : `CourbesTaux.tsx`, onglet « Courbe des taux » à droite des Chiffres en
mode terminal ; section en tête des Chiffres sur téléphone (tableau par maturité replié). Axe
des maturités logarithmique. Vérifié en local avec le vrai historique (21 séries, 30 s) :
1440 px sombre, 375 px clair et sombre, onglet zone euro, case « 1 sem. » ; aucune erreur
console. 227 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker
`5878dc1e` ; accueil et `/chiffres` 200, `/api/courbes` sans session 401, l'écran est dans le
bundle en ligne. Workflow **Historique des séries** lancé à la main (demande de MOH) : 50
séries, 31 253 observations, aucun échec ; `lire_indicateurs` (MCP, en ligne) rend les deux
courbes aux quatre dates (séance du 24/11, un an : 24/11/2025). Écran pas regardé en ligne
connecté.

### 25/11/2026 (2) — Suivi des gros sujets bloqué sur « … » (déployé)

MOH : dans le fil « Du moment », toucher le nombre de sources ouvrait une feuille vide, « … ».
**Cause** : `avecFavoris` liait jusqu'à 400 paramètres dans une requête ; D1 en ligne en refuse
plus de 100 (la D1 locale les accepte, d'où un défaut invisible en local). `/api/sujets/:id`
échouait donc pour tout sujet de 100 articles ou plus (4 en ligne le 25/11, le plus gros à 141,
vu par une requête en lecture seule sur la D1 distante), et la feuille, qui confondait erreur et
chargement, restait sur « … ». **Correction** : `paquets` (`worker/src/db/articles.ts`, 90
identifiants par requête, en `batch`) pour `avecFavoris` et `articlesParIds` ; test
`worker/test/paquets.test.ts` qui compte les paramètres de chaque requête (150 articles,
jamais plus de 100). Côté écran, `useSujet` distingue l'échec : message et « Réessayer ».
Vérifié en local après une collecte et un regroupement sans Gemini : les 60 sujets du moment
s'ouvrent avec le bon nombre d'articles ; feuille d'échec contrôlée à 375 px en forçant une
erreur. 221 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker
`3f4d23b5` ; accueil 200, `/api/sujets/…` sans session 401, la feuille d'échec est dans le bundle
en ligne. Pas rouvert en ligne connecté (pas de session de MOH ici) : à vérifier sur le téléphone.

### 25/11/2026 — Menu latéral sur téléphone (déployé)

MOH : « sur la version mobile, une barre latérale dépliante [...] au lieu de choisir parmi la barre
du bas ». **La barre du bas disparaît.** `MenuMobile.tsx` : un bouton flottant en bas à gauche
(au pouce), qui affiche la section en cours (« ☰ Fil ») et ouvre un panneau glissant depuis la
gauche avec **toutes** les sections du rôle, rangées en Veille, Analyse, Repères, Suivi (champ
`groupe` des onglets de `Coquille.tsx`, à la place de `mobile`). Le panneau se ferme sur un
lien, un toucher hors du panneau, la croix ou Échap ; nom du compte et déconnexion en bas. Grand
écran inchangé. Les bandeaux posés au-dessus de l'ancienne barre (mise à jour, messages, barre
du catalogue) restent au-dessus du bouton. Vérifié en local à 375 px en clair et en sombre
(ouverture, lien vers Chiffres, Échap, focus rendu au bouton) et à 1440 px ; aucune erreur
console. 219 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker
`7db2d7ff` ; accueil 200, `/api/briefings` sans session 401, le menu est dans le bundle en ligne
(premier push refusé par GitHub, erreur 500, passé au second essai). Pas regardé en ligne sur un téléphone.

### 24/11/2026 (00 h 30, Paris) — Briefing en mode terminal (déployé)

MOH : « pas de dossier, améliore autre chose ». Le briefing était le dernier écran très lu resté
au style éditorial sur grand écran. **`BriefingTerminal.tsx`**, plein écran à partir de 1024 px :
archive des briefings par date à gauche ; au centre le texte, section par section, sources
regroupées en fin de puce, bandeau collant (date, articles lus, sources citées, âge) ; à droite
le sommaire (points par section, clic = défilement), les échéances des sept prochains jours
(lien vers le calendrier) et les sources citées, classées par nombre de citations. Mobile : même
écran qu'avant, mais sources regroupées en fin de puce (plus de point orphelin après une
étiquette). Fonctions pures `sectionsBriefing` et `sourcesCitees` (`lib/markdown.ts`), testées.
Vérifié en local avec trois briefings d'essai (retirés ensuite) : 1440 px sombre et clair,
sommaire et archive cliqués, 375 px clair et sombre, aucune erreur console. 215 tests verts,
typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `9f5c0968` ; accueil, `/briefing`, `/chiffres` 200, `/api/briefings` sans session 401, le nouvel écran est dans le bundle en ligne. Pas regardé en ligne connecté.
- Contrôle de l'horloge : les collectes de 18 h 47, 20 h 47 et 22 h 47 UTC (23/11) sont parties
  du Worker (`workflow_dispatch`), toutes réussies. **Le briefing de 5 h 35 UTC reste à contrôler.**
- Vu dans le briefing en ligne du 23/11 (rédigé par le secours Workers AI, pas Gemini) : points
  répétés d'une section à l'autre, une source mal attribuée (inflation de l'énergie citée sous
  « Recherche – Fusions-acquisitions »), désaccords sans lien.
- **Pourquoi le secours (vu dans les journaux d'Actions)** : de 13 h 58 à 16 h 24 UTC le 23/11,
  Gemini répondait **HTTP 503 « high demand »** sur les trois modèles, second tour compris ; le
  repli a joué comme prévu. Mais `--si-absent` voyait ensuite « briefing du jour déjà fait » et ne
  le remplaçait jamais. **Corrigé (MOH : « fais-le »)** : le contexte du Worker donne aussi
  `modeleDernierBriefing` (et `…Public`) ; `decisionBriefing` (`collector/src/creneau.ts`) rend
  `ameliorer` si le briefing du jour vient de `workers-ai/…` ; `briefing.ts` retente alors Gemini
  **seul**, une passe sans pause ni secours, et remplace la version du secours s'il répond (sinon
  il la garde et le dit dans le journal ; la version des visiteurs n'est pas retentée). Un Worker
  non redéployé ne donne pas le modèle : comportement d'avant. Tests de la décision et du
  contexte ; 219 tests verts, typecheck propre. Pas d'essai réel (pas de clé Gemini en local).
  **Poussé et déployé à la demande de MOH** : Worker `db9c96e8` ; accueil et `/briefing` 200,
  `/api/ingest/contexte` sans jeton 401. La reprise ne se verra que le jour où le secours écrit
  un briefing : chercher « écrit par le secours » dans le journal des collectes suivantes.
- `worker/.dev.vars` : la phrase d'essai locale fait moins de 12 caractères, la connexion admin
  en local échoue (401). Pour regarder l'écran, un jeton de session a été fabriqué par script.

### 24/11/2026 (nuit) — Bulle de valeur au survol des graphiques (déployé)

MOH : « quand je mets le curseur à un endroit, le prix est affiché ». Le survol ne changeait que la
légende au-dessus du graphique. **Bulle à côté du curseur** (`Graphique.tsx`) : la date et la
valeur de chaque courbe ; à gauche du trait dans la moitié droite, au-dessus du point le plus haut
ou en dessous s'il n'y a pas la place. Sert à tous les graphiques (séries, volume du fil).
Vérifié en local : 1440 px sombre (bitcoin seul, S&P 500 et Nasdaq superposés, bulle à gauche et à
droite), 375 px clair au toucher dans la feuille du S&P 500. 213 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `9f5c0968` ; accueil, `/briefing`, `/chiffres` 200, `/api/briefings` sans session 401, le nouvel écran est dans le bundle en ligne. Pas regardé en ligne connecté.
**Poussé et déployé à la demande de MOH** : Worker `b6d87cbe` ; accueil et `/chiffres` 200, `/api/series` sans session 401, la bulle est dans le bundle en ligne.

### 23/11/2026 (23 h 50 UTC) — Cours de marché et crypto (FRED), déployé

MOH : « ajoute aussi tous les cours principaux de la finance et crypto (btc eth) ». Source :
**FRED** (Fed de Saint-Louis), fichier `fredgraph.csv` public, **sans clé ni compte**, clôtures
quotidiennes. **12 séries ajoutées** (31 en tout) : S&P 500, Nasdaq Composite, Dow Jones,
Nikkei 225, VIX (famille « Actions et volatilité ») ; bitcoin et ether en dollars, Coinbase
(« Crypto-actifs ») ; Brent, WTI, gaz Henry Hub (« Énergie ») ; taux à 2 et 10 ans des
États-Unis (famille renommée « Taux souverains »). Ces familles passent en tête : la barre d'état
du terminal montre d'abord S&P, Nasdaq, Dow, Nikkei, VIX, BTC. Absents de FRED et non repris :
**CAC 40, DAX, Euro Stoxx 50, or** (Stooq oppose une vérification anti-robot : écarté).
- `shared/src/series.ts` : `source` (`bce` | `fred`), fréquence `quotidienne`, unité `indice`,
  `lireCsvFred`, `nomSource`, libellés « séance précédente » / « sur une séance » ; 800
  observations gardées par série quotidienne (environ trois ans, deux pour les crypto-actifs).
- Collecte : FRED à chaque passage (moins d'une seconde par série), la BCE toujours à tour de
  rôle. Historique : un envoi par série (le Worker n'a pas à avaler 20 000 observations d'un coup).
- Worker : `lireSeries` sans recopie de tableau à chaque ligne (quadratique avec 800 lignes).
  MCP `lire_indicateurs` : description, `frequence` et `source` par série.
- Vérifié : relevé réel des 12 séries (800 obs. chacune, dernière clôture du 20/11, crypto du
  22/11) ; historique complet écrit en D1 locale (31 séries, 16 053 obs.) ; rendu à 1440 px en
  sombre (tableau, graphique du bitcoin sur un an, barre d'état) et à 375 px en clair ; pas
  d'erreur réseau sur la page. 213 tests verts, typecheck propre.
- `CLAUDE.md` précise la règle : les clôtures quotidiennes de FRED sont la limite, jamais de
  temps réel.
**Poussé et déployé à la demande de MOH** : Worker `8930eedf` ; workflow « Historique des séries »
lancé à la main, réussi (31 séries, 16 053 observations écrites en D1 distante). Accueil et
`/chiffres` 200, `/api/series` sans session 401, le bundle en ligne contient les nouvelles séries.
Pas regardé en ligne connecté.

### 23/11/2026 (minuit) — Écran « Chiffres » séparé du calendrier (local, non déployé)

MOH : « il faut que les charts soient séparés du calendrier ». Nouvel écran **`/chiffres`**
(`pages/Chiffres.tsx`) : en mode terminal (`ChiffresTerminal.tsx`), le tableau des 19 séries à
gauche et le graphique à droite (420 px de haut, description de chaque série tracée et lien BCE
dessous) ; sur mobile, les cartes `Indicateurs`. Le **calendrier** ne garde que les échéances :
liste pleine largeur en terminal, calendriers officiels dans une colonne à droite ; plus de
chiffres en tête sur mobile. Onglet « Chiffres » (icône courbe) dans la colonne de navigation,
hors de la barre du téléphone (sept onglets déjà pour les visiteurs) : raccourci sur l'accueil.
Les chiffres de la barre d'état mènent à `/chiffres`. Vérifié en local : 1440 px sombre
(chiffres, calendrier), 375 px clair (chiffres, calendrier), aucune erreur console.
209 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** : Worker `a1863086` ;
accueil, `/chiffres`, `/calendrier` 200, `/api/series` sans session 401, onglet présent dans le
front servi.

### 23/11/2026 (23 h 30 UTC) — Chiffres : colonne « 1 an » à 1024 px, familles repliables sur mobile (déployé)

Suite à la vérification de la colonne « Dernier » (voir la note des 9 séries), MOH a dit
« corrige » :
- **Calendrier en mode terminal, sous 1280 px** : la colonne « 1 an » est masquée, et l'écart sur
  un an passe dans la bulle de la valeur. « Dernier » s'élargit à 5,6 rem (90 px, soit 7 px de
  marge pour « 0,9282 CHF »). Les noms prennent au plus deux lignes (5 sur 19) au lieu de trois.
  À 1440 px, rien ne change (colonne « 1 an » et courbes présentes).
- **Mobile** (`Indicateurs.tsx`) : chaque famille a un titre qui se déplie. Seule la première
  (prix et taux directeur) est ouverte par défaut. Une famille repliée montre ses chiffres sur
  une ligne (`court` + valeur). Les échéances commencent après **1,5 écran au lieu de 3,7**.
Contrôlé en local : 1024 px en clair, 1440 px en sombre, 375 px en clair et en sombre (familles
repliées, « Change de l'euro » déplié par un toucher, 5 cartes) ; pas de débordement. Console :
seulement le 401 d'avant la reconnexion de MOH. 209 tests verts, typecheck propre.
**Poussé et déployé à la demande de MOH** : Worker `cf70034b` ; accueil 200, `/api/series` sans session 401, le bundle en ligne contient la nouvelle grille (une minute de cache Cloudflare sur la page d'accueil juste après le déploiement). Pas regardé en ligne connecté.

### 23/11/2026 (22 h UTC) — Horloge du Worker en service

MOH a posé `GITHUB_DISPATCH_TOKEN` dans le Worker (nom vérifié dans `wrangler secret list`,
valeur jamais lue). Le Worker a lancé la collecte à **16:47, 18:47 et 20:47 UTC**
(`workflow_dispatch`, toutes réussies) ; le cron de GitHub n'en avait lancé que deux en 24 h et
**jamais le briefing**. Variable de dépôt **`HORLOGE=worker` posée** (22:18 UTC), comme le prévoit
le README : les crons de GitHub sont désormais ignorés. Le rattrapage `briefing --si-absent` dans
la collecte reste en place. Premier briefing lancé par le Worker attendu le 24/11 vers 5 h 35 UTC :
pas encore vu.

### 23/11/2026 (soir tard) — 9 séries de plus (déployé)

MOH : « d'autres courbes du genre EUR/USD ». Ajoutées dans `shared/src/series.ts` (clés vérifiées par appel réel le 23/11) : taux à 10 ans France, Allemagne, Italie (taux de convergence, moyennes mensuelles), euro contre dollar, livre, franc suisse, yen, yuan (**moyennes mensuelles** du taux de référence BCE : pas de cours en temps réel), chômage zone euro. Champ `famille` (5 familles, titres à l'écran), unité `devise` (écart en % relatif). La collecte relève une moitié des séries par passage, à tour de rôle (`seriesDuPassage`) ; relevé historique : budget 8 min, job 12 min. Taux de change effectif : aucune clé n'a répondu, pas repris. Essai local : 19 séries, 6 453 observations ; terminal 1440 px sombre contrôlé ; colonne « Dernier » élargie (CHF passait à la ligne), correction **non revérifiée** à l'écran, mobile non revérifié. 209 tests verts, typecheck propre. **Poussé et déployé à la demande de MOH** (22:20 UTC) : Worker `11e274e4` ; accueil 200, `/api/series` sans session 401. Workflow « Historique des séries » relancé (run 45278773929, succès) : **19 séries, 6 453 observations écrites en ligne**. **Revérifié en local le 23/11 (23 h 30), à la demande de MOH** : colonne « Dernier » du Calendrier terminal, les 19 valeurs sur une ligne à 1440 px sombre (CHF et CNY : 83 px de texte, case de 90) et à 1024 px clair (case de 85 : **2 px de marge**) ; à 1024 px les noms de séries passent sur deux ou trois lignes (« Taux de la facilité de dépôt »). Mobile 375 px clair et sombre : 5 familles, pas de débordement, feuille du graphique (CHF) au toucher ; les échéances commencent après **3,7 écrans** de cartes.

### 23/11/2026 (nuit, tard) — Graphiques sur des décennies (déployé)

MOH : « allonge les dates sur les charts et fais qu'on puisse choisir ». **Séries de la BCE** : la
base garde désormais tout l'historique (`OBSERVATIONS_MAX` = 600 par série, insertions groupées par
25 lignes à cause des 100 paramètres de D1, schéma d'ingestion à 600). La collecte courante ne
relève toujours que les 25 derniers mois (portail lent : jusqu'à 40 s par série) ; **nouveau
workflow `historique-series.yml`** (dimanche 3 h 17 UTC et à la main) et script
`npm run historique-series` : tout l'historique, taux de dépôt depuis 1999. Essai réel le 23/11 :
10 séries, 3 114 observations (M3 depuis 1981, inflation depuis 1997, services depuis 2000, crédit
depuis 2003-2004), envoyées sans erreur à la base **locale**. Graphique : durée **1, 2, 5, 10,
20 ans ou Tout** (5 ans par défaut ; les durées plus longues que l'historique sont grisées), axe
en années rondes au-delà de quatre ans (**bug corrigé** : sur 30 ans l'axe n'avait aucune
étiquette). Petites courbes et MCP limités aux 25 dernières observations. **Volume par thème** :
30, 90, 180 jours ou 1 an (route jusqu'à 400 jours) ; il ne remonte pas avant le 22/11.
Contrôlé en local : calendrier terminal 1440 px en sombre (IPCH, sous-jacente et dépôt sur « Tout »),
mobile 375 px en clair (M3 depuis 1981), accueil 375 px ; pas de débordement. **209 tests verts**,
typecheck propre.
**Poussé et déployé à la demande de MOH** : Worker `95e69cba` ; accueil 200, le bundle en ligne
contient le choix de durée. **Workflow « Historique des séries » lancé à la main** (run 45214119239,
succès, 3 114 observations) ; vérifié dans la D1 distante : M3 depuis 1981-01 (549), inflation depuis
1997-01 (358), services 2000-12, crédit 2003-2004, dépôt depuis 1999 (65 dont un faux « changement »
au 2023-01-01, bord de l'ancienne fenêtre de collecte, sans effet sur la courbe). MOH avait vu l'axe
limité à 2025-2026 avant la fin du workflow. Pas regardé en ligne connecté.

### 23/11/2026 (nuit, après) — Volume du fil par thème (déployé)

MOH : « fais le graphique du volume du fil par thème ». Nouvelle route **`GET /api/volumes?jours=N`**
(7 à 120 jours, 60 par défaut, ouverte aux visiteurs) : articles par jour (UTC, sans trou) et par
thème, hors champ exclus (`volumesParTheme`, `worker/src/db/lecture.ts`, 1 test). Sur l'**accueil**,
rubrique « Volume du fil par thème » (`web/src/components/VolumesThemes.tsx`) : moyenne mobile sur
7 jours, aujourd'hui exclu (incomplet), 30/60/120 j, **« Articles / jour » ou « Part du fil »**
(rapporté au total du jour lissé), trois thèmes les plus présents par défaut, jusqu'à quatre au
choix par des pastilles (avec le total de la période), survol qui donne le compte brut du jour.
Le graphique part du **premier jour où la base a des articles** (la base date du 22/11 : en ligne,
il n'y aura d'abord qu'une dizaine de jours).
Le graphique des séries est devenu un composant générique `Graphique.tsx` (`GraphiqueSeries` n'est
plus qu'une enveloppe) ; axe du temps par jours ou lundis sous quatre mois, étiquettes espacées
selon la largeur ; 3e couleur passée en magenta (le bleu se confondait avec l'accent hors terminal).
Contrôlé en local : accueil à 1440 px en sombre (survol), 375 px en clair (« Part du fil »), sans
débordement après correction (les longs libellés de pastilles passent à la ligne) ; Calendrier
terminal inchangé. README mis à jour. **206 tests verts** (worker 55, web 34), typecheck propre.
**Poussé et déployé à la demande de MOH** : Worker `3a965815` ; accueil 200, `/api/volumes` sans
session 401, le bundle en ligne contient le graphique. Pas regardé en ligne connecté.

### 23/11/2026 (nuit, fin) — Graphiques des séries de la BCE (déployé)

MOH a demandé si on pouvait « mettre des charts ». Fait d'abord pour les séries de la BCE (les
25 observations déjà gardées, rien ne change côté serveur ni dans D1). Graphique en **SVG fait
main**, sans bibliothèque (`web/src/components/GraphiqueSeries.tsx`, calculs purs dans
`web/src/lib/graphique.ts`, 6 tests) : axes gradués « ronds », survol qui donne la valeur de chaque
série à la date pointée (calé sur les mois), **escalier pour le taux de dépôt** (niveau en vigueur
au début de la fenêtre, prolongé jusqu'à aujourd'hui), jusqu'à 4 séries superposées (couleur et
tirets), pas de couleur de jugement.
- **Terminal** (Calendrier) : graphique en tête de la colonne de droite, repliable ; un clic sur
  le nom d'une série l'affiche seule, le « + » de la ligne la superpose (IPCH et sous-jacente par
  défaut). Le lien vers le portail de la BCE passe en petite icône au survol de la ligne.
- **Mobile** : un toucher sur une carte des chiffres ouvre une feuille avec le graphique.
Contrôlé en local : 1440 px en sombre (3 séries, survol), 1024 px en clair, 375 px (feuille) ;
pas de débordement. Console : seulement des `ERR_CONNECTION_REFUSED` laissés par l'onglet
pendant que le serveur local était arrêté entre deux sessions. **201 tests verts** (web 30),
typecheck propre.
**Poussé et déployé à la demande de MOH** : Worker `d5f09880` ; accueil 200, `/api/series` sans
session 401, le bundle en ligne contient le graphique. Pas regardé en ligne connecté.
Pistes suivantes proposées à MOH : volume du fil par thème ou zone dans le temps (demande une
route d'agrégation dans le Worker).

### 23/11/2026 (nuit, suite) — Calendrier en mode terminal (déployé)

MOH : « continue à améliorer ». L'agenda du fil et la barre d'état mènent au Calendrier, qui
repassait au style éditorial bleu sur grand écran. Il passe en mode terminal à partir de 1024 px
(`web/src/components/CalendrierTerminal.tsx`, `/calendrier` ajouté au plein écran de `Coquille`) :
à gauche, les chiffres de la BCE en tableau dense (dernier en ambre, écart sur la précédente, sur
un an, petite courbe à partir de 1280 px), puis les calendriers officiels ; à droite, les
échéances en lignes sous des bandeaux de mois, colonnes `DATE · J− · INSTITUTION · ÉVÉNEMENT ·
TYPE · ZONE`, compte à rebours en ambre dans les 7 jours, ligne du jour surlignée, filtres par
type en touches de fonction (avec leur nombre à partir de 1280 px), quinze derniers jours en bas,
atténués. Sous 1280 px, type et zone passent sous l'événement. Mobile inchangé.
Contrôlé en local : 1440 px en sombre, 1024 px en clair, 375 px ; pas de débordement, console
vide. 195 tests verts, typecheck propre.
**Poussé et déployé à la demande de MOH** : Worker `9bc6e804` ; accueil 200, `/api/series` sans
session 401, le bundle en ligne contient le calendrier terminal. Pas regardé en ligne connecté.

### 23/11/2026 (nuit) — Terminal façon Bloomberg (déployé)

MOH : « ce terminal doit faire un peu plus Bloomberg que veille géopo ». Classe `.terminal` posée
par `Coquille` sur le fil et le catalogue, active à partir de 1024 px seulement (mobile intact) :
en sombre, noir franc et ambre `#ffa028` ; en clair, papier et ambre foncé `#a4500a` ; angles
droits (rayons Tailwind redéfinis). Nouvelle classe `.bandeau` (capitales, chasse fixe, ambre sur
fond noir) pour les séparateurs de jour, les titres du panneau de filtres et les notes. Vues du
fil en touches de fonction, lignes numérotées « 1) », sources en capitales, boutons du détail
encadrés, titre et chapô du détail en sans-serif. Barre d'état `.barre-terminal`, toujours sombre :
heure sur pavé ambre, libellés `SRC`, `COLL`, `24H`, `BRIEF` (détail au survol). Mesuré : **4
chiffres à 1024 px** (2 avant), 7 à 1440 px ; pas de débordement, console vide ; contrôlé en clair
et en sombre, mobile 375 px inchangé. 195 tests verts, typecheck propre.
**Poussé et déployé à la demande de MOH** : Worker `1f963a41` ; accueil 200, `/api/series` sans
session 401, la feuille de style en ligne contient `.barre-terminal`. Pas regardé en ligne dans un
navigateur connecté.
**Ensuite (« continue à améliorer le terminal »), déployé (Worker `ff4afa34`)** : en-têtes de colonnes
au-dessus du fil (`N° · HEURE · TITRE · SOURCE`, `DURÉE · AFFAIRE` en « Du moment », grille
commune `GRILLE`) ; heure en ambre gras pour un article de moins d'une heure ; bandeau en tête du
détail (« Article », « Article · abonné », « Affaire suivie ») qui porte les boutons agrandir et
replier ; **agenda des 14 jours** (six échéances au plus, lien vers le Calendrier) en bas de la
colonne de gauche ; colonne source réduite sous 1280 px. Contrôlé à 1440 px en sombre et 1024 px
en clair ; pas de débordement, console vide ; 195 tests verts, typecheck propre.
Vérifié en ligne : accueil 200, `/api/series` sans session 401, le bundle contient l'agenda.

### 23/11/2026 (soir) — Barre d'état du terminal : chiffres de la BCE et prochaine échéance

MOH a demandé de « continuer à améliorer le terminal ». La barre d'état du grand écran
(`web/src/components/Terminal.tsx`) montre maintenant, après la santé de l'outil, **les
chiffres de la BCE en ligne**. Ils sont rangés par importance, avec l'écart sur la valeur
précédente, sans couleur (une hausse n'est ni bonne ni mauvaise). Ceux qui ne tiennent pas
entiers sont masqués : 3 à 1440 px, 2 à 1024 px. Le survol donne le détail, un clic ouvre le
Calendrier ; les séries sont rechargées toutes les 30 min. À partir de 1280 px, la barre montre
aussi **la prochaine échéance du calendrier** (60 jours au plus, « ? » si la date n'est pas
vérifiée). Nouveau champ `court` dans `SERIES`.
**Corrigé** : le « il y a un an » du taux de dépôt était toujours vide, parce qu'aucune date de
changement ne tombe pile un an avant. C'est maintenant le niveau en vigueur un an avant la
dernière décision (2,00 %, +0,50 pt). Le correctif vaut pour la carte du Calendrier, le prompt du
briefing et l'outil MCP. Test réécrit, 195 verts, typecheck propre.
Vérifié en local après connexion de MOH dans le panneau : 1440 px en clair, 1024 px en sombre,
aucun chiffre coupé, pas de débordement, console vide, carte du dépôt « +0,50 pt sur un an ».
**Poussé et déployé à la demande de MOH** : Worker `d8320c59`. Vérifié : accueil 200,
`/api/series` sans session 401, le bundle en ligne contient la nouvelle barre. La barre en ligne
n'a pas été regardée dans un navigateur connecté.
**Ensuite, à la demande de MOH (« plus de chiffres »)** : libellés raccourcis (`Dépôt`, `Sous-j.`,
`Serv.`, `Énerg.`, `Cr. ent.`, `Tx immo.`…), espacement resserré, et sous 1536 px l'échéance ne
montre que la date et l'institution (l'objet reste dans la bulle). Mesuré en local : 2 chiffres
à 1024 px, **5 à 1440 px** (énergie comprise), 8 à 1920 px ; pas de débordement, console vide.
**Poussé et déployé à la demande de MOH** : Worker `0fb41be0` ; accueil 200, `/api/series` sans
session 401, le bundle en ligne contient les libellés courts.

### 23/11/2026 (après-midi) — Séries déployées ; le cron de GitHub ne tient pas

Sur demande de MOH : `main` poussée, `npm run deployer` (migration `0002_series` appliquée à la
D1 distante, Worker `35aa748b`, qui embarque aussi les mots-clés des grands dossiers du 22/11).
Vérifié : accueil 200, `/api/series` sans session 401 ; collecte lancée à la main (run
45189213965) : 1 790 articles, **10 séries sur 10, 242 observations écrites en ligne**.
Ce run a **dépassé les 10 minutes du job** et a été annulé pendant `jalons` : séries 80 s
(portail lent), `sujets` 2 min 44, et rattrapage du briefing du jour (2 min 11, par le secours
Mistral) parce que **GitHub n'a lancé ni le workflow Briefing (jamais exécuté) ni aucune
collecte entre 03:08 et 14:00 UTC**. Corrigé : les séries partent en parallèle des flux, avec
un budget total de 150 s (séries restantes sautées au-delà). Le vrai remède reste l'horloge du
Worker : `GITHUB_DISPATCH_TOKEN` à créer par MOH, puis la variable `HORLOGE`.
À surveiller : minutes d'Actions d'un dépôt privé (2 000 par mois en gratuit, partagées avec la
géopo si elle est sur le même compte) ; 12 collectes par jour de 5 à 10 min s'en approchent.

### 23/11/2026 — Séries de la BCE (fait localement, pas déployé)

Le travail sur les séries, laissé non commité par la session précédente, est terminé :
`shared/src/series.ts` (10 séries : taux de dépôt, IPCH total, sous-jacent, services, énergie,
M3, crédit aux entreprises et aux ménages, coût du crédit), relevé par le collecteur à chaque
collecte (`collector/src/series.ts`), table D1 `series_observations` (migration `0002_series`,
25 observations gardées par série), route `/api/series` (visiteurs compris), outil MCP
`lire_indicateurs`, bloc « Derniers chiffres de la BCE » dans le prompt du briefing (repère, pas
de section), cartes en tête de l'écran Calendrier. FRED non ajouté (clé).
Ajouté aujourd'hui : **un second essai par série** après 5 s, car le portail a des pannes
passagères (503, et même une page d'erreur HTML servie en 200, vu ce matin sur l'énergie) ;
14 tests (194 au total, typecheck propre) ; README et CLAUDE.md.
Vérifié par appel réel : collecte complète vers `localhost:8787` (1 787 articles, 0 échec ;
9 séries, l'énergie en panne passagère), puis relevé seul : 10 séries sur 10, 242 observations.
Derniers chiffres lus : dépôt 2,50 % depuis le 16/09/2026, IPCH 4,0 % en octobre, sous-jacente
2,6 %, énergie 21 %. **Écran contrôlé** après connexion de MOH dans le panneau : grand écran et
mobile 375 px, clair et sombre ; 10 cartes, liens vers le portail (200), calendrier intact en
dessous, aucune erreur console. À juger par MOH : sur mobile, les 10 cartes occupent environ
trois écrans avant les échéances.

### 22/11/2026 (nuit) — Les deux points du briefing tranchés

1. **Nvidia** : le fait est exact, ce n'était pas un glissement. D1 contient une vingtaine
   d'articles de sources distinctes : Jensen Huang a démissionné le 12/11 (RFI), le conseil exclut
   son retour (France 24, 17/11), la SEC ouvre une enquête sur les comptes (BFM, La Tribune, Le
   Figaro, 22/11). Point clos.
2. **Nom des sources Google News** : MOH a choisi de faire comme la géopo, c'est-à-dire de garder
   le nom de la recherche et de ne pas conserver l'éditeur. Aucun changement de code. À savoir :
   les flux Google News de la géopo sont tous en `site:` (un seul éditeur par source), alors
   qu'ici les 12 recherches `gn-*` mêlent plusieurs journaux. Deux citations de la même recherche
   ne prouvent donc pas que deux sources sont distinctes.
3. **Grands dossiers** (MOH a demandé à Claude de juger) : comptage sur les 1 562 articles des
   7 derniers jours, avec `frontsDe`. « IA » attrapait 65 articles (tout ce qui cite Nvidia ou
   l'IA) : il garde maintenant l'investissement et les valorisations (10). « Indépendance de la
   Fed » attrapait toute l'actualité de la Fed : il ne garde que les mots de l'indépendance (1).
   « Chine » n'attrapait rien : yuan, exportations, excédent et croissance ajoutés (1). Les six
   autres sont gardés tels quels. 180 tests verts. **Pas déployé.** `f-taux` (2) et
   `f-dette-france` (1) paraissent faibles : à surveiller.
4. **Jeton MCP** : voir « Prochaine étape », point 3.

### 22/11/2026 (fin d'après-midi) — Clé Gemini posée par MOH, premier briefing réel

MOH a posé `GEMINI_API_KEY` (secret GitHub et secret du Worker ; présence vérifiée par le nom
seulement). Collecte relancée (run 45040377848, succès) : tri par `gemini-3.5-flash-lite`,
200 articles jugés, 35 hors champ ; « neuf » des sujets : les trois modèles Gemini en HTTP 503
« high demand », le secours Workers AI (`mistral-small-3.1`) a pris le relais (74 articles
évalués dont 22 sans rien de neuf, 30 titres, 9 fusions) ; briefing commun et visiteurs
écrits par `gemini-3.8-flash` (350 articles, 250 écartés par le plafond, 67 614 caractères de
prompt) ; jalons : 4 retenus, 11 jalons antérieurs proposés pour `f-taux`.

Briefing du 22/11 relu par Claude : structure respectée (L'essentiel, Macro, Marchés et finance,
signaux faibles, désaccords, angles), aucun conseil ni objectif de cours. Deux défauts :
1. **Désaccords entre sources** : les deux camps citent surtout « Recherche – Introductions en
   bourse (EN) ». Les recherches Google News ciblées portent le nom de la recherche, pas celui du
   journal, donc deux citations de la même recherche peuvent venir du même journal, ou de deux
   journaux différents, sans qu'on le sache. Remède proposé (non fait, à décider) : pour les
   recherches `gn-*`, garder l'éditeur que Google News met en fin de titre comme nom de source
   affiché et cité.
2. **Fait à vérifier** : « après le départ de Jensen Huang » (Nvidia), cité à trois sources
   françaises ; possible glissement, à contrôler par MOH.

### 22/11/2026 (soir) — Calendrier vérifié sur les sources officielles

À la demande de MOH, Claude a lu dans le navigateur les calendriers officiels (lecture ponctuelle
pour un fichier statique, pas une collecte de l'outil) : Fed, BCE, Banque d'Angleterre, Banque du
Japon, BNS, agenda de l'INSEE, calendrier d'Eurostat, BLS (emploi et CPI). Toutes les dates de
`shared/src/calendrier.ts` sont désormais `verifie: true`, sauf la saison des résultats. Une erreur
corrigée : l'estimation rapide de l'inflation de la zone euro sort le **1er** décembre, pas le 2.
Ajouts : toutes les décisions 2027 des cinq banques centrales, emploi et CPI américains de 2027,
chômage, PIB et inflation définitive d'Eurostat en décembre, inflation définitive, climat des
affaires et dette de Maastricht de l’INSEE. 77 entrées. Test : une seule échéance non vérifiée, pas
de doublon, mois de référence juste en janvier. Écran contrôlé en mobile clair et grand écran
sombre. À savoir : la PWA garde l'ancien bundle en cache après un `build` ; en local, désinscrire le
service worker (ou recharger deux fois) avant de juger un changement.

### 22/11/2026 — Création de la veille éco-fi à partir de la géopo

Fait : copie, renommage, LF partout ; taxonomie (9 zones, 21 thèmes en deux familles) ;
catalogue (9 grands dossiers, banques centrales, institutions, pays, secteurs, opérations) ;
prompts réécrits (lecteur expert éco-fi, briefing Macro / Marchés et finance, désaccord = deux
sources distinctes, pas de surenchère ni de requalification, jamais de conseil) ; 80 sources
vérifiées par appel réel, écartées listées en pied de `config/sources.yaml` ; filtre des titres
Google News parasites ; calendrier tenu à la main (écran, MCP `lire_calendrier`, briefing) ;
migrations regroupées en `0001_init.sql` ; carte, fiches risque pays Bpifrance et tour de la nuit
retirés ; accent bleu encre et nouvelle icône ; README, CLAUDE.md, HANDOFF réécrits.

Laissé en suspens : tout ce qui est en ligne ; dates du calendrier ; séries BCE/FRED ;
jugement des grands dossiers par MOH. Points à surveiller une fois en ligne : le tri Gemini sur les
recherches Google News (résultats, fusions, défaillances FR : beaucoup de petites entreprises
locales) ; le grand dossier « IA » attrape large (104 articles en 7 jours au premier essai) ;
Nikkei Asia sans date (ses articles arrivent à l'heure de collecte) ; le blog de la BCE publie
rarement (dernier billet le 12/11) ; les minutes GitHub Actions sont partagées avec la géopo
(2 000 par mois pour les dépôts privés du compte).

