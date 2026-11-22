-- Schéma initial de veille-ecofi (22/11/2026).
-- Reprend, dans l'ordre, les migrations 0001 à 0015 de la veille géopolitique, sans la table
-- des fiches risque pays (retirée). Chaque bloc garde son commentaire d'origine.

-- ═══ 0001_init.sql ═══
-- Schéma initial. Pour le modifier plus tard : créer 0002_xxx.sql, ne jamais éditer celui-ci.

CREATE TABLE sources (
  id TEXT PRIMARY KEY,
  nom TEXT NOT NULL,
  url TEXT NOT NULL,
  site TEXT,
  langue TEXT NOT NULL,
  type TEXT NOT NULL,
  payant INTEGER NOT NULL DEFAULT 0,
  actif INTEGER NOT NULL DEFAULT 1,
  maj_le TEXT NOT NULL
);

CREATE TABLE sante_sources (
  source_id TEXT PRIMARY KEY,
  derniere_tentative TEXT,
  dernier_succes TEXT,
  derniere_erreur TEXT,
  derniere_erreur_le TEXT,
  echecs_consecutifs INTEGER NOT NULL DEFAULT 0,
  dernier_nb INTEGER NOT NULL DEFAULT 0,
  derniere_duree_ms INTEGER
);

-- regions / themes : liste entourée de virgules (",europe,asie-est,") pour filtrer avec LIKE.
CREATE TABLE articles (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  url TEXT NOT NULL,
  titre TEXT NOT NULL,
  resume TEXT NOT NULL DEFAULT '',
  publie_le TEXT NOT NULL,
  collecte_le TEXT NOT NULL,
  langue TEXT NOT NULL DEFAULT 'fr',
  regions TEXT NOT NULL DEFAULT ',',
  themes TEXT NOT NULL DEFAULT ',',
  payant INTEGER NOT NULL DEFAULT 0,
  favori INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX articles_par_date ON articles (publie_le DESC, id DESC);
CREATE INDEX articles_par_source ON articles (source_id, publie_le DESC);
CREATE INDEX articles_par_collecte ON articles (collecte_le);
CREATE INDEX articles_favoris ON articles (favori) WHERE favori = 1;

-- Recherche plein texte, insensible aux accents et à la casse.
CREATE VIRTUAL TABLE articles_fts USING fts5 (
  titre, resume,
  content = 'articles', content_rowid = 'rowid',
  tokenize = 'unicode61 remove_diacritics 2'
);
CREATE TRIGGER articles_fts_ajout AFTER INSERT ON articles BEGIN
  INSERT INTO articles_fts (rowid, titre, resume) VALUES (new.rowid, new.titre, new.resume);
END;
CREATE TRIGGER articles_fts_suppression AFTER DELETE ON articles BEGIN
  INSERT INTO articles_fts (articles_fts, rowid, titre, resume) VALUES ('delete', old.rowid, old.titre, old.resume);
END;
CREATE TRIGGER articles_fts_modif AFTER UPDATE OF titre, resume ON articles BEGIN
  INSERT INTO articles_fts (articles_fts, rowid, titre, resume) VALUES ('delete', old.rowid, old.titre, old.resume);
  INSERT INTO articles_fts (rowid, titre, resume) VALUES (new.rowid, new.titre, new.resume);
END;

CREATE TABLE dossiers (
  id TEXT PRIMARY KEY,
  titre TEXT NOT NULL,
  etat TEXT NOT NULL DEFAULT '',
  mots_cles TEXT NOT NULL DEFAULT '[]',
  actif INTEGER NOT NULL DEFAULT 1,
  cree_le TEXT NOT NULL,
  maj_le TEXT NOT NULL
);

CREATE TABLE pieces (
  id TEXT PRIMARY KEY,
  titre TEXT NOT NULL,
  these TEXT NOT NULL DEFAULT '',
  statut TEXT NOT NULL DEFAULT 'idee',
  article_ids TEXT NOT NULL DEFAULT '[]',
  brouillon TEXT NOT NULL DEFAULT '',
  cree_le TEXT NOT NULL,
  maj_le TEXT NOT NULL
);

CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  texte TEXT NOT NULL,
  article_ids TEXT NOT NULL DEFAULT '[]',
  dossier_id TEXT REFERENCES dossiers (id) ON DELETE SET NULL,
  piece_id TEXT REFERENCES pieces (id) ON DELETE SET NULL,
  origine TEXT NOT NULL DEFAULT 'app',
  cree_le TEXT NOT NULL,
  maj_le TEXT NOT NULL
);
CREATE INDEX notes_par_date ON notes (cree_le DESC);

CREATE TABLE pieces_ia (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  piece_id TEXT NOT NULL REFERENCES pieces (id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  modele TEXT NOT NULL,
  contenu TEXT NOT NULL,
  cree_le TEXT NOT NULL
);
CREATE INDEX pieces_ia_par_piece ON pieces_ia (piece_id, cree_le DESC);

CREATE TABLE briefings (
  date TEXT PRIMARY KEY,
  modele TEXT NOT NULL,
  contenu TEXT NOT NULL,
  nb_articles INTEGER NOT NULL DEFAULT 0,
  cree_le TEXT NOT NULL
);

-- Anti-force brute sur la connexion : compteur d'échecs par IP et par heure.
CREATE TABLE tentatives_connexion (
  cle TEXT PRIMARY KEY,
  nb INTEGER NOT NULL DEFAULT 0
);

-- ═══ 0002_sujets.sql ═══
-- Sujets : un même événement couvert par plusieurs articles (plusieurs sources ou des suites).
-- Le regroupement est calculé par le collecteur (GitHub Actions), pas par le Worker.

CREATE TABLE sujets (
  id TEXT PRIMARY KEY,          -- identifiant de l'article qui a fondé le sujet
  titre TEXT,                   -- titre court rédigé par Gemini ; NULL = titre du dernier article
  maj_le TEXT NOT NULL
);

ALTER TABLE articles ADD COLUMN sujet_id TEXT;
-- Ce que l'article apporte de neuf par rapport aux précédents du même sujet.
-- apport_le NULL : pas encore évalué (ou article fondateur). apport NULL et apport_le renseigné : rien de neuf.
ALTER TABLE articles ADD COLUMN apport TEXT;
ALTER TABLE articles ADD COLUMN apport_le TEXT;

CREATE INDEX articles_par_sujet ON articles (sujet_id, publie_le) WHERE sujet_id IS NOT NULL;

-- ═══ 0003_sujets_lies.sql ═══
-- Sujets liés : affaires voisines (mêmes noms propres, autre épisode ou autre angle),
-- calculées par le collecteur. Tableau JSON d'identifiants de sujets, du plus proche au moins proche.
ALTER TABLE sujets ADD COLUMN lies TEXT;

-- ═══ 0004_hors_champ.sql ═══
-- Tri économique et financier, fait par le collecteur (Gemini, titre + extrait) :
-- NULL = pas encore trié (affiché), 0 = gardé, 1 = hors champ (faits divers, sport, culture…), masqué du fil.
ALTER TABLE articles ADD COLUMN hors_champ INTEGER;

-- ═══ 0005_traductions.sql ═══
-- Traductions en français faites à la demande (titre et extrait seulement, jamais le texte intégral).
-- Mises en cache pour ne payer qu'une fois le quota Gemini.
CREATE TABLE traductions (
  article_id TEXT PRIMARY KEY,
  titre TEXT NOT NULL,
  resume TEXT NOT NULL DEFAULT '',
  modele TEXT NOT NULL,
  cree_le TEXT NOT NULL
);
CREATE TRIGGER traductions_suppression AFTER DELETE ON articles BEGIN
  DELETE FROM traductions WHERE article_id = old.id;
END;

-- ═══ 0006_jalons.sql ═══
-- Profondeur historique : chronologie des grands dossiers, précédents d'un sujet.

-- Jalons d'un grand dossier (identifiant de FRONTS dans shared/src/catalogue.ts, ex. « f-ukraine »).
-- date : AAAA, AAAA-MM ou AAAA-MM-JJ (la précision connue, pas plus).
-- origine : veille (repéré à la collecte, rattaché à un sujet), modele (proposé de mémoire par
-- Gemini, sans accès au web), moh (saisi à la main).
-- a_verifier : 1 tant que MOH n'a pas validé une proposition de mémoire.
CREATE TABLE jalons (
  id TEXT PRIMARY KEY,
  front TEXT NOT NULL,
  date TEXT NOT NULL,
  texte TEXT NOT NULL,
  portee TEXT NOT NULL DEFAULT '',
  origine TEXT NOT NULL,
  a_verifier INTEGER NOT NULL DEFAULT 0,
  sujet_id TEXT,
  cree_le TEXT NOT NULL,
  maj_le TEXT NOT NULL
);
CREATE INDEX jalons_par_front ON jalons (front, date DESC);

-- « Ça rappelle… » : précédents historiques d'un sujet, mis en cache (quota Gemini).
CREATE TABLE precedents (
  sujet_id TEXT PRIMARY KEY,
  contenu TEXT NOT NULL,
  modele TEXT NOT NULL,
  cree_le TEXT NOT NULL
);

-- Petites valeurs de fonctionnement (ex. date du dernier passage des jalons).
CREATE TABLE meta (
  cle TEXT PRIMARY KEY,
  valeur TEXT NOT NULL
);

-- ═══ 0007_grands_dossiers.sql ═══
-- Page d'un grand dossier : grands moments et fiche « L'essentiel ».

-- Un jalon « majeur » est un grand moment du dossier (5 à 10 par dossier), montré en tête de page.
ALTER TABLE jalons ADD COLUMN majeur INTEGER NOT NULL DEFAULT 0;

-- « L'essentiel » d'un grand dossier : fiche de situation écrite par Gemini, mise en cache (quota).
CREATE TABLE essentiels (
  front TEXT PRIMARY KEY,
  contenu TEXT NOT NULL,
  modele TEXT NOT NULL,
  nb_articles INTEGER NOT NULL DEFAULT 0,
  cree_le TEXT NOT NULL
);

-- ═══ 0008_these_indicateurs.sql ═══
-- Dossiers : la thèse de l'utilisateur, ses indicateurs, et le grand dossier qu'ils éclairent.

-- Sa thèse provisoire, en quelques lignes (confrontée à l'actualité par « L'essentiel »).
ALTER TABLE dossiers ADD COLUMN these TEXT NOT NULL DEFAULT '';
-- Signaux qui le feraient changer d'avis (liste JSON) : le briefing dit quand l'un bouge.
ALTER TABLE dossiers ADD COLUMN indicateurs TEXT NOT NULL DEFAULT '[]';
-- Grand dossier du catalogue (FRONTS) que ce dossier éclaire, ou NULL.
ALTER TABLE dossiers ADD COLUMN front_id TEXT;

-- ═══ 0009_fonds.sql ═══
-- « Le fond » d'un grand dossier : acteurs, enjeux, N.B. historiques, écrit par Gemini à la
-- demande et mis en cache (quota). Même forme que « L'essentiel », refait plus rarement.
CREATE TABLE fonds (
  front TEXT PRIMARY KEY,
  contenu TEXT NOT NULL,
  modele TEXT NOT NULL,
  nb_articles INTEGER NOT NULL DEFAULT 0,
  cree_le TEXT NOT NULL
);

-- ═══ 0010_publication.sql ═══
-- Boucle de publication : date (jour, AAAA-MM-JJ) et lien de l'analyse publiée.
-- publie_le est posé par le Worker au passage au statut « publie », effacé si on en sort.
ALTER TABLE pieces ADD COLUMN publie_le TEXT;
ALTER TABLE pieces ADD COLUMN lien TEXT NOT NULL DEFAULT '';
CREATE INDEX pieces_par_publication ON pieces (publie_le) WHERE publie_le IS NOT NULL;

-- ═══ 0011_hebdo.sql ═══
-- Lecture de la semaine : écrite par Gemini à la demande, une par semaine (clé : le lundi,
-- AAAA-MM-JJ, heure de Paris). « Refaire » remplace. Les angles (JSON) retiennent la pièce
-- de l'atelier qu'ils ont fait naître (pieceId), pour ne pas créer deux fois la même idée.
CREATE TABLE hebdos (
  semaine TEXT PRIMARY KEY,
  debut TEXT NOT NULL,
  fin TEXT NOT NULL,
  contenu TEXT NOT NULL,
  angles TEXT NOT NULL DEFAULT '[]',
  modele TEXT NOT NULL,
  nb_articles INTEGER NOT NULL DEFAULT 0,
  cree_le TEXT NOT NULL
);

-- ═══ 0012_avis.sql ═══
-- Avis utile / inutile sur les sorties de l'IA : de quoi régler les prompts sur des preuves.
-- Une ligne par version de sortie (cle). `contenu` en garde une copie : les fiches en cache
-- (L'essentiel, Le fond, précédents, semaine) sont écrasées quand on les refait.
CREATE TABLE avis (
  cle TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  verdict INTEGER NOT NULL,
  motifs TEXT NOT NULL DEFAULT '[]',
  commentaire TEXT NOT NULL DEFAULT '',
  modele TEXT NOT NULL DEFAULT '',
  contenu TEXT NOT NULL DEFAULT '',
  cree_le TEXT NOT NULL,
  maj_le TEXT NOT NULL
);
CREATE INDEX avis_par_type ON avis (type, maj_le DESC);

-- ═══ 0014_jalons_presse.sql ═══
-- Rattrapage des chronologies entre la mémoire de Gemini (fin 2024) et le début de la veille
-- (novembre 2026), à partir des titres de presse de chaque mois (recherches RSS Google News).
-- origine « presse » : tiré de ces titres, à vérifier. lien : l'article qui l'établit.
ALTER TABLE jalons ADD COLUMN lien TEXT;

-- ═══ 0015_comptes.sql ═══
-- Plusieurs comptes. Le rôle dépend de la phrase de passe tapée :
--   admin    : MOH (phrase = secret APP_PASSPHRASE) ; gère les comptes ;
--   membre   : ses propres dossiers, notes, pièces, favoris, lecture de la semaine ;
--              voit les pièces publiées des autres membres ;
--   visiteur : accueil, fil, briefing (version sans dossiers), catalogue, carte, semaine,
--              grands dossiers en lecture ; rien des dossiers ni des pièces.
-- `empreinte` = HMAC(SESSION_SECRET, phrase) : déterministe, pour retrouver le compte à la
-- connexion sans nom d'utilisateur. NULL pour l'admin (sa phrase reste le secret Worker).
CREATE TABLE comptes (
  id TEXT PRIMARY KEY,
  nom TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'membre', 'visiteur')),
  empreinte TEXT UNIQUE,
  cree_le TEXT NOT NULL
);
INSERT INTO comptes (id, nom, role, empreinte, cree_le) VALUES ('admin', 'MOH', 'admin', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

-- Tout ce qui existe appartient à MOH.
ALTER TABLE dossiers ADD COLUMN compte_id TEXT NOT NULL DEFAULT 'admin';
ALTER TABLE notes ADD COLUMN compte_id TEXT NOT NULL DEFAULT 'admin';
ALTER TABLE pieces ADD COLUMN compte_id TEXT NOT NULL DEFAULT 'admin';
CREATE INDEX dossiers_par_compte ON dossiers (compte_id);
CREATE INDEX notes_par_compte ON notes (compte_id, cree_le DESC);
CREATE INDEX pieces_par_compte ON pieces (compte_id, maj_le DESC);

-- Favoris par compte. `articles.favori` reste : « favori d'au moins un compte » (protège de la purge).
CREATE TABLE favoris (
  compte_id TEXT NOT NULL,
  article_id TEXT NOT NULL,
  cree_le TEXT NOT NULL,
  PRIMARY KEY (compte_id, article_id)
);
INSERT INTO favoris (compte_id, article_id, cree_le)
  SELECT 'admin', id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now') FROM articles WHERE favori = 1;

-- Briefing des visiteurs : même travail, sans la section des dossiers de MOH.
CREATE TABLE briefings_publics (
  date TEXT PRIMARY KEY,
  modele TEXT NOT NULL,
  contenu TEXT NOT NULL,
  nb_articles INTEGER NOT NULL DEFAULT 0,
  cree_le TEXT NOT NULL
);

-- Lecture de la semaine : une par compte (elle part de ses dossiers et de ses pièces) ;
-- 'public' pour les visiteurs (sans dossiers).
CREATE TABLE hebdos_nouv (
  semaine TEXT NOT NULL,
  compte_id TEXT NOT NULL DEFAULT 'admin',
  debut TEXT NOT NULL,
  fin TEXT NOT NULL,
  contenu TEXT NOT NULL,
  angles TEXT NOT NULL DEFAULT '[]',
  modele TEXT NOT NULL,
  nb_articles INTEGER NOT NULL DEFAULT 0,
  cree_le TEXT NOT NULL,
  PRIMARY KEY (semaine, compte_id)
);
INSERT INTO hebdos_nouv (semaine, compte_id, debut, fin, contenu, angles, modele, nb_articles, cree_le)
  SELECT semaine, 'admin', debut, fin, contenu, angles, modele, nb_articles, cree_le FROM hebdos;
DROP TABLE hebdos;
ALTER TABLE hebdos_nouv RENAME TO hebdos;
