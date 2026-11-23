-- Séries de la BCE (taux directeur, inflation, monnaie, crédit), relevées par le collecteur.
-- Les dernières observations de chaque série seulement ; la liste des séries est dans shared/src/series.ts.
CREATE TABLE series_observations (
  serie_id TEXT NOT NULL,
  periode TEXT NOT NULL,
  valeur REAL NOT NULL,
  collecte_le TEXT NOT NULL,
  PRIMARY KEY (serie_id, periode)
);
