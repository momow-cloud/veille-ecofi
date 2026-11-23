# HANDOFF — Veille économique et financière

> **Ce fichier est court exprès** : il est relu au début de chaque session (« reprends »).
> Ordre : Prochaine étape, État, Journal (3 dernières notes, la plus récente en haut),
> Décisions, Faits vérifiés. Règles de mise à jour : `CLAUDE.md`, « Reprise de session ».

## Prochaine étape

**En ligne depuis le 22/11 (accord de MOH).** Reste un geste de MOH (jeton de l’horloge, **devenu urgent** : voir `HANDOFF-archive.md`, note du 23/11 après-midi), puis les dossiers.

1. **Clé Gemini : posée par MOH le 22/11** (autre compte Google que la géopo), comme secret du
   Worker et secret GitHub. Pas dans `worker/.dev.vars` : à y ajouter seulement si MOH veut le tri
   en local. Premier passage complet réussi (voir Journal).
2. **Phrase de passe admin** : choisie par MOH le 22/11 au soir (12 caractères, le minimum),
   posée dans le Worker, connexion en ligne vérifiée (200). Elle a été écrite dans le chat ;
   Claude a conseillé une phrase plus longue. Pour la changer : `npx wrangler secret put
   APP_PASSPHRASE` dans `worker/`.
3. **Connecteur MCP `veille-ecofi`** dans Claude Desktop : **rouvert par MOH, vérifié le 23/11**
   (`lire_indicateurs` répond depuis Claude Code : 10 séries, relevé du 23/11 14:00 UTC).
   **Horloge du Worker** : il faut un `GITHUB_DISPATCH_TOKEN` (jeton à
   portée fine, ce seul dépôt, Actions en lecture-écriture) que MOH crée sur GitHub ; d'ici là,
   les cron de GitHub Actions font le travail (variable `HORLOGE` non posée).
4. **À juger par MOH (proposé par Claude le 22/11)** :
   - **grands dossiers : mots-clés resserrés le 22/11 (nuit), déployés le 23/11** avec les séries.
     Reste à MOH : un dixième dossier « Dette américaine et Treasuries » ? ;
   - **calendrier : fait le 22/11** (voir Journal). Seule la saison des résultats du 4e trimestre
     (14/01/2027) reste « à vérifier » : la confirmer quand JPMorgan annonce sa date (fin
     décembre). À compléter plus tard : INSEE et Eurostat au-delà de début 2027 (leurs agendas ne
     vont pas plus loin), réunion de décembre 2027 de la Fed (pas encore publiée) ;
   - **séries de la BCE : en ligne le 23/11**, chiffres relevés. À juger : sur mobile, les 10
     cartes passent avant les échéances (replier ?). FRED (clé gratuite) : pas fait, à décider.
5. **Terminal façon Bloomberg** (23/11, nuit) : en ligne avec la deuxième passe (en-têtes de
   colonnes, agenda, bandeau du détail), Worker `ff4afa34`. **Calendrier en mode terminal : en
   ligne** (Worker `9bc6e804`). **Graphiques des séries de la BCE : en ligne**
   (Worker `d5f09880`). **Volume du fil par thème (accueil) : en ligne** (Worker `3a965815`). **Historique long des séries et choix de durée : en ligne** (Worker `95e69cba`, historique écrit le 23/11). Écrans encore au
   style éditorial sur grand écran : briefing, semaine, dossiers, grands dossiers.
6. Ensuite, comme pour la géopo : **écrire les premiers dossiers** (état des lieux, thèse,
   indicateurs). Sans eux, le briefing sort un digest générique.

## État (22/11/2026)

- **En ligne : https://veille-ecofi.moh-geopo.workers.dev** (même compte Cloudflare que la géopo,
  sous-domaine `moh-geopo`). Worker `veille-ecofi`, version `95e69cba` (23/11, nuit), cron `47 */2 * * *`
  et `35 5 * * *`. D1 `veille-ecofi` (WEUR, id `371452f1-…` dans `worker/wrangler.jsonc`),
  migration `0001_init` appliquée (29 tables) et `0002_series` (23/11). Secrets du Worker : `APP_PASSPHRASE`,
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
- **209 tests verts** (shared 78, collector 40, worker 55, web 35), typecheck propre (23/11).
- Horloges décalées de la géopo : collecte `47 */2 * * *`, briefing `35 5 * * *` (UTC).

## Journal

### 23/11/2026 (soir tard) — 9 séries de plus (local, pas déployé)

MOH : « d'autres courbes du genre EUR/USD ». Ajoutées dans `shared/src/series.ts` (clés vérifiées par appel réel le 23/11) : taux à 10 ans France, Allemagne, Italie (taux de convergence, moyennes mensuelles), euro contre dollar, livre, franc suisse, yen, yuan (**moyennes mensuelles** du taux de référence BCE : pas de cours en temps réel), chômage zone euro. Champ `famille` (5 familles, titres à l'écran), unité `devise` (écart en % relatif). La collecte relève une moitié des séries par passage, à tour de rôle (`seriesDuPassage`) ; relevé historique : budget 8 min, job 12 min. Taux de change effectif : aucune clé n'a répondu, pas repris. Essai local : 19 séries, 6 453 observations ; terminal 1440 px sombre contrôlé ; colonne « Dernier » élargie (CHF passait à la ligne), correction **non revérifiée** à l'écran, mobile non revérifié. 209 tests verts, typecheck propre. **Pas poussé ni déployé** ; après déploiement, relancer le workflow « Historique des séries ».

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
