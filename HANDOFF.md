# HANDOFF — Veille économique et financière

> **Ce fichier est court exprès** : il est relu au début de chaque session (« reprends »).
> Ordre : Prochaine étape, État, Journal (3 dernières notes, la plus récente en haut),
> Décisions, Faits vérifiés. Règles de mise à jour : `CLAUDE.md`, « Reprise de session ».

## Prochaine étape

**En ligne depuis le 22/11 (accord de MOH).** Restent deux gestes de MOH (connecteur MCP, jeton de l’horloge), puis les dossiers.

1. **Clé Gemini : posée par MOH le 22/11** (autre compte Google que la géopo), comme secret du
   Worker et secret GitHub. Pas dans `worker/.dev.vars` : à y ajouter seulement si MOH veut le tri
   en local. Premier passage complet réussi (voir Journal).
2. **Phrase de passe admin** : choisie par MOH le 22/11 au soir (12 caractères, le minimum),
   posée dans le Worker, connexion en ligne vérifiée (200). Elle a été écrite dans le chat ;
   Claude a conseillé une phrase plus longue. Pour la changer : `npx wrangler secret put
   APP_PASSPHRASE` dans `worker/`.
3. **Connecteur MCP `veille-ecofi`** dans Claude Desktop : **MCP fermé depuis le 22/11 (nuit)**.
   Claude a remplacé `MCP_TOKEN` en ligne, mais la copie dans le presse-papiers a échoué : personne
   ne connaît le jeton actuel (un jeton vide ou court est refusé, vérifié). MOH doit lancer
   lui-même la commande de régénération (README ou réponse de Claude du 22/11), puis coller l'URL
   dans Claude Desktop (Réglages, Connecteurs, connecteur personnalisé). **Horloge du Worker** : il faut un `GITHUB_DISPATCH_TOKEN` (jeton à
   portée fine, ce seul dépôt, Actions en lecture-écriture) que MOH crée sur GitHub ; d'ici là,
   les cron de GitHub Actions font le travail (variable `HORLOGE` non posée).
4. **À juger par MOH (proposé par Claude le 22/11)** :
   - **grands dossiers : mots-clés resserrés le 22/11 (nuit), non déployés** (voir Journal).
     Reste à MOH : un dixième dossier « Dette américaine et Treasuries » ? ;
   - **calendrier : fait le 22/11** (voir Journal). Seule la saison des résultats du 4e trimestre
     (14/01/2027) reste « à vérifier » : la confirmer quand JPMorgan annonce sa date (fin
     décembre). À compléter plus tard : INSEE et Eurostat au-delà de début 2027 (leurs agendas ne
     vont pas plus loin), réunion de décembre 2027 de la Fed (pas encore publiée) ;
   - **séries de la BCE : faites le 23/11, non déployées** (voir Journal). Écran contrôlé.
     Reste : déployer **sur sa demande**
     (`npm run deployer` applique la migration `0002_series` à la D1 distante) ; les chiffres
     arrivent à la collecte suivante. FRED (clé gratuite) : pas fait, à décider.
5. Ensuite, comme pour la géopo : **écrire les premiers dossiers** (état des lieux, thèse,
   indicateurs). Sans eux, le briefing sort un digest générique.

## État (22/11/2026)

- **En ligne : https://veille-ecofi.moh-geopo.workers.dev** (même compte Cloudflare que la géopo,
  sous-domaine `moh-geopo`). Worker `veille-ecofi`, version `9321cb98` (22/11), cron `47 */2 * * *`
  et `35 5 * * *`. D1 `veille-ecofi` (WEUR, id `371452f1-…` dans `worker/wrangler.jsonc`),
  migration `0001_init` appliquée (29 tables) ; `0002_series` en local seulement. Secrets du Worker : `APP_PASSPHRASE`,
  `SESSION_SECRET`, `INGEST_TOKEN`, `MCP_TOKEN`, générés par Claude sans affichage, et
  `GEMINI_API_KEY` posée par MOH ; pas encore `GITHUB_DISPATCH_TOKEN`. Vérifié par appels
  réels le 22/11 : accueil 200,
  API sans session 401, connexion admin 200, MCP `lire_calendrier` OK.
- **Dépôt privé `momow-cloud/veille-ecofi`**, `main` poussée, CI Tests verte. Secrets GitHub :
  `VEILLE_API_URL`, `VEILLE_INGEST_TOKEN`, `GEMINI_API_KEY`.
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
- **194 tests verts** (shared 78, collector 38, worker 54, web 24), typecheck propre (23/11).
- Horloges décalées de la géopo : collecte `47 */2 * * *`, briefing `35 5 * * *` (UTC).

## Journal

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
- **Recherches Google News thématiques (`gn-*`) citées sous le nom de la recherche**, comme la
  géopo : l'éditeur n'est pas gardé (choix de MOH, 22/11).
- **Séries de la BCE, seule exception au RSS** (portail public sans clé, API statistique, pas de cours) : données mensuelles officielles, repère pour le briefing ; dans la collecte des articles, pour ne pas ajouter de workflow. Une panne du portail ne bloque pas la collecte.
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
