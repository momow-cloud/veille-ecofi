/**
 * Graphique de courbes en SVG fait main (pas de bibliothèque) : axes gradués, survol qui donne la
 * valeur de chaque courbe à la date pointée, tracé en escalier au besoin (taux directeur).
 * Jusqu'à quatre courbes superposées, distinguées par la couleur et le tracé.
 * Pas de couleur de jugement : une hausse n'est ni bonne ni mauvaise.
 * Sert aux séries de la BCE (GraphiqueSeries) et au volume du fil par thème (VolumesThemes).
 */
import type { Observation } from '@ecofi/shared/series';
import { X } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { fenetre, gradesTemps, graduations, instant, points, valeurA } from '@/lib/graphique';

/** Couleur et tracé de chaque courbe, dans l’ordre d’ajout. Lisibles en clair comme en sombre, et
 * distinctes de l’accent bleu (mobile, accueil) comme de l’ambre (terminal). */
export const TRACES = [
  { couleur: 'var(--accent)', tirets: undefined },
  { couleur: 'var(--encre)', tirets: '5 3' },
  { couleur: '#b0569a', tirets: undefined },
  { couleur: '#3f9a6e', tirets: '2 3' },
] as const;
export const MAX_COURBES = TRACES.length;

const MARGE = { haut: 10, droite: 10, bas: 22, gauche: 42 };

export interface CourbeTracee {
  id: string;
  libelle: string;
  escalier: boolean;
  observations: Observation[];
  /** Valeur lisible (« 2,4 % », « 12 art./j »). */
  formater: (v: number) => string;
  /** Précision après la valeur : période, compte brut du jour… */
  complement?: (o: Observation, survolee: boolean) => string;
}

export function Graphique({
  courbes: entrees,
  hauteur = 220,
  retirer,
  libelleDate,
  depuisZero = false,
  debutMin,
  vide = 'Pas de données.',
}: {
  courbes: CourbeTracee[];
  hauteur?: number;
  retirer?: ((id: string) => void) | undefined;
  /** Libellé de la date survolée. */
  libelleDate: (t: number) => string;
  /** L'axe des valeurs part de zéro (volumes). */
  depuisZero?: boolean;
  /** Début de la fenêtre au plus tôt (choix de durée) ; un escalier part du niveau alors en vigueur. */
  debutMin?: number | undefined;
  vide?: string;
}) {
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

  const courbes = entrees.map((c) => ({ ...c, observations: [...c.observations].sort((a, b) => a.periode.localeCompare(b.periode)) }));
  const avecDonnees = courbes.filter((c) => c.observations.length > 0);
  if (avecDonnees.length === 0) return <p className="text-[0.85rem] text-encre-3">{vide}</p>;

  const [debutDonnees, fin] = fenetre(avecDonnees, Date.now());
  const debut = Math.min(fin - 86_400_000, Math.max(debutDonnees, debutMin ?? -Infinity));
  const traces = avecDonnees.map((c) => ({ c, pts: points(c, [debut, fin]) }));
  const valeurs = traces.flatMap((t) => t.pts.map((p) => p.v));
  const ticks = graduations(depuisZero ? 0 : Math.min(...valeurs), Math.max(...valeurs));
  const [vMin, vMax] = [ticks[0] ?? 0, ticks.at(-1) ?? 1];
  const decimales = Math.max(0, ...ticks.map((v) => (String(v).split('.')[1] ?? '').length));

  const L = Math.max(largeur, 200);
  const H = hauteur;
  const x = (t: number) => MARGE.gauche + ((t - debut) / (fin - debut || 1)) * (L - MARGE.gauche - MARGE.droite);
  const y = (v: number) => MARGE.haut + (1 - (v - vMin) / (vMax - vMin || 1)) * (H - MARGE.haut - MARGE.bas);
  // Étiquettes du temps espacées d'au moins 56 px : sur un écran étroit, on en saute.
  const tousGrades = gradesTemps(debut, fin);
  const saut = Math.max(1, Math.ceil((tousGrades.length * 56) / (L - MARGE.gauche - MARGE.droite)));
  const grades = tousGrades.filter((_, i) => i % saut === 0);
  const rang = (id: string) => courbes.findIndex((c) => c.id === id);
  const trace = (id: string) => TRACES[rang(id)] ?? TRACES[0];

  const chemin = (escalier: boolean, pts: { t: number; v: number }[]) =>
    pts
      .map((p, i) => {
        if (i === 0) return `M${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`;
        return escalier ? `H${x(p.t).toFixed(1)}V${y(p.v).toFixed(1)}` : `L${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`;
      })
      .join('');

  // Survol : on se cale sur les observations des courbes continues s'il y en a, sinon sur le jour pointé.
  const instants = [...new Set(avecDonnees.filter((c) => !c.escalier).flatMap((c) => c.observations.map((o) => instant(o.periode))))].sort((a, b) => a - b);
  function pointer(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const t = debut + ((e.clientX - r.left - MARGE.gauche) / (L - MARGE.gauche - MARGE.droite)) * (fin - debut);
    const borne = Math.min(Math.max(t, debut), fin);
    if (instants.length) setSurvol(instants.reduce((m, i) => (Math.abs(i - borne) < Math.abs(m - borne) ? i : m), instants[0] ?? borne));
    else setSurvol(Math.round(borne / 86_400_000) * 86_400_000);
  }

  const lectureA = (c: (typeof avecDonnees)[number], t: number | null) => (t === null ? c.observations.at(-1) : valeurA(c, t));

  /**
   * Bulle au point survolé : la date et la valeur de chaque courbe, à côté du curseur. Elle passe à
   * gauche du trait dans la moitié droite du graphique, pour ne jamais sortir du cadre.
   */
  function Bulle() {
    if (survol === null) return null;
    const lues = avecDonnees.flatMap((c) => {
      const o = valeurA(c, survol);
      return o ? [{ c, o }] : [];
    });
    if (lues.length === 0) return null;
    const px = x(survol);
    const aGauche = px > L / 2;
    // Au-dessus du point le plus haut, sans le couvrir ; en dessous du plus bas s'il n'y a pas la place.
    const hauteurBulle = 22 + lues.length * 17;
    const ys = lues.map(({ o }) => y(o.valeur));
    const dessus = Math.min(...ys) - hauteurBulle - 8;
    const haut = dessus >= 0 ? dessus : Math.min(Math.max(...ys) + 10, H - hauteurBulle);
    return (
      <div
        aria-hidden
        className="pointer-events-none absolute z-10 rounded-md border border-trait bg-surface px-2 py-1 font-mono text-[0.72rem] whitespace-nowrap shadow-md tabular-nums"
        style={{ top: Math.max(haut, 0), left: px, transform: aGauche ? 'translateX(calc(-100% - 10px))' : 'translateX(10px)' }}
      >
        <div className="text-[0.62rem] tracking-wider text-encre-3 uppercase">{libelleDate(survol)}</div>
        {lues.map(({ c, o }) => (
          <div key={c.id} className="flex items-center gap-1.5">
            <svg width="10" height="6" aria-hidden className="shrink-0">
              <line x1="0" y1="3" x2="10" y2="3" stroke={trace(c.id).couleur} strokeWidth="2" strokeDasharray={trace(c.id).tirets} />
            </svg>
            {lues.length > 1 && <span className="text-encre-3">{c.libelle}</span>}
            <span className="font-semibold text-encre">{c.formater(o.valeur)}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <figure className="m-0">
      {/* Légende : valeur de chaque courbe à la date survolée, ou sa dernière valeur. */}
      <figcaption className="mb-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="w-full font-mono text-[0.64rem] tracking-wider text-encre-3 uppercase tabular-nums">{survol === null ? 'Dernières valeurs' : libelleDate(survol)}</span>
        {avecDonnees.map((c) => {
          const t = trace(c.id);
          const o = lectureA(c, survol);
          return (
            <span key={c.id} className="inline-flex flex-wrap items-baseline gap-x-1.5 text-[0.8rem]">
              <svg width="16" height="8" aria-hidden className="shrink-0 self-center">
                <line x1="0" y1="4" x2="16" y2="4" stroke={t.couleur} strokeWidth="2" strokeDasharray={t.tirets} />
              </svg>
              <span className="text-encre-2">{c.libelle}</span>
              <span className="font-mono font-semibold whitespace-nowrap tabular-nums">{o ? c.formater(o.valeur) : '—'}</span>
              {o && c.complement && <span className="font-mono text-[0.66rem] whitespace-nowrap text-encre-3">{c.complement(o, survol !== null)}</span>}
              {retirer && avecDonnees.length > 1 && (
                <button type="button" onClick={() => retirer(c.id)} className="self-center text-encre-3 hover:text-accent" aria-label={`Retirer ${c.libelle} du graphique`} title="Retirer">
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
          aria-label={`Graphique : ${avecDonnees.map((c) => c.libelle).join(', ')}`}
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
          {grades.map(({ t, libelle }) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={H - MARGE.bas} y2={H - MARGE.bas + 4} stroke="var(--encre-3)" />
              <text x={x(t)} y={H - 6} textAnchor={x(t) < MARGE.gauche + 20 ? "start" : x(t) > L - MARGE.droite - 20 ? "end" : "middle"} className="fill-encre-3 font-mono text-[10px]">
                {libelle}
              </text>
            </g>
          ))}

          {traces.map(({ c, pts }) => {
            const t = trace(c.id);
            const dernier = pts.at(-1);
            return (
              <g key={c.id}>
                <path d={chemin(c.escalier, pts)} fill="none" stroke={t.couleur} strokeWidth="1.8" strokeDasharray={t.tirets} strokeLinejoin="round" strokeLinecap="round" />
                {dernier && survol === null && !c.escalier && <circle cx={x(dernier.t)} cy={y(dernier.v)} r="2.6" fill={t.couleur} />}
              </g>
            );
          })}

          {survol !== null && (
            <g pointerEvents="none">
              <line x1={x(survol)} x2={x(survol)} y1={MARGE.haut} y2={H - MARGE.bas} stroke="var(--encre-3)" strokeDasharray="2 2" />
              {avecDonnees.map((c) => {
                const o = valeurA(c, survol);
                return o ? <circle key={c.id} cx={x(survol)} cy={y(o.valeur)} r="3.2" fill="var(--surface)" stroke={trace(c.id).couleur} strokeWidth="2" /> : null;
              })}
            </g>
          )}
        </svg>
        {survol !== null && <Bulle />}
      </div>
    </figure>
  );
}
