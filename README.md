# Veille économique et financière

Outil de veille personnel : un fil d'actualité économique et financière unifié (80 sources RSS vérifiées, en français et en anglais), un briefing quotidien rédigé par IA qui ne te donne que **ce qui a changé** par rapport à ce que tu sais déjà (macro d'un côté, marchés et finance de l'autre), des dossiers suivis, un calendrier des échéances, un atelier pour éprouver tes analyses, et un serveur MCP pour que Claude ou Hermes Agent puissent fouiller ta base et y écrire des notes.

**Outil d'analyse, pas de conseil** : l'IA n'émet jamais de recommandation d'achat, de vente ou d'allocation, ni d'objectif de cours. Elle analyse des mécanismes, des acteurs, des risques.

Coût : **0 €**, sans carte bancaire (GitHub, Cloudflare Workers + D1, Gemini via Google AI Studio).

Ce projet est une copie adaptée de la veille géopolitique (dépôt `veille-geopo`) : même architecture, mais un Worker, une base, des secrets, un dépôt et une clé Gemini à lui.

**En ligne** : https://veille-ecofi.moh-geopo.workers.dev (dépôt privé `momow-cloud/veille-ecofi`, base D1 `veille-ecofi`). La section 3 garde la procédure complète pour une réinstallation.

---

## Sommaire

1. [Comment c'est construit](#1-comment-cest-construit)
2. [Essayer en local](#2-essayer-en-local)
3. [Déployer, pas à pas](#3-déployer-pas-à-pas)
4. [Installer l'app sur téléphone et ordinateur](#4-installer-lapp-sur-téléphone-et-ordinateur)
5. [Brancher Claude ou Hermes Agent (MCP)](#5-brancher-claude-ou-hermes-agent-mcp)
6. [Utilisation au quotidien](#6-utilisation-au-quotidien)
7. [Faire évoluer le projet](#7-faire-évoluer-le-projet)
8. [Sécurité, droits d'auteur, limites](#8-sécurité-droits-dauteur-limites)

---

## 1. Comment c'est construit

```
            toutes les 2 h                          ┌───────────────────────────────┐
 GitHub Actions ─────────────► flux RSS             │  Cloudflare Worker            │
 (dépôt privé)   collecte, tri, extraits ─────────► │  • API privée (/api)          │
                 POST /api/ingest (jeton)           │  • base D1 (SQLite + FTS5)    │
                                                    │  • serveur MCP (/mcp)         │
 chaque matin    lit le contexte, appelle Gemini    │  • sert la PWA (web/dist)     │
 GitHub Actions ─────────────────────────────────►  └──────────────┬────────────────┘
                 POST /api/ingest/briefing                         │
                                                     téléphone, PC, Mac (PWA)
                                                     Claude, Hermes (MCP)
```

| Dossier | Rôle |
|---|---|
| `config/sources.yaml` | La liste des sources, avec en pied celles qui ont été écartées et pourquoi. |
| `shared/` | Modèle de données (zod), classement par zone et thème, catalogue, calendrier, consignes envoyées à l'IA, client Gemini. Partagé par tout le reste. |
| `collector/` | Scripts Node exécutés par GitHub Actions : collecte RSS (`main.ts`), regroupement en sujets (`regroupement.ts`), briefing (`briefing.ts`), jalons des grands dossiers (`chronologie.ts`), vérification des sources (`scripts/verifier-sources.ts`). |
| `worker/` | Le Worker Cloudflare : API, authentification, base D1, serveur MCP. |
| `web/` | La PWA : React 19, Vite, Tailwind 4. |
| `.github/workflows/` | Collecte (toutes les 2 h, à la 47e minute), briefing (5 h 35 UTC), chronologies, tests. |

**Pourquoi la collecte n'est pas dans Cloudflare ?** Le plan gratuit des Workers limite le temps de calcul à 10 ms par exécution et à 50 requêtes sortantes. Analyser 80 flux XML n'y tient pas. GitHub Actions n'a pas ces limites ; un dépôt **privé** dispose de 2 000 minutes gratuites par mois, **partagées entre tous les dépôts privés du compte** (la veille géopolitique en consomme aussi).

**Pourquoi pas d'IA pour classer les articles ?** Le classement par zone et par thème se fait par mots-clés (`shared/src/taxonomie.ts`). C'est gratuit, instantané et prévisible, et ça laisse le quota Gemini au tri, aux sujets, au briefing et à l'atelier.

---

## 2. Essayer en local

Prérequis : **Node.js 24 ou plus** ([nodejs.org](https://nodejs.org)) et git.

```bash
npm install
```

Crée le fichier des secrets locaux à partir du modèle, puis remplace les valeurs :

```bash
cp worker/.dev.vars.exemple worker/.dev.vars
```

Construis le front et lance le Worker local (base D1 locale incluse) :

```bash
npm run dev
```

L'app est sur http://localhost:8787, avec la phrase de passe de `worker/.dev.vars`. Pour la remplir avec de vrais articles, ouvre un second terminal (PowerShell) :

```powershell
$env:VEILLE_API_URL = "http://localhost:8787"; $env:VEILLE_INGEST_TOKEN = "<INGEST_TOKEN de .dev.vars>"; npm run collecter
```

Puis, pour regrouper les articles en sujets :

```powershell
npm run sujets
```

Pour un essai de collecte sans rien envoyer :

```bash
npm run collecter -- --a-sec
```

Pour relever tout l'historique des séries (BCE, FRED ; fait chaque dimanche par le workflow **Historique des séries**, ou à la main : onglet Actions > Historique des séries > Run workflow) :

```bash
npm run historique-series -- --a-sec   # sans --a-sec : envoie au Worker
```

Pour vérifier toutes les sources par un appel réel (HTTP, articles de moins de 7 jours, date du plus récent) :

```bash
npm run verifier-sources
```

Pour travailler sur l'interface avec rechargement instantané, garde `npm run dev` lancé et ouvre en plus `npm run dev:web` (http://localhost:5173, l'API passe par le Worker local).

Tests et vérification des types (`npm run build -w web` d'abord, sinon le test « sert la PWA » échoue) :

```bash
npm test
```

```bash
npm run typecheck
```

---

## 3. Déployer, pas à pas

Compte environ 30 minutes la première fois. Aucune étape ne demande de carte bancaire.

### 3.1 Générer quatre secrets

Tu as besoin de trois longues chaînes aléatoires et d'une phrase de passe, **différentes de celles de la veille géopolitique**. Pour chaque chaîne :

```bash
node -e "console.log(crypto.randomBytes(32).toString('base64url'))"
```

| Nom | À quoi il sert |
|---|---|
| `APP_PASSPHRASE` | Ta phrase de passe (compte administrateur). Longue (12 caractères minimum). Les phrases des membres et des visiteurs se créent ensuite dans l'app, page **Comptes**. |
| `SESSION_SECRET` | Signe les cookies de connexion et les empreintes des phrases des membres. **Le changer invalide toutes les sessions et toutes les phrases des membres et visiteurs.** |
| `INGEST_TOKEN` | Autorise GitHub Actions à écrire dans ta base. |
| `MCP_TOKEN` | Autorise Claude, Hermes et les autres clients MCP. |

### 3.2 Créer le dépôt GitHub (privé)

1. Crée le dépôt `veille-ecofi` sur le compte `momow-cloud`, en **Private**, sans option d'initialisation.
2. Envoie le code :

```bash
git remote add origin git@github.com:momow-cloud/veille-ecofi.git && git push -u origin main
```

Les secrets ne partent pas : `worker/.dev.vars` est exclu par `.gitignore`.

### 3.3 Cloudflare : base de données, Worker

1. Connecte l'outil en ligne de commande au compte Cloudflare (le même que la géopo convient, le Worker et la base sont distincts) :

```bash
npx wrangler login
```

2. Crée la base de données :

```bash
npx wrangler d1 create veille-ecofi
```

La commande affiche un `database_id`. Copie-le dans `worker/wrangler.jsonc` (champ `database_id`). Pour la base actuelle, c'est déjà fait.

3. Enregistre les secrets dans le Worker `veille-ecofi` (chaque commande demande la valeur) :

```bash
cd worker && npx wrangler secret put APP_PASSPHRASE
```

```bash
npx wrangler secret put SESSION_SECRET
```

```bash
npx wrangler secret put INGEST_TOKEN
```

```bash
npx wrangler secret put MCP_TOKEN
```

Si `wrangler` répond que le Worker n'existe pas encore, accepte de le créer.

4. Déploie, depuis la racine du projet :

```bash
cd .. && npm run deployer
```

Cette commande construit le front, crée les tables dans D1 et publie le Worker, à une adresse du type `https://veille-ecofi.<ton-sous-domaine>.workers.dev`.

### 3.4 Clé Gemini (gratuite, compte Google dédié)

La veille éco-fi a **sa propre clé**, créée sur **un autre compte Google** que celle de la géopo : les quotas gratuits sont par projet Google, et un compte à part évite que les deux veilles se les disputent.

1. Sur [aistudio.google.com](https://aistudio.google.com), avec le compte Google dédié : **Get API key**, **Create API key**. N'active pas la facturation.
2. Pose-la à trois endroits :
   - en local, dans `worker/.dev.vars` : `GEMINI_API_KEY="…"` ;
   - dans le Worker : `cd worker && npx wrangler secret put GEMINI_API_KEY` ;
   - dans GitHub : secret `GEMINI_API_KEY` (étape suivante).

Quotas : Google ne publie plus de chiffres pour le palier gratuit (visibles dans AI Studio, *Rate limits*). Le code essaie les modèles dans l'ordre de `GEMINI_MODELS` (`worker/wrangler.jsonc`) et passe au suivant quand l'un est saturé. **Secours** : quand tous échouent, l'appel passe à **Cloudflare Workers AI** (Mistral Small 3.1), inclus dans le compte Cloudflare gratuit, sans configuration.

### 3.5 Secrets GitHub et première collecte

Dans le dépôt : **Settings**, **Secrets and variables**, **Actions**, **New repository secret** :

| Secret | Valeur |
|---|---|
| `VEILLE_API_URL` | L'adresse du Worker, sans slash final (`https://veille-ecofi.xxx.workers.dev`) |
| `VEILLE_INGEST_TOKEN` | La même valeur que `INGEST_TOKEN` |
| `GEMINI_API_KEY` | La clé Gemini du compte Google dédié |

Lance ensuite la première collecte : onglet **Actions**, workflow **Collecte**, **Run workflow**. Puis **Briefing** de la même façon pour ne pas attendre le lendemain.

### 3.6 Horloge fiable : le Worker lance les workflows

Les cron de GitHub Actions sautent parfois des passages. Le Worker déclenche donc lui-même **Collecte** (toutes les 2 h, à la 47e minute) et **Briefing** (5 h 35 UTC), par l'API GitHub ; ces heures sont décalées d'une demi-heure par rapport à la veille géopolitique. Il lui faut un jeton GitHub :

1. Sur GitHub : **Settings**, **Developer settings**, **Fine-grained tokens**, **Generate new token**. **Repository access** : le seul dépôt `veille-ecofi`. **Permissions** : *Actions* en **Read and write**. Expiration : un an au plus.
2. Pose-le dans le Worker :

```bash
cd worker && npx wrangler secret put GITHUB_DISPATCH_TOKEN
```

3. Quand une collecte lancée par le Worker est apparue dans **Actions**, coupe le cron de GitHub : variable de dépôt `HORLOGE` = `worker`.

### 3.7 Le briefing par mail (facultatif, par un Gmail dédié)

Chacun peut recevoir le briefing chaque matin : bloc **Par mail** en bas de la page Briefing (téléphone et mode terminal), adresse confirmée par un lien, désinscription en un clic dans chaque mail. L'abonnement est **par adresse** : plusieurs personnes peuvent s'inscrire depuis le compte visiteur partagé, et aucune ne voit les adresses des autres (un visiteur ne voit que le formulaire, se désinscrit par le lien de ses mails). Une adresse inscrite depuis un compte visiteur reçoit la version sans tes dossiers ; depuis ton compte ou celui d'un membre, la version commune. La page **Comptes** donne le nombre d'abonnés par compte, jamais les adresses. Le Worker envoie dès que le collecteur dépose le briefing du jour, une seule fois par adresse et par jour, depuis l'adresse Gmail de la veille éco (serveur SMTP de Google). Sans configuration, le bloc n'apparaît pas.

Le compte Gmail est **distinct de celui de la veille géopolitique** (choix du 05/12/2026) : expéditeur et limites d'envoi séparés.

1. Crée le compte Google (par exemple « Veille éco ») ; dans **Sécurité**, active la **validation en deux étapes**.
2. Puis [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) : crée un mot de passe d'application (nom : « Veille éco »). Google affiche 16 lettres, une seule fois.
3. Pose l'adresse et ce mot de passe dans le Worker de la veille éco (colle chaque valeur quand on te la demande), puis déploie (la migration `0003_abonnements` part avec) :

```bash
cd worker && npx wrangler secret put GMAIL_ADRESSE
npx wrangler secret put GMAIL_MOT_DE_PASSE
cd .. && npm run deployer
```

Facultatif : le nom affiché de l'expéditeur, dans `vars` de `worker/wrangler.jsonc` (`"COURRIEL_NOM": "Veille économique et financière"`, valeur par défaut).

Limites : environ 500 mails par jour chez Gmail, 100 envois par briefing côté Worker. Les abonnés voient l'adresse Gmail d'envoi. Si le mot de passe d'application est révoqué (ou le mot de passe Google changé), les envois échouent : refais-en un et repose `GMAIL_MOT_DE_PASSE`. Un envoi raté est dans les logs du Worker (« Briefing par mail non envoyé »).

---

## 4. Installer l'app sur téléphone et ordinateur

L'app est une PWA (icône bleue, courbe et barres, pour la distinguer de la géopo) :

- **iPhone** : Safari, **Partager**, **Sur l'écran d'accueil**.
- **Android** : Chrome, menu **⋮**, **Installer l'application**.
- **Windows** (Chrome ou Edge) et **Mac** (Chrome) : icône d'installation dans la barre d'adresse.

La session dure 90 jours par appareil.

---

## 5. Brancher Claude ou Hermes Agent (MCP)

L'adresse du serveur MCP est `https://veille-ecofi.<sous-domaine>.workers.dev/mcp`, avec l'en-tête `Authorization: Bearer <MCP_TOKEN>`.

**Outils exposés** : `rechercher_articles`, `lire_briefing`, `lire_grand_dossier` (fond, « L'essentiel », grands moments), `lire_semaine`, `lire_calendrier` (échéances à venir), `lire_indicateurs` (dernières clôtures de marché, chiffres de la BCE, courbes des taux, taux directeurs des banques centrales), `lister_dossiers`, `lire_dossier`, `creer_dossier`, `modifier_dossier`, `supprimer_dossier`, `lister_notes`, `ajouter_note`, `etat_des_sources`.

**Claude Code** :

```bash
claude mcp add --transport http veille-ecofi https://<ton-worker>.workers.dev/mcp --header "Authorization: Bearer <MCP_TOKEN>"
```

**Claude Desktop ou claude.ai** (connecteur personnalisé, nommé par exemple `veille-ecofi` pour le distinguer du connecteur `veille` de la géopo) : URL `https://<ton-worker>.workers.dev/mcp/<MCP_TOKEN>`. Ne partage pas cette URL ; si elle fuit, change `MCP_TOKEN`.

**Hermes Agent** (`~/.hermes/config.yaml`) :

```yaml
mcp_servers:
  veille-ecofi:
    url: "https://<ton-worker>.workers.dev/mcp"
    headers:
      Authorization: "Bearer <MCP_TOKEN>"
```

Pour lire un article en entier, passe par Firecrawl Local en MCP, à côté de ce connecteur, hors de l'outil : rien du texte n'entre dans la base.

---

## 6. Utilisation au quotidien

### Comptes : toi, des membres, des visiteurs

La phrase de passe tapée à la connexion décide du compte (pas de nom d'utilisateur).

- **Toi (administrateur)** : ta phrase est `APP_PASSPHRASE`. Tu vois tout, et la page **Comptes**.
- **Membres** : leurs **propres** dossiers, notes, analyses, favoris et lecture de la semaine ; **Les autres** montre les analyses publiées des autres.
- **Visiteurs** : accueil, fil, briefing (version sans tes dossiers), catalogue, calendrier, chiffres, communiqués, semaine et grands dossiers, en lecture seule.

### L'accueil

**Briefing**, **À chaud** (les trois affaires les plus actives), **Le fil du jour**, puis les **grands dossiers en cours** (cycle de taux de la Fed et de la BCE, dette et budget de la France, droits de douane américains, Chine, crédit privé, IA et valorisations, Japon, pétrole et gaz, indépendance de la Fed ; liste dans `FRONTS`, `shared/src/catalogue.ts`), une tuile par **zone** et par **thème** (familles Économie et Finance) avec le volume sur 24 h, le **volume du fil par thème** (graphique, voir plus bas), tes **dossiers**, et les autres écrans.

**Volume du fil par thème** : le nombre d'articles par jour de chaque thème (moyenne sur sept jours, jusqu'à la veille), sur 30, 90 ou 180 jours ou un an, ou leur **part du fil** (rapportée au total du jour, pour ne pas confondre un thème qui monte avec une grosse collecte). Les trois thèmes les plus présents sont tracés d'office ; on en choisit jusqu'à quatre. Le survol donne le compte brut du jour. Le graphique commence au premier jour où la base a des articles : il ne remonte pas plus loin que la base (créée le 22/11/2026, articles gardés un an).

### Zones et thèmes

- **Zones** : zone euro, France, Allemagne, Royaume-Uni & Suisse, États-Unis, Chine, Japon, émergents, monde & multilatéral.
- **Économie** : politique monétaire, inflation, croissance & conjoncture, emploi & salaires, finances publiques & dette souveraine, commerce & droits de douane, énergie & matières premières, industrie & chaînes de valeur, fiscalité, immobilier.
- **Finance** : marchés actions, taux & obligations, crédit & dette privée, change, banques & stabilité financière, assurance, gestion d'actifs & private equity, fusions-acquisitions & introductions en bourse, résultats d'entreprises, régulation & supervision, crypto-actifs & monnaies numériques de banque centrale.

Le classement est fait par mots-clés FR et EN. Les sigles ambigus (MES, SEC, BIS…) ne comptent qu'en majuscules, et « Fed », « BoJ », « BoE » qu'avec leur majuscule.

### Le fil : du jour, du moment, tout

- **Du jour** : les dernières 24 heures, une ligne par sujet.
- **Du moment** : les affaires d'au moins 3 articles de 2 sources qui ont bougé en 7 jours.
- **Tout** : le fil complet.

Sur un écran de 1024 px ou plus, le fil devient un **terminal** en trois colonnes (dossiers, zones et thèmes à gauche ; une ligne par sujet au centre ; le sujet sélectionné à droite).

En haut de l'écran, une **barre d'état** donne l'heure, l'état des sources, la dernière collecte, le briefing du jour, les derniers chiffres et la prochaine échéance. Les boutons **1J, 1S, 1M, 1A** choisissent la période des écarts affichés à côté des chiffres (le choix est gardé sur l'appareil) ; une série mensuelle n'a pas d'écart sur une séance : elle montre alors l'écart avec le mois précédent, et la bulle de chaque chiffre dit toujours ce qui est comparé.

### Le tri économique et financier

À chaque collecte, Gemini (*flash-lite*) lit le titre et l'extrait des nouveaux articles des **médias** et écarte ce qui n'a pas de portée économique ou financière : faits divers, sport, culture, conseils d'épargne aux particuliers, publireportages, « trois actions à acheter ». Les institutions, revues et think tanks sont gardés d'office. Rien n'est supprimé : les articles écartés restent visibles dans **Écartés**.

### Le briefing

Chaque matin : **L'essentiel**, **Macro** (banques centrales, inflation, croissance, finances publiques, commerce, énergie), **Marchés et finance** (taux, crédit, change, banques, opérations, résultats, régulation), **Dossiers suivis** (si tu en as), **Signaux faibles**, **Désaccords entre sources** (seulement si deux sources distinctes divergent sur un même fait), **Angles possibles**. Il reçoit aussi les **échéances des sept prochains jours** du calendrier, et y rattache les articles qui en parlent, ainsi que les **derniers chiffres** (clôtures de marché, séries de la BCE) comme repère (jamais comme une nouvelle).

**Commence par les dossiers.** Un dossier, c'est un sujet suivi, des mots-clés, un **état des lieux** (ce que tu sais déjà), ta **thèse** et **ce qui te ferait changer d'avis** (indicateurs). Sans état des lieux, le briefing retombe dans le résumé générique. La **grille** rappelle les dimensions à couvrir : acteurs, mécanismes de transmission, ordres de grandeur, ce que les prix intègrent, institutions et règles, économie politique, contagion, calendrier.

### Le calendrier

L'écran **Calendrier** liste les échéances à venir par mois (réunions de banques centrales, publications statistiques, saisons de résultats, étapes budgétaires), puis celles des quinze derniers jours. Aucune source ne publie ce calendrier en RSS : il est **tenu à la main** dans `shared/src/calendrier.ts`, une fois par an pour les banques centrales, à partir des calendriers officiels (liens en bas de l'écran). Une date non contrôlée porte la mention **à vérifier**, dans l'écran comme dans le briefing.

### Les chiffres

L'écran **Chiffres**, séparé du calendrier (dans la colonne de navigation sur grand écran, en raccourci sur l'accueil sur téléphone), donne d'abord les **dernières clôtures de marché**, relevées à chaque collecte sur **FRED** (Fed de Saint-Louis, fichier CSV public, sans clé) : S&P 500, Nasdaq Composite, Dow Jones, Nikkei 225, VIX, **bitcoin et ether** (Coinbase, en dollars), pétrole Brent et WTI, gaz Henry Hub, taux à 2 et 10 ans des États-Unis ; environ trois ans d'historique (deux pour les crypto-actifs), l'écart sur une séance et sur un an. Ce sont des clôtures, au mieux celles de la veille, jamais des cours en temps réel ; pas de clôtures du CAC 40, du DAX ni de l'or : FRED ne les a pas, Boursorama et Euronext interdisent la récupération automatique et la rediffusion, la série de la Banque de France est arrêtée depuis 2024. À la place, la famille **Actions européennes** donne les indices de cours des actions de l'**OCDE** (API publique sans clé, réutilisation permise en citant la source) pour la France, l'Allemagne, la zone euro, l'Italie et le Royaume-Uni : des moyennes mensuelles (base 2015 = 100), pas des clôtures, avec un historique depuis 1976 (zone euro : 1986). Viennent ensuite les **derniers chiffres de la zone euro**, relevés à chaque collecte sur le portail de données de la BCE (sans clé, ce n'est pas du RSS mais une API statistique publique) : taux de la facilité de dépôt, inflation totale, sous-jacente, des services et de l'énergie, M3, crédit aux entreprises et aux ménages, coût du crédit. Pour chaque série : la dernière valeur, l'écart sur un mois et sur un an, une petite courbe sur deux ans (un an de séances pour les clôtures). Un toucher (ou un clic) sur une série ouvre son **graphique**, sur 1, 2, 5, 10 ou 20 ans ou tout l'historique (M3 depuis 1981, inflation depuis 1997, taux de dépôt depuis 1999) ; en mode terminal, le graphique occupe la colonne de droite, et le « + » d'une ligne y superpose la série (quatre au plus ; le taux de dépôt en escalier). Ce sont des statistiques mensuelles, pas des cours. La liste est dans `shared/src/series.ts`. La collecte ne relève que les derniers mois (le portail est lent) ; l'historique complet arrive par le workflow **Historique des séries**, chaque dimanche.

Le panneau **Banques centrales** (onglet à droite en mode terminal, section sous la courbe sur téléphone) donne le taux directeur de 38 banques centrales publié par la **BRI** (Banque des règlements internationaux, API publique sans clé, un seul appel pour toutes) : le niveau, la date et l'ampleur du dernier mouvement, la variation sur douze mois, et en tête la synthèse du cycle (combien sont plus haut, plus bas ou inchangées sur douze mois, hausses et baisses des trente derniers jours). Filtre économies avancées / émergentes. États-Unis : milieu de la fourchette des fonds fédéraux ; zone euro : taux de refinancement principal (le taux de dépôt est dans les chiffres). La liste est dans `shared/src/banques.ts`.

Le panneau **Mouvements** (onglet à droite du graphique en mode terminal, première section sur téléphone) classe les séries par l'ampleur de leur dernière variation rapportée à leurs variations habituelles, en **écarts-types** (σ) : rendement pour un prix ou un indice, écart en points pour un taux, comparé aux 250 séances ou aux 60 mois précédents. À partir de 2 σ, le mouvement est hors norme, marqué en couleur. Ouvrir une ligne affiche **ce que le fil en dit** : les articles qui citent la série autour de la séance (la veille et les trois jours suivants), pendant le mois pour une moyenne mensuelle (change, taux à 10 ans), ou du 25 du mois à la fin du mois suivant pour une statistique (inflation, M3). L'outil n'explique rien lui-même, et s'il ne trouve aucun article il le dit. Les mouvements hors norme entrent aussi dans le contexte du briefing (Gemini rapporte la cause donnée par les sources, sans en inventer) et dans `lire_indicateurs` (MCP). Les mots-clés de chaque série sont dans `shared/src/mouvements.ts`.

La **carte thermique** (onglet « Carte » à droite en mode terminal, section sous les mouvements sur téléphone) montre toutes les séries en tuiles, par famille, colorées selon leur variation sur une séance, une semaine, un mois ou un an (1 J, 1 S, 1 M, 1 A ; les séries mensuelles de la BCE et de l'OCDE seulement sur un mois et un an). Bleu pour une hausse, ambre pour une baisse : ni vert ni rouge, une hausse du VIX ou des taux n'est ni bonne ni mauvaise. La couleur est d'autant plus soutenue que le mouvement est grand **pour cette série**, en écarts-types de ses variations de même horizon (pleine à 3 σ). Une tuile pâle signale une série en retard de plus de sept jours ; en mode terminal, une tuile ouvre le graphique de la série. Le calcul est dans `shared/src/carte.ts`.

Le panneau **Positionnement** (onglet à droite en mode terminal, section sous les banques centrales sur téléphone) suit les spéculateurs sur 21 marchés à terme américains (devises contre dollar, Treasuries, S&P 500, Nasdaq, Dow Jones, VIX, pétrole, gaz, or, argent, cuivre, bitcoin, ether), d'après le rapport hebdomadaire **Commitments of Traders** de la **CFTC** (API publique sans clé, version « Legacy », futures seuls, un seul appel pour tous les marchés) : la position nette des non-commerciaux en contrats, sa variation sur la semaine, et un **indice sur trois ans** (0 = la position la plus vendeuse des 156 dernières semaines, 100 = la plus acheteuse). Sous 10 ou au-dessus de 90, le marché est à un extrême, marqué en couleur ; un filtre ne montre que ceux-là. Les positions sont arrêtées le mardi et publiées le vendredi. Les extrêmes entrent dans le contexte du briefing (en signal faible, seulement si un article touche le marché) et dans `lire_indicateurs` (MCP). La liste des marchés est dans `shared/src/cftc.ts` ; la collecte relève les huit dernières semaines, le workflow **Historique des séries** dix ans.

La famille **Stress et financement** suit l'indice de stress financier de l'**OFR** (Office of Financial Research, Trésor américain : 33 marchés, au-dessus de 0 un stress supérieur à la moyenne, CSV public quotidien), le **SOFR** et le taux des réserves de la Fed (**IORB**) ; un SOFR au-dessus de l'IORB signale des tensions sur le marché du repo. Superposer les deux au graphique montre ces épisodes.

La **courbe des taux** est en tête de l'écran sur téléphone, et dans l'onglet « Courbe des taux » à droite en mode terminal. Deux courbes : celle des **États-Unis** (Treasuries de 1 mois à 30 ans, FRED) et celle de la **zone euro** (emprunts d'État notés AAA, taux au comptant de 3 mois à 30 ans, portail de la BCE), à la dernière séance et, au choix, il y a une semaine, un mois et un an. Sous le graphique : le taux de chaque maturité et son écart en points de base, puis les pentes 10 ans − 2 ans et 10 ans − 3 mois. Les maturités sont dans `shared/src/courbes.ts` ; la collecte les relève comme les autres séries.

### Les communiqués

L'écran **Communiqués** montre ce qui a changé d'un communiqué de politique monétaire au suivant, pour la **BCE** et la **Fed** (FOMC) : deux communiqués au choix (par défaut les deux derniers), le texte du plus récent avec les passages **retirés barrés** et les passages **ajoutés soulignés**, le nombre de paragraphes et de mots qui ont changé, et l'option « Changements seuls ». BCE : l'anglais par défaut, parce que c'est la version qui fait foi, ou le français ; la Fed ne publie qu'en anglais. Les textes sont lus à la demande sur le site de la banque (rien n'est enregistré dans la base) et gardés quelque temps en mémoire et dans le navigateur. La BCE demande cinq secondes entre deux requêtes : la première lecture prend 10 à 15 secondes. Le code est dans `shared/src/communiques.ts` (lecture et comparaison) et `worker/src/communiques.ts` (appels aux sites).

### Les grands dossiers

Chaque grand dossier a sa page en quatre onglets : **Situation** (« L'essentiel » et les grands moments), **Chronologie**, **Presse**, **Fond** (acteurs avec objectif, fonction de réaction, leviers et contraintes ; mécanismes ; N.B. historiques ; lectures qui s'opposent). Les jalons viennent de la veille (deux fois par jour), de toi, de la mémoire de Gemini (à vérifier) ou de la presse pour la période fin 2024 – octobre 2026 (recherches Google News datées, requêtes dans `collector/src/rattrapage.ts`). L’onglet **Fond** s’écrit **d’office** : à chaque collecte, le Worker en rédige un pour un grand dossier qui n’en a pas, ou dont le fond a dépassé son délai (13 jours pour le cycle de taux et la dette française, 14 pour les deux suivants, et ainsi de suite jusqu’à 17 pour la Fed ; `joursFraicheurFond`, `shared/src/catalogue.ts`), pour que les fiches ne se refassent pas toutes le même jour. La page la signale « à refaire » au même délai ; « Refaire » en demande une nouvelle sans attendre. Le workflow **Chronologies**, lancé à la main, les fait toutes d’un coup (historiques, rattrapage, puis fonds).

### Le catalogue

Des cibles prêtes, par famille : grands dossiers, zones, banques centrales, institutions & régulateurs, pays, secteurs (banques françaises, majors pétrolières, luxe, automobile, semi-conducteurs…), opérations & événements de crédit (introductions en bourse, fusions, private equity, défauts, notations, or, stablecoins), thèmes. Dans une même famille, les cibles s'additionnent ; entre familles, elles se croisent.

### L'atelier

L'IA éprouve ton analyse, elle ne la rédige pas : **Deux plans possibles**, **Avocat du diable**, **Angles peu traités**, **Angles morts**, **Qu'est-ce que j'oublie ?** (la grille, dimension par dimension), **Précédents historiques** (cycles, crises, chocs). **La semaine** relie les affaires des sept derniers jours et propose trois angles à écrire. Les visiteurs, eux, reçoivent une **synthèse rédigée** de l’actualité économique et financière de la semaine, pour un public non spécialiste : chapeau, sommaire, six à neuf blocs en prose sous des intertitres éditoriaux, « Ne pas oublier », « Bonnes nouvelles », sans référence dans le texte ni conseil d’investissement (`promptSynthese`, `shared/src/prompts.ts`). Le premier visiteur de la semaine l’écrit, les autres la lisent.

### Sources

L'écran **Sources** montre l'état de chaque flux (vert, orange sans article depuis 7 jours, rouge en panne), le bilan des avis « Utile ? » sur les sorties de l'IA, et l'export JSON de tes notes et analyses.

---

## 7. Faire évoluer le projet

| Tu veux… | Où |
|---|---|
| Ajouter ou retirer une source | `config/sources.yaml`, puis `npm run verifier-sources` : une source n'entre qu'après un appel réel réussi. |
| Améliorer le classement zone/thème | `shared/src/taxonomie.ts` (mots-clés, sigles sensibles à la casse) |
| Régler une cible du catalogue ou un grand dossier | `shared/src/catalogue.ts` ; requêtes de rattrapage dans `collector/src/rattrapage.ts` |
| Ajouter une série de la BCE, de FRED ou de l'OFR | `shared/src/series.ts` (clé SDMX, identifiant FRED ou colonne du CSV de l'OFR, vérifié par un appel réel) |
| Ajouter une banque centrale | `shared/src/banques.ts` (`BANQUES_CENTRALES`, code pays de la BRI vérifié par un appel réel) |
| Ajouter une maturité à une courbe des taux | `shared/src/courbes.ts` (`SERIES_COURBES` et les `points` de la courbe) |
| Tenir le calendrier | `shared/src/calendrier.ts` (`verifie: true` une fois la date contrôlée) |
| Changer le ton ou la structure du briefing, ou les actions de l'atelier | `shared/src/prompts.ts` |
| Changer de modèle Gemini | `GEMINI_MODELS` dans `worker/wrangler.jsonc` et la variable GitHub |
| Ajouter un outil MCP | une entrée dans `OUTILS`, `worker/src/mcp.ts` |
| Modifier la base | un nouveau fichier `worker/migrations/0003_….sql`, jamais modifier les précédents |
| Ajouter un écran | `web/src/pages/` + une route dans `web/src/main.tsx` + un onglet dans `web/src/components/Coquille.tsx` |
| Changer les couleurs | les jetons en tête de `web/src/styles.css` (clair et sombre) ; l'icône : `web/public/icone.svg` puis `npm run icones -w web` |

Les écrans n'appellent jamais `fetch` directement (tout passe par `web/src/services/api.ts`) ; l'état global est dans `web/src/stores/`.

---

## 8. Sécurité, droits d'auteur, limites

- **Contenus** : titre, extrait (600 caractères au plus, 300 pour une source payante) et lien. Jamais le texte intégral, pas de scraping : uniquement des flux RSS, y compris les recherches RSS de Google News. Pour un article payant du FT, du NYT ou du Washington Post, un lien ouvre sa version archivée sur archive.ph : c'est toi qui l'ouvres, l'outil ne télécharge rien.
- **Pas de conseil** : les consignes de l'IA (`shared/src/prompts.ts`) interdisent toute recommandation d'achat, de vente ou d'allocation et tout objectif de cours ; une recommandation d'analyste peut être rapportée, attribuée à sa source.
- **Pas de cours en temps réel** : seulement des clôtures quotidiennes. Hors RSS : les séries du portail de données de la BCE, les clôtures de FRED, l'indice de stress de l'OFR et les taux directeurs de la BRI (fichiers CSV publics, sans clé ni compte).
- **Secrets** : uniquement dans Cloudflare (`wrangler secret`), dans GitHub (Secrets) et dans `worker/.dev.vars` en local, exclu du dépôt.
- **Accès** : cookie de session HttpOnly, SameSite=Strict, signé ; droits vérifiés par le Worker ; phrases des membres gardées en empreinte HMAC ; 10 essais ratés par heure et par IP au plus ; page `noindex`.
- **Limites connues** :
  - Banque de France, FMI, OCDE, Banque mondiale, Les Échos, L'Agefi, Bruegel, WSJ, Bloomberg et Reuters passent par une recherche Google News : titre et lien seulement, sans extrait.
  - Nikkei Asia ne date pas ses articles : ils apparaissent à l'heure de la collecte.
  - Le calendrier est tenu à la main et doit être contrôlé.
  - Les quotas Gemini gratuits ne sont pas publiés et peuvent baisser.
  - La recherche est lexicale, pas sémantique.
