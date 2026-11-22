# HANDOFF — Veille économique et financière

> **Ce fichier est court exprès** : il est relu au début de chaque session (« reprends »).
> Ordre : Prochaine étape, État, Journal (3 dernières notes, la plus récente en haut),
> Décisions, Faits vérifiés. Règles de mise à jour : `CLAUDE.md`, « Reprise de session ».

## Prochaine étape

**En ligne depuis le 22/11 (accord de MOH).** Restent deux gestes de MOH (connecteur MCP, jeton de l’horloge), puis les dossiers.

1. **Clé Gemini : posée par MOH le 22/11.** Pour mémoire : créée sur un autre compte Google que celle de la géopo,
   posée à trois endroits : `cd worker && npx wrangler secret put GEMINI_API_KEY` ; secret
   GitHub `GEMINI_API_KEY` du dépôt `momow-cloud/veille-ecofi` ; `worker/.dev.vars` (ligne prévue
   en commentaire). Sans elle : ni tri, ni « neuf », ni jalons ; le briefing passerait par le
   secours Workers AI seul. Ensuite, relancer **Collecte** puis **Briefing** (onglet Actions).
2. **Phrase de passe admin** : générée par Claude sans affichage et copiée dans le presse-papiers
   de MOH le 22/11 ; à ranger dans son gestionnaire de mots de passe. Si elle est perdue : en
   régénérer une (`npx wrangler secret put APP_PASSPHRASE`).
3. **Connecteur MCP `veille-ecofi`** dans Claude Desktop : URL `…/mcp/<MCP_TOKEN>` copiée dans
   le presse-papiers à la demande de MOH (le jeton n'est gardé nulle part en clair ; s'il est
   perdu, en régénérer un). **Horloge du Worker** : il faut un `GITHUB_DISPATCH_TOKEN` (jeton à
   portée fine, ce seul dépôt, Actions en lecture-écriture) que MOH crée sur GitHub ; d'ici là,
   les cron de GitHub Actions font le travail (variable `HORLOGE` non posée).
4. **À juger par MOH (proposé par Claude le 22/11)** :
   - la liste des **neuf grands dossiers** (`FRONTS`, `shared/src/catalogue.ts`) ;
   - **calendrier : fait le 22/11** (voir Journal). Seule la saison des résultats du 4e trimestre
     (14/01/2027) reste « à vérifier » : la confirmer quand JPMorgan annonce sa date (fin
     décembre). À compléter plus tard : INSEE et Eurostat au-delà de début 2027 (leurs agendas ne
     vont pas plus loin), réunion de décembre 2027 de la Fed (pas encore publiée) ;
   - **séries en flux** (portail de données de la BCE sans clé, FRED avec clé gratuite sans
     carte) : non ajoutées, en attente de son accord ; elles ne sont pas du RSS.
5. Ensuite, comme pour la géopo : **écrire les premiers dossiers** (état des lieux, thèse,
   indicateurs). Sans eux, le briefing sort un digest générique.

## État (22/11/2026)

- **En ligne : https://veille-ecofi.moh-geopo.workers.dev** (même compte Cloudflare que la géopo,
  sous-domaine `moh-geopo`). Worker `veille-ecofi`, version `9321cb98` (22/11), cron `47 */2 * * *`
  et `35 5 * * *`. D1 `veille-ecofi` (WEUR, id `371452f1-…` dans `worker/wrangler.jsonc`),
  migration `0001_init` appliquée (29 tables). Secrets du Worker : `APP_PASSPHRASE`,
  `SESSION_SECRET`, `INGEST_TOKEN`, `MCP_TOKEN`, générés par Claude sans affichage ; pas encore
  `GEMINI_API_KEY` ni `GITHUB_DISPATCH_TOKEN`. Vérifié par appels réels le 22/11 : accueil 200,
  API sans session 401, connexion admin 200, MCP `lire_calendrier` OK.
- **Dépôt privé `momow-cloud/veille-ecofi`**, `main` poussée, CI Tests verte. Secrets GitHub :
  `VEILLE_API_URL`, `VEILLE_INGEST_TOKEN` (pas encore `GEMINI_API_KEY`).
- **Dossier local** `C:\Users\ouakl\Desktop\veille éco`, copie des fichiers suivis de
  `veille-geopo` au commit `8bec72f`, sans historique.
- Noms : paquets `@ecofi/*`, Worker et D1 `veille-ecofi`, `GITHUB_DEPOT`
  `momow-cloud/veille-ecofi`, serveur MCP `veille-ecofi`.
- `worker/.dev.vars` créé (ignoré par git) : `SESSION_SECRET`, `INGEST_TOKEN`, `MCP_TOKEN`
  générés sans affichage ; `APP_PASSPHRASE` est une phrase d'essai **locale**, à ne pas reprendre
  en production ; pas de clé Gemini.
- **Vérifié en local le 22/11** : collecte réelle vers `localhost:8787` (1 491 articles, 80
  sources, 1 échec passager), regroupement en sujets sans Gemini ; rendu contrôlé dans le
  navigateur sur grand écran (accueil, fil terminal, calendrier) et sur mobile 375 px (accueil,
  filtres, grand dossier), en clair et en sombre ; aucune erreur console.
- **180 tests verts** (shared 72, collector 34, worker 50, web 24), typecheck propre.
- Horloges décalées de la géopo : collecte `47 */2 * * *`, briefing `35 5 * * *` (UTC).

## Journal

### 22/11/2026 (fin d'après-midi) — Clé Gemini posée par MOH, premier briefing réel

MOH a posé `GEMINI_API_KEY` (secret GitHub et secret du Worker ; présence vérifiée par le nom
seulement). Collecte relancée (run 45040377848, succès) : tri par `gemini-3.5-flash-lite`,
200 articles jugés, 35 hors champ ; étape « neuf » des sujets en échec (les trois modèles en
HTTP 503 « high demand »), elle sera retentée au passage suivant ; briefing commun et visiteurs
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

## Décisions (et pourquoi)

- **Même architecture que la géopo** (Actions pour la collecte, Worker + D1, auth maison, MCP
  dans le Worker) : mêmes contraintes, mêmes raisons (voir le HANDOFF de la géopo, section
  Décisions). Ressources en ligne toutes distinctes.
- **Le type `Region` garde son nom** (colonne `regions` de D1, filtres, MCP) mais l'interface dit
  « Zones » : renommer la colonne n'apportait rien et touchait toute la pile.
- **Thèmes en deux familles** (`FAMILLES_THEMES`) pour l'affichage ; `THEMES` reste une liste plate
  pour la base et les filtres.
- **Classement par mots-clés, sigles sensibles à la casse** : MES, SEC, BIS… ne comptent qu'en
  majuscules ; Fed, BoJ, BoE qu'avec leur majuscule (« fed » anglais, « mes » possessif).
- **Calendrier statique** (`shared/src/calendrier.ts`) : aucune source ne le publie en RSS et on
  ne scrape pas ; marqué « à vérifier » jusqu'au contrôle. Les échéances des 7 jours entrent dans
  le prompt du briefing, sans section dédiée.
- **Carte retirée sans remplaçant géographique** : la géographie d'un dossier éco-fi n'apporte pas
  ce qu'elle apportait en géopo ; le calendrier prend sa place dans la navigation.
- **Fiches risque pays retirées** (Bpifrance) : propres à la géopo.
- **Sources sans flux direct suivies par Google News** (`site:`) quand c'est utile ; une
  recherche qui ne rend que des mentions (OFCE) ou des titres vides (CEPII) est écartée.
- **Une seule migration initiale** : nouvelle base, l'historique des migrations de la géopo
  n'avait pas de raison d'être rejoué ; la suite part de `0002_….sql`.
- **Accent bleu encre et icône courbe-barres** : distinguer les deux PWA sur le téléphone.
- **Horloges décalées de 30 min** : ne pas lancer les deux collectes à la même minute.

## Faits vérifiés (22/11/2026)

- **Sources** : les 80 de `config/sources.yaml` répondaient au 22/11 (79 avec des articles de
  moins de 7 jours ; le blog de la BCE en a un du 12/11). Flux directs écartés : Banque de France
  (403), FMI (404), OCDE (403), Banque mondiale (illisible), Les Échos (503/403), L'Agefi (404),
  Bruegel (figé depuis août 2026), WSJ (figés en janvier 2025), OFCE (404), CEPII (404), CAE
  (illisible), Comité de Bâle (404), Euronext (pas de flux), BLS (403), Zonebourse (403),
  Euractiv (403).
- **INSEE** : `insee.fr/fr/flux/1` = tous les flux nationaux, `flux/2` = publications nationales,
  `flux/3` = publications conjoncturelles ; `flux/5` figé en 2023.
- **Fed** : flux `press_monetary.xml` confirme la réunion du FOMC des 27-28 octobre 2026.
- **Gemini, Cloudflare** : mêmes paliers gratuits que ceux notés dans le HANDOFF de la géopo
  (14/11/2026) ; pas revérifiés ici.
