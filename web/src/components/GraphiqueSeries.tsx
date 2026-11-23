/**
 * Graphique des séries de la BCE, en SVG fait main (pas de bibliothèque) : axes gradués, survol
 * qui donne la valeur de chaque série à la date pointée, escalier pour le taux directeur.
 * Jusqu'à quatre séries superposées, distinguées par la couleur et le tracé.
 * Pas de couleur de jugement : une hausse n'est ni bonne ni mauvaise.
 */
import { formaterValeur, libellePeriode, type Observation, type Serie } from '@ecofi/shared/series';
import { X } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { fenetre, graduations, instant, moisGradues, points, valeurA, type Courbe } from '@/lib/graphique';

/** Couleur et tracé de chaque série, dans l'ordre d'ajout. Lisibles en clair comme en sombre. */
export const TRACES = [
  { couleur: 'var(--accent)', tirets: undefined },
  { couleur: 'var(--encre)', tirets: '5 3' },
  { couleur: '#4f8fd0', tirets: undefined },
  { couleur: '#3f9a6e', tirets: '2 3' },
] as const;
export const MAX_SERIES = TRACES.length;

const MOIS_AXE = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const MARGE = { haut: 10, droite: 10, bas: 22, gauche: 42 };

export interface SerieTracee {
  serie: Serie;
  observations: Observation[];
}

export function GraphiqueSeries({ series, hauteur = 220, retirer }: { series: SerieTracee[]; hauteur?: number; retirer?: (id: string) => void }) {
  const boite = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(0);
  const [survol, setSurvol] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = boite.current;
    if (!el) return;
    setLargeur(el.clientWidth);
    const obs = new ResizeObserver(([e]) => setLargeur(Math.floor(e?.contentRect.width ?? 0)));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const courbes: (Courbe & { serie: Serie })[] = series.map(({ serie, observations }) => ({
    id: serie.id,
    serie,
    escalier: serie.frequence === 'changements',
    observations: [...observations].sort((a, b) => a.periode.localeCompare(b.periode)),
  }));
  const avecDonnees = courbes.filter((c) => c.observations.length > 0);
  if (avecDonnees.length === 0) return <p className="text-[0.85rem] text-encre-3">Pas de données pour cette série.</p>;

  const [debut, fin] = fenetre(avecDonnees, Date.now());
  const traces = avecDonnees.map((c) => ({ c, pts: points(c, [debut, fin]) }));
  const valeurs = traces.flatMap((t) => t.pts.map((p) => p.v));
  const ticks = graduations(Math.min(...valeurs), Math.max(...valeurs));
  const [vMin, vMax] = [ticks[0] ?? 0, ticks.at(-1) ?? 1];
  const decimales = Math.max(0, ...ticks.map((v) => (String(v).split('.')[1] ?? '').length));

  const L = Math.max(largeur, 200);
  const H = hauteur;
  const x = (t: number) => MARGE.gauche + ((t - debut) / (fin - debut || 1)) * (L - MARGE.gauche - MARGE.droite);
  const y = (v: number) => MARGE.haut + (1 - (v - vMin) / (vMax - vMin || 1)) * (H - MARGE.haut - MARGE.bas);

  const chemin = (c: Courbe, pts: { t: number; v: number }[]) =>
    pts
      .map((p, i) => {
        const prec = pts[i - 1];
        if (i === 0) return `M${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`;
        return c.escalier && prec ? `H${x(p.t).toFixed(1)}V${y(p.v).toFixed(1)}` : `L${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`;
      })
      .join('');

  // Survol : on se cale sur les mois des séries mensuelles s'il y en a, sinon sur le jour pointé.
  const instantsMensuels = [...new Set(avecDonnees.filter((c) => !c.escalier).flatMap((c) => c.observations.map((o) => instant(o.periode))))].sort((a, b) => a - b);
  function pointer(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const t = debut + ((e.clientX - r.left - MARGE.gauche) / (L - MARGE.gauche - MARGE.droite)) * (fin - debut);
    const borne = Math.min(Math.max(t, debut), fin);
    if (instantsMensuels.length) {
      setSurvol(instantsMensuels.reduce((m, i) => (Math.abs(i - borne) < Math.abs(m - borne) ? i : m), instantsMensuels[0] ?? borne));
    } else setSurvol(Math.round(borne / 86_400_000) * 86_400_000);
  }

  const lectureA = (c: (typeof avecDonnees)[number], t: number | null) => (t === null ? c.observations.at(-1) : valeurA(c, t));
  const dateSurvol = survol === null ? null : instantsMensuels.length ? libellePeriode(new Date(survol).toISOString().slice(0, 7)) : libellePeriode(new Date(survol).toISOString().slice(0, 10));

  return (
    <figure className="m-0">
      {/* Légende : valeur de chaque série à la date survolée, ou sa dernière valeur. */}
      <figcaption className="mb-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="w-full font-mono text-[0.64rem] tracking-wider text-encre-3 uppercase tabular-nums">{dateSurvol ?? 'Dernières valeurs'}</span>
        {avecDonnees.map((c) => {
          const i = courbes.indexOf(c);
          const trace = TRACES[i] ?? TRACES[0];
          const o = lectureA(c, survol);
          return (
            <span key={c.id} className="inline-flex items-baseline gap-1.5 text-[0.8rem]">
              <svg width="16" height="8" aria-hidden className="shrink-0 self-center">
                <line x1="0" y1="4" x2="16" y2="4" stroke={trace.couleur} strokeWidth="2" strokeDasharray={trace.tirets} />
              </svg>
              <span className="text-encre-2">{c.serie.libelle}</span>
              <span className="font-mono font-semibold tabular-nums">{o ? formaterValeur(c.serie, o.valeur) : '—'}</span>
              {survol === null && o && <span className="font-mono text-[0.66rem] text-encre-3">{c.escalier ? `depuis le ${libellePeriode(o.periode)}` : libellePeriode(o.periode)}</span>}
              {retirer && avecDonnees.length > 1 && (
                <button type="button" onClick={() => retirer(c.id)} className="self-center text-encre-3 hover:text-accent" aria-label={`Retirer ${c.serie.libelle} du graphique`} title="Retirer">
                  <X size={13} />
                </button>
              )}
            </span>
          );
        })}
      </figcaption>

      <div ref={boite} className="relative w-full">
        <svg
          width={L}
          height={H}
          className="block touch-pan-y select-none"
          role="img"
          aria-label={`Graphique : ${avecDonnees.map((c) => c.serie.libelle).join(', ')}, de ${libellePeriode(new Date(debut).toISOString().slice(0, 7))} à ${libellePeriode(new Date(fin).toISOString().slice(0, 7))}`}
          onPointerMove={pointer}
          onPointerDown={pointer}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setSurvol(null)}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={MARGE.gauche} x2={L - MARGE.droite} y1={y(v)} y2={y(v)} stroke={v === 0 ? 'var(--encre-3)' : 'var(--trait)'} strokeWidth="1" />
              <text x={MARGE.gauche - 6} y={y(v)} dy="0.32em" textAnchor="end" className="fill-encre-3 font-mono text-[10px] tabular-nums">
                {v.toLocaleString('fr-FR', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}
              </text>
            </g>
          ))}
          {moisGradues(debut, fin).map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={H - MARGE.bas} y2={H - MARGE.bas + 4} stroke="var(--encre-3)" />
              <text x={x(t)} y={H - 6} textAnchor="middle" className="fill-encre-3 font-mono text-[10px]">
                {MOIS_AXE.format(new Date(t)).replace('.', '')}
              </text>
            </g>
          ))}

          {traces.map(({ c, pts }) => {
            const trace = TRACES[courbes.indexOf(c)] ?? TRACES[0];
            const dernier = pts.at(-1);
            return (
              <g key={c.id}>
                <path d={chemin(c, pts)} fill="none" stroke={trace.couleur} strokeWidth="1.8" strokeDasharray={trace.tirets} strokeLinejoin="round" strokeLinecap="round" />
                {dernier && survol === null && !c.escalier && <circle cx={x(dernier.t)} cy={y(dernier.v)} r="2.6" fill={trace.couleur} />}
              </g>
            );
          })}

          {survol !== null && (
            <g pointerEvents="none">
              <line x1={x(survol)} x2={x(survol)} y1={MARGE.haut} y2={H - MARGE.bas} stroke="var(--encre-3)" strokeDasharray="2 2" />
              {avecDonnees.map((c) => {
                const o = valeurA(c, survol);
                const trace = TRACES[courbes.indexOf(c)] ?? TRACES[0];
                return o ? <circle key={c.id} cx={x(survol)} cy={y(o.valeur)} r="3.2" fill="var(--surface)" stroke={trace.couleur} strokeWidth="2" /> : null;
              })}
            </g>
          )}
        </svg>
      </div>
    </figure>
  );
}
