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
   ligne** (Worker `9bc6e804`). Écrans encore au
   style éditorial sur grand écran : briefing, semaine, dossiers, grands dossiers.
6. Ensuite, comme pour la géopo : **écrire les premiers dossiers** (état des lieux, thèse,
   indicateurs). Sans eux, le briefing sort un digest générique.

## État (22/11/2026)

- **En ligne : https://veille-ecofi.moh-geopo.workers.dev** (même compte Cloudflare que la géopo,
  sous-domaine `moh-geopo`). Worker `veille-ecofi`, version `9bc6e804` (23/11, nuit), cron `47 */2 * * *`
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
- **195 tests verts** (shared 78, collector 39, worker 54, web 24), typecheck propre (23/11).
- Horloges décalées de la géopo : collecte `47 */2 * * *`, briefing `35 5 * * *` (UTC).

## Journal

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
