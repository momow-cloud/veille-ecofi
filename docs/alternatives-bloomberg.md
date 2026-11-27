# Les 61 alternatives gratuites à Bloomberg (quantleak.zip/bloomberg), passées au crible

Relevé du 25/11/2026. Pour chaque lien : la page d'accueil lue par Firecrawl (ce qui est gratuit,
l'accès aux données, les conditions, une idée d'interface), et pour les organismes publics un
**appel réel** à leur API. Le critère est celui de l'outil : 0 €, pas de carte bancaire, pas de
temps réel, pas de conseil, scraping permis s'il est poli (`robots.txt` respecté, pas
d'anti-robot contourné).

Une page d'accueil dit rarement tout (conditions d'usage, quotas) : avant de brancher une source
retenue ici, lire ses conditions et refaire l'appel réel, comme le veut la règle des sources.

## 1. À brancher : répond sans clé, vérifié par appel réel

| Source | Donnée | Fréquence | Relevé du 25/11 | Où dans le terminal |
|---|---|---|---|---|
| **OFR** (Trésor américain) | Indice de stress financier + 5 composantes (crédit, valorisation, actifs refuges, financement, volatilité) + 3 zones | Quotidienne, CSV | −1,082 au 23/11 | Chiffres (famille « Stress et financement »), barre d'état, briefing |
| **BRI** | Taux directeurs d'une quarantaine de banques centrales | Quotidienne, CSV SDMX | Fed 3,875 %, BoE 4 %, BNS 0 %, PBoC 3 % | Panneau « Banques centrales » : niveau, date du dernier changement, sens |
| **CFTC** | Positions des spéculateurs sur futures (euro, yen, Treasuries, pétrole, or…) | Hebdomadaire, JSON | Euro au 17/11 : 230 074 achats, 372 784 ventes (net vendeur) | Panneau « Positionnement » : net, variation, rang sur 3 ans |
| **Fed de New York** | SOFR (et EFFR), avec percentiles et volume | Quotidienne, JSON | SOFR 3,94 % au 24/11, 3 158 Md$ | Courbe des taux (le très court), famille « Stress et financement » |
| **Fiscal Data** (Trésor) | Dette fédérale au jour le jour | Quotidienne, JSON | 40 793 Md$ au 24/11 | Grand dossier « Dette américaine » (proposé le 22/11) |
| **OCDE** | Indicateur avancé (CLI) par pays | Mensuelle, CSV SDMX | France oct. 2026 : 100,73 | Chiffres, famille « Activité » |
| **Eurostat** | IPCH par pays (nouveau jeu `prc_hicp_minr`, ECOICOP v2) | Mensuelle, JSON-stat | mis à jour le 18/11 | Inflation France / Allemagne / Italie à côté de la zone euro |
| **BLS** (API v1) | Prix, emploi américains | Mensuelle, JSON | CPI oct. 2026 : 337,511 | Peu utile : FRED a déjà ces séries |
| **Banque mondiale** | Indicateurs annuels par pays | Annuelle | Croissance France 2025 : 0,84 % | Peu utile en veille (trop lent) |

Attention : l'ancien jeu d'Eurostat `prc_hicp_manr` est figé depuis février 2026, comme l'ancien
flux `ICP` de la BCE. Les adjudications du Trésor (`auctions_query`) ont renvoyé une page HTML :
adresse à revoir.

## 2. Le trou des indices européens et de l'or

| Source | Résultat | Verdict |
|---|---|---|
| **Boursorama** | CAC 40 (7 980,57) et DAX (24 702,13) dans le HTML des pages de cours ; ces pages ne sont pas interdites par `robots.txt` | **Écarté le 26/11** : ses CGU interdisent « tout moyen de récupération automatique » (plainte annoncée) et toute rediffusion, même partielle ; le droit d’usage est privé et non collectif. `robots.txt` permet pourtant les pages d’historique du CAC 40 et de l’Euro Stoxx 50 (pas du DAX) : il ne vaut pas autorisation |
| Euronext | Pages de cours accessibles, mais `robots.txt` interdit `/product/` aux robots d'IA (ClaudeBot, GPTBot…) | Écarté, par respect de cette consigne |
| Yahoo Finance | L'API de graphiques répond, mais `robots.txt` = `Disallow: /` | Écarté |
| Stooq | Épreuve anti-robot (calcul imposé au navigateur) | Écarté |
| EODHD | Offre gratuite sans carte, mais **usage personnel** seulement | Écarté : l'outil a des visiteurs |
| Alpha Vantage, Twelve Data, Finnhub, FMP, Tiingo, Massive (ex-Polygon) | Clé gratuite ; conditions de réaffichage non indiquées sur l'accueil | En réserve : lire leurs conditions avant tout essai |
| Or | LBMA (JSON) redirige vers une page ; Bundesbank : clés essayées en 404 | Pas de source trouvée ; à chercher |

## 3. Bloqués ou à décider

- **FMI** : « Access Denied » sur l'API (protection Akamai). Inutilisable depuis un serveur.
- **SEC EDGAR** : refuse un robot sans nom et adresse de contact dans l'en-tête. Pour s'en
  servir, il faut y mettre un contact : **décision de MOH**.
- **BEA** : clé obligatoire, gratuite, sur inscription par e-mail : **à MOH** s'il la veut (le
  PIB américain est déjà sur FRED).

## 4. Hors sujet pour la veille

- **Sites de recherche sur actions** (Koyfin, Finviz, TIKR, Simply Wall St, Stock Analysis,
  Zacks, Seeking Alpha, Morningstar, GuruFocus, TipRanks, MarketBeat, WallStreetZen, Finbox,
  CompaniesMarketCap, Macrotrends, Trading Economics) : pas de données réutilisables, souvent des
  notes et objectifs de cours (conseil).
- **Dépôts et transcriptions** (BamSEC, Last10K, Quartr, Calcbench, SimFin, ROIC.ai, Fiscal.ai) :
  texte intégral ou actions une à une. ROIC.ai a une API gratuite sans carte, mais l'usage
  commercial est réservé à l'offre Entreprise.
- **Portefeuilles** (Portfolio Visualizer, testfol.io, Lazy Portfolio ETF, Curvo, Portfolio
  Charts) : des allocations, donc du conseil. Exclu.
- **Options et références** (Cboe, CME, OCC, OpenFIGI, Market Chameleon, OptionStrat,
  ChartExchange) : hors veille macro. ChartExchange bloque les robots.
- **Recherche académique** (Ken French, AQR) : séries de facteurs, pas de veille.
- **OpenBB** : terminal libre (licence permissive). Pas une source, mais un modèle à regarder.

## 5. Idées d'interface à reprendre (sans dépendre de leurs données)

1. **« Pourquoi ça a bougé », en une phrase** (WallStreetZen) : sur une forte variation d'une
   série (Brent, VIX, OAT), une ligne qui renvoie aux articles du fil du même jour. Dans notre
   cas, l'IA rapporte les causes avancées par les sources ; elle ne prédit rien.
2. **Ce qui a changé entre deux textes** (Last10K) : comparer deux communiqués successifs de
   la BCE ou de la Fed, ajouts et suppressions surlignés. C'est un classique des desks de taux.
3. **Plus fortes variations du jour** (TipRanks, Market Chameleon) : un panneau « Mouvements »
   qui classe nos séries par écart, en écarts-types plutôt qu'en pourcentage.
4. **Carte thermique** (Finviz, Portfolio Charts), **faite le 27/11** (onglet « Carte » de Chiffres) : les séries en tuiles colorées par variation
   sur 1 jour / 1 semaine / 1 mois ; vue d'ensemble en un coup d'œil, en mode terminal.
5. **Étiquette de valeur au bout de chaque courbe** (Macrotrends) : plus lisible que la
   légende quand on superpose des séries.
6. **Sélecteur de période sur le bandeau des cours** (Morningstar, Cboe), **fait le 27/11** : 1 J / 1 S / 1 M / 1 A
   dans la barre d'état du terminal.
7. **Fil d'événements à côté de l'IA, citations traçables** (Quartr) : pour l'atelier, chaque
   phrase de l'IA renvoie à son article.
8. **Écrans personnalisables** (Koyfin, OpenBB) : choisir ses panneaux. Plus lourd, à garder
   pour plus tard.

Écarté : le raccourci « / pour chercher » (Twelve Data). Nos règles excluent les raccourcis
clavier.

## 6. Ordre proposé

1. **Indice de stress de l'OFR + SOFR** : deux CSV ou JSON quotidiens, sans clé ; une famille
   « Stress et financement » dans Chiffres. Le plus simple et le plus parlant.
2. **Panneau « Banques centrales »** (BRI) : qui a bougé, quand, dans quel sens.
3. **Panneau « Mouvements »** + **« Pourquoi ça a bougé »** : relier les chiffres au fil.
4. **Positionnement CFTC** : un signal faible hebdomadaire.
5. **CAC 40 / DAX** : Boursorama **écarté le 26/11** (CGU, voir le tableau). Euronext : copie unique, usage personnel et non commercial, données d’indices vendues sous licence. Banque de France (Webstat) : la série quotidienne du CAC 40 est **arrêtée depuis le 05/07/2024**, et l’API exige un compte. Seule voie légitime trouvée : les **indices boursiers mensuels de l’OCDE** (API SDMX sans clé, `DF_FINMARK`, base 2015 = 100 ; France, Allemagne, zone euro, Italie, Royaume-Uni, dernier point oct. 2026), des moyennes mensuelles et pas des clôtures. À choisir avec MOH.
6. **Comparaison de communiqués** de banque centrale : **fait le 27/11** (écran « Communiqués », BCE et Fed, textes lus à la demande, rien dans D1).
