-- Briefing par mail (repris de la veille géopo, migrations 0016 et 0017 en une seule).
-- Un abonnement par adresse, pas par compte : le compte visiteur est partagé par plusieurs
-- personnes (une adresse par compte ferait voir l'adresse de l'abonné aux autres visiteurs).
-- `jeton` : secret aléatoire des liens de confirmation et de désinscription (sans session).
-- `compte_id` : compte d'où vient l'inscription ; son rôle choisit la version du briefing.
-- `confirme_le` NULL : adresse en attente de confirmation (double opt-in), rien ne part.
CREATE TABLE abonnements (
  jeton TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  compte_id TEXT NOT NULL,
  demande_le TEXT NOT NULL,
  confirme_le TEXT
);
CREATE INDEX abonnements_par_compte ON abonnements (compte_id);

-- Un envoi par adresse et par date (clé « maintenant:AAAA-MM-JJ » pour l'envoi à la demande) :
-- un briefing refait ou réenvoyé ne repart pas.
CREATE TABLE envois_briefing (
  email TEXT NOT NULL,
  date TEXT NOT NULL,
  envoye_le TEXT NOT NULL,
  PRIMARY KEY (email, date)
);
