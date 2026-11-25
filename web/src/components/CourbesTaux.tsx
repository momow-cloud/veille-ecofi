/**
 * Courbe des taux (fonction GC d'un terminal) : rendement par maturité, États-Unis (Treasuries,
 * FRED) ou zone euro (emprunts d'État AAA, BCE), à la dernière séance et, au choix, il y a une
 * semaine, un mois, un an. Axe des maturités logarithmique (1 mois à 30 ans), en SVG fait main.
 * Sous le graphique : le tableau des taux et des écarts en points de base, puis les pentes.
 * Pas de couleur de jugement : une pentification n'est ni bonne ni mauvaise.
 */
import { COMPARAISONS, formaterPb, formaterPente, type CourbeDatee, type CourbeLue, type IdComparaison } from '@ecofi/shared/courbes';
import { libellePeriode } from '@ecofi/shared/series';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { graduations } from '@/lib/graphique';
import { useChargement } from '@/lib/hooks';
import { api } from '@/services/api';

/** Tracé de chaque date : la dernière séance à l'accent, les autres distinguées par la couleur et le tiret. */
const TRACE: Record<IdComparaison, { couleur: string; tirets?: string; court: string }> = {
  derniere: { couleur: 'var(--accent)', court: 'Dernière' },
  semaine: { couleur: '#3f9a6e', tirets: '2 3', court: '1 sem.' },
  mois: { couleur: 'var(--encre)', tirets: '5 3', court: '1 mois' },
  an: { couleur: '#b0569a', court: '1 an' },
};

const MARGE = { haut: 12, droite: 14, bas: 22, gauche: 38 };
const NOMBRE = (v: number) => v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function CourbesTaux({ dense = false, hauteur = 240 }: { dense?: boolean; hauteur?: number }) {
  const { donnees, chargement, erreur, recharger } = useChargement(() => api.courbes(), []);
  const [zone, setZone] = useState<CourbeLue['id']>('usa');
  const [affichees, setAffichees] = useState<IdComparaison[]>(['derniere', 'mois', 'an']);
  const [tableauOuvert, setTableauOuvert] = useState(false);

  if (chargement && !donnees) return <p className="px-3 py-3 font-mono text-[0.72rem] text-encre-3 uppercase">Chargement…</p>;
  if (erreur)
    return (
      <p className="px-3 py-3 text-[0.8rem] text-panne">
        {erreur}{' '}
        <button className="underline" onClick={recharger}>
          Réessayer
        </button>
      </p>
    );
  const courbe = donnees?.courbes.find((c) => c.id === zone) ?? donnees?.courbes[0];
  if (!courbe) return <p className="px-3 py-3 text-[0.85rem] text-encre-3">Pas encore de courbe : elle arrive avec la prochaine collecte.</p>;

  const derniere = courbe.courbes.find((c) => c.id === 'derniere');
  const tracees = courbe.courbes.filter((c) => affichees.includes(c.id) && c.points.some((p) => p.valeur != null));
  const basculer = (id: IdComparaison) => id !== 'derniere' && setAffichees((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  const bouton = dense
    ? 'h-6 bg-surface-2 px-2 font-mono text-[0.64rem] font-semibold tracking-wider text-encre-2 uppercase hover:text-accent aria-pressed:bg-accent aria-pressed:text-accent-encre'
    : 'h-7 rounded-md px-2.5 text-[0.8rem] font-medium text-encre-3 hover:text-encre aria-pressed:bg-surface aria-pressed:text-encre aria-pressed:shadow-sm';

  return (
    <div className={dense ? 'px-3 pt-2' : ''}>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div role="group" aria-label="Courbe affichée" className={`flex ${dense ? 'gap-px' : 'rounded-lg bg-surface-2 p-0.5'}`}>
          {(donnees?.courbes ?? []).map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === courbe.id} onClick={() => setZone(c.id)} className={bouton}>
              {c.libelle}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Dates comparées" className="flex flex-wrap gap-x-3 gap-y-1">
          {COMPARAISONS.map((c) => {
            const t = TRACE[c.id];
            const active = affichees.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                disabled={c.id === 'derniere'}
                onClick={() => basculer(c.id)}
                title={c.id === 'derniere' ? 'Toujours affichée' : active ? `Masquer : ${c.libelle.toLowerCase()}` : `Comparer : ${c.libelle.toLowerCase()}`}
                className={`inline-flex items-center gap-1.5 text-[0.74rem] ${active ? 'text-encre' : 'text-encre-3 line-through decoration-encre-3/60'} ${dense ? 'font-mono uppercase tracking-wider text-[0.64rem]' : ''} disabled:cursor-default`}
              >
                <svg width="16" height="8" aria-hidden className="shrink-0">
                  <line x1="0" y1="4" x2="16" y2="4" stroke={t.couleur} strokeWidth="2.2" strokeDasharray={t.tirets} opacity={active ? 1 : 0.35} />
                </svg>
                {t.court}
              </button>
            );
          })}
        </div>
      </div>

      <Trace tracees={tracees} hauteur={hauteur} />

      {dense || tableauOuvert ? (
        <Tableau courbe={courbe} dense={dense} />
      ) : (
        // Téléphone : le détail par maturité replié, pour ne pas repousser les autres chiffres de deux écrans.
        <button type="button" onClick={() => setTableauOuvert(true)} aria-expanded={false} className="mt-2 inline-flex items-center gap-1 text-[0.82rem] font-medium text-accent">
          <ChevronRight size={14} aria-hidden /> Taux et écarts par maturité
        </button>
      )}

      <ul className={`mt-3 grid gap-1 ${dense ? 'font-mono text-[0.72rem]' : 'text-[0.84rem]'}`}>
        {courbe.pentes.map((p) => {
          const auj = p.valeurs.derniere;
          return (
            <li key={p.id} className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-encre-2">Pente {p.libelle}</span>
              <strong className="font-semibold text-accent tabular-nums">{auj == null ? '—' : formaterPente(auj)}</strong>
              {auj != null && auj < 0 && <span className="text-encre-3">(inversée)</span>}
              <span className="text-encre-3 tabular-nums">
                {(['mois', 'an'] as const).map((id) => {
                  const v = p.valeurs[id];
                  return v == null ? null : <span key={id} className="ml-2">{TRACE[id].court} : {formaterPente(v)}</span>;
                })}
              </span>
            </li>
          );
        })}
      </ul>

      <p className={`mt-3 flex flex-wrap items-center gap-x-1 text-encre-3 ${dense ? 'font-mono text-[0.64rem] uppercase' : 'text-xs'}`}>
        {courbe.detail}. {courbe.source}
        {derniere?.points.find((p) => p.periode)?.periode && <>, séance du {libellePeriode(derniere.points.reduce((m, p) => (p.periode && p.periode > m ? p.periode : m), ''))}</>}.
        <a href={courbe.lien} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 hover:text-accent" aria-label={`Source : ${courbe.source}`}>
          <ExternalLink size={11} aria-hidden />
        </a>
      </p>
    </div>
  );
}

/** Le graphique : une ligne par date, un point par maturité. */
function Trace({ tracees, hauteur }: { tracees: CourbeDatee[]; hauteur: number }) {
  const boite = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(0);
  useLayoutEffect(() => {
    const el = boite.current;
    if (!el) return;
    setLargeur(el.clientWidth);
    const obs = new ResizeObserver(([e]) => setLargeur(Math.floor(e?.contentRect.width ?? 0)));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const maturites = [...new Set(tracees.flatMap((c) => c.points.map((p) => p.mois)))].sort((a, b) => a - b);
  const valeurs = tracees.flatMap((c) => c.points.flatMap((p) => (p.valeur == null ? [] : [p.valeur])));
  if (valeurs.length === 0 || maturites.length === 0) return <div ref={boite} />;

  const ticks = graduations(Math.min(...valeurs), Math.max(...valeurs));
  const [vMin, vMax] = [ticks[0] ?? 0, ticks.at(-1) ?? 1];
  const decimales = Math.max(0, ...ticks.map((v) => (String(v).split('.')[1] ?? '').length));
  const L = Math.max(largeur, 240);
  const H = hauteur;
  const [lMin, lMax] = [Math.log(maturites[0] ?? 1), Math.log(maturites.at(-1) ?? 360)];
  const x = (mois: number) => MARGE.gauche + ((Math.log(mois) - lMin) / (lMax - lMin || 1)) * (L - MARGE.gauche - MARGE.droite);
  const y = (v: number) => MARGE.haut + (1 - (v - vMin) / (vMax - vMin || 1)) * (H - MARGE.haut - MARGE.bas);
  // Étiquettes de maturité espacées d'au moins 24 px : on saute celles qui se chevauchent, en
  // gardant toujours la plus longue maturité (30 ans) au bout de l'axe.
  const etiquettes = tracees[0]?.points ?? [];
  const visibles: typeof etiquettes = [];
  for (const p of etiquettes) if (!visibles.length || x(p.mois) - x(visibles.at(-1)!.mois) >= 24) visibles.push(p);
  const bout = etiquettes.at(-1);
  if (bout && visibles.at(-1) !== bout) {
    if (x(bout.mois) - x(visibles.at(-1)!.mois) < 24) visibles.pop();
    visibles.push(bout);
  }
  // La dernière séance par-dessus les autres.
  const ordre = [...tracees].sort((a, b) => (a.id === 'derniere' ? 1 : b.id === 'derniere' ? -1 : 0));

  return (
    <div ref={boite} className="relative">
      <svg width={L} height={H} role="img" aria-label={`Courbe des taux : ${tracees.map((c) => c.libelle.toLowerCase()).join(', ')}`} className="block">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={MARGE.gauche} x2={L - MARGE.droite} y1={y(v)} y2={y(v)} stroke={v === 0 ? 'var(--encre-3)' : 'var(--trait)'} strokeWidth="1" />
            <text x={MARGE.gauche - 6} y={y(v)} dy="0.32em" textAnchor="end" className="fill-encre-3 font-mono text-[10px] tabular-nums">
              {v.toLocaleString('fr-FR', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })} %
            </text>
          </g>
        ))}
        {visibles.map((p) => (
          <text key={p.mois} x={x(p.mois)} y={H - 6} textAnchor="middle" className="fill-encre-3 font-mono text-[10px]">
            {p.libelle}
          </text>
        ))}
        {ordre.map((c) => {
          const t = TRACE[c.id];
          const pts = c.points.filter((p) => p.valeur != null);
          const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.mois).toFixed(1)},${y(p.valeur!).toFixed(1)}`).join('');
          return (
            <g key={c.id}>
              <path d={d} fill="none" stroke={t.couleur} strokeWidth={c.id === 'derniere' ? 2.2 : 1.6} strokeDasharray={t.tirets} strokeLinejoin="round" strokeLinecap="round" />
              {pts.map((p) => (
                <circle key={p.mois} cx={x(p.mois)} cy={y(p.valeur!)} r={c.id === 'derniere' ? 2.8 : 2} fill={c.id === 'derniere' ? t.couleur : 'var(--surface)'} stroke={t.couleur} strokeWidth="1.4">
                  <title>{`${p.libelle} · ${c.libelle} : ${NOMBRE(p.valeur!)} %${p.periode ? ` (${libellePeriode(p.periode)})` : ''}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Taux de la dernière séance par maturité, et l'écart en points de base avec chaque date. */
function Tableau({ courbe, dense }: { courbe: CourbeLue; dense: boolean }) {
  const parId = Object.fromEntries(courbe.courbes.map((c) => [c.id, c])) as Partial<Record<IdComparaison, CourbeDatee>>;
  const auj = parId.derniere;
  if (!auj) return null;
  const colonnes = ['semaine', 'mois', 'an'] as const;
  const grille = 'grid grid-cols-[2.6rem_minmax(0,1fr)_repeat(3,minmax(0,1fr))] items-baseline gap-x-2';
  return (
    <div className={`mt-3 ${dense ? 'font-mono' : ''}`} role="table" aria-label={`Taux par maturité, ${courbe.libelle}`}>
      <div role="row" className={`${grille} border-b border-trait pb-1 font-mono text-[0.6rem] font-semibold tracking-[0.12em] text-encre-3 uppercase`}>
        <span role="columnheader">Mat.</span>
        <span role="columnheader" className="text-right">Taux</span>
        {colonnes.map((id) => (
          <span key={id} role="columnheader" className="text-right" title={`Écart en points de base avec ${COMPARAISONS.find((c) => c.id === id)?.libelle.toLowerCase()}`}>
            {TRACE[id].court}
          </span>
        ))}
      </div>
      {auj.points.map((p) => (
        <div key={p.mois} role="row" className={`${grille} border-b border-trait/50 py-[0.3rem] text-[0.8rem] tabular-nums`}>
          <span role="cell" className="font-mono text-[0.72rem] font-semibold text-encre-2">{p.libelle}</span>
          <span role="cell" className="text-right font-semibold text-accent" title={p.periode ? `Séance du ${libellePeriode(p.periode)}` : undefined}>
            {p.valeur == null ? '—' : `${NOMBRE(p.valeur)} %`}
          </span>
          {colonnes.map((id) => {
            const avant = parId[id]?.points.find((q) => q.mois === p.mois)?.valeur;
            return (
              <span key={id} role="cell" className="text-right text-[0.74rem] text-encre-2" title={avant != null ? `${NOMBRE(avant)} %` : undefined}>
                {p.valeur != null && avant != null ? formaterPb(Math.round((p.valeur - avant) * 100)) : '—'}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
