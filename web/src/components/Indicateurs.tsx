/**
 * Derniers chiffres de la zone euro (séries de la BCE relevées par le collecteur) :
 * valeur, période, écart avec la précédente et l'année d'avant, petite courbe.
 */
import { formaterEcart, formaterValeur, libellePeriode, lienSerie, lireSerie, serieParId, type Lecture, type Observation } from '@ecofi/shared/series';
import { ExternalLink } from 'lucide-react';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';
import { Erreur, Squelettes } from '@/components/ui';

const HEURE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });

export function Indicateurs() {
  const { donnees, chargement, erreur, recharger } = useChargement(() => api.series(), []);

  if (chargement && !donnees) return <Squelettes nombre={3} />;
  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;

  const lectures = (donnees?.series ?? []).flatMap(({ id, observations }) => {
    const s = serieParId(id);
    const l = s ? lireSerie(s, observations) : null;
    return l ? [{ lecture: l, observations }] : [];
  });
  if (lectures.length === 0) {
    return <p className="text-[0.9rem] text-encre-3">Pas encore de chiffres : ils arrivent avec la prochaine collecte.</p>;
  }

  return (
    <>
      <ul className="grid gap-px overflow-hidden rounded-2xl border border-trait/70 bg-trait/70 shadow-carte sm:grid-cols-2">
        {lectures.map(({ lecture, observations }) => (
          <Carte key={lecture.serie.id} lecture={lecture} observations={observations} />
        ))}
      </ul>
      {donnees?.releveLe && (
        <p className="mt-2 text-xs text-encre-3">
          Portail de données de la BCE, relevé le {HEURE.format(new Date(donnees.releveLe))}.
        </p>
      )}
    </>
  );
}

function Carte({ lecture: { serie: s, derniere, precedente, ilYaUnAn }, observations }: { lecture: Lecture; observations: Observation[] }) {
  const changements = s.frequence === 'changements';
  return (
    <li className="flex items-start gap-3 bg-surface px-4 py-3">
      <div className="min-w-0 flex-1">
        <a href={lienSerie(s)} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1 text-[0.92rem] font-semibold leading-snug hover:text-accent">
          {s.libelle}
          <ExternalLink size={12} aria-hidden className="text-encre-3 opacity-0 transition-opacity group-hover:opacity-100" />
        </a>
        <p className="text-xs text-encre-3">{s.detail}</p>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[1.35rem] font-semibold tabular-nums leading-none">{formaterValeur(s, derniere.valeur)}</span>
          <span className="text-xs text-encre-3">{changements ? `depuis le ${libellePeriode(derniere.periode)}` : libellePeriode(derniere.periode)}</span>
        </p>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs tabular-nums text-encre-2">
          {precedente && (
            <span>
              {formaterEcart(s, precedente.valeur, derniere.valeur)} <span className="text-encre-3">{changements ? `(avant ${formaterValeur(s, precedente.valeur)})` : 'sur un mois'}</span>
            </span>
          )}
          {ilYaUnAn && (
            <span>
              {formaterEcart(s, ilYaUnAn.valeur, derniere.valeur)} <span className="text-encre-3">sur un an</span>
            </span>
          )}
        </p>
      </div>
      {!changements && observations.length > 2 && <Courbe observations={observations} libelle={s.libelle} />}
    </li>
  );
}

/** Petite courbe des observations gardées (deux ans de mois au plus). */
export function Courbe({ observations, libelle, L = 84, H = 32 }: { observations: Observation[]; libelle: string; L?: number; H?: number }) {
  const valeurs = observations.map((o) => o.valeur);
  const min = Math.min(...valeurs);
  const max = Math.max(...valeurs);
  const etendue = max - min || 1;
  const points = valeurs.map((v, i) => `${((i / (valeurs.length - 1)) * L).toFixed(1)},${(H - 2 - ((v - min) / etendue) * (H - 4)).toFixed(1)}`);
  const dernier = points.at(-1)?.split(',') ?? ['0', '0'];
  return (
    <svg width={L} height={H} viewBox={`-2 0 ${L + 4} ${H}`} className="mt-1 shrink-0 text-accent" role="img" aria-label={`Évolution sur ${observations.length} mois : ${libelle}`}>
      <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={dernier[0]} cy={dernier[1]} r="2.2" fill="currentColor" />
    </svg>
  );
}
