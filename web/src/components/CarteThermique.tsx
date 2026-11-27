/**
 * Carte thermique : les séries de la liste des chiffres en tuiles, colorées selon leur variation
 * sur une séance, une semaine, un mois ou un an (`@ecofi/shared/carte`). Bleu : hausse ; ambre :
 * baisse ; plus soutenu quand le mouvement est grand pour la série (en écarts-types). Pas de vert
 * ni de rouge : une hausse du VIX ou des taux n'est ni bonne ni mauvaise.
 * En mode terminal, une tuile ouvre le graphique de la série.
 */
import { carteThermique, ECHELLE_CARTE, HORIZONS, intensite, type Horizon, type Tuile } from '@ecofi/shared/carte';
import { formaterScore } from '@ecofi/shared/mouvements';
import { formaterEcart, formaterValeur, libellePeriode, type Observation } from '@ecofi/shared/series';
import { useState } from 'react';

/** « 24/11 » pour une séance, « oct. » pour un mois (l'année est dans l'infobulle). */
const quand = (periode: string) => (periode.length === 10 ? libellePeriode(periode).slice(0, 5) : libellePeriode(periode).split(' ')[0]);

/** Part de la couleur dans le fond de la tuile, de 6 % (mouvement nul) à 58 % (3 σ et plus). */
const fond = (t: Tuile) => {
  if (t.score === null || t.variation === 0) return undefined;
  const part = Math.round(6 + 52 * intensite(t.score));
  return `color-mix(in srgb, var(${t.variation > 0 ? '--carte-hausse' : '--carte-baisse'}) ${part}%, var(--surface))`;
};

export function CarteThermique({ series, dense = false, choisir }: { series: { id: string; observations: Observation[] }[]; dense?: boolean; choisir?: (id: string) => void }) {
  const [horizon, setHorizon] = useState<Horizon>('1j');
  const familles = carteThermique(series, horizon);
  const libelle = HORIZONS.find((h) => h.id === horizon)!.libelle;
  const bouton = dense
    ? 'h-6 bg-surface-2 px-2 font-mono text-[0.64rem] font-semibold tracking-wider text-encre-2 uppercase hover:text-accent aria-pressed:bg-accent aria-pressed:text-accent-encre'
    : 'h-7 rounded-md px-2.5 text-[0.8rem] font-medium text-encre-3 hover:text-encre aria-pressed:bg-surface aria-pressed:text-encre aria-pressed:shadow-sm';

  return (
    <div className={dense ? 'px-3 pt-2.5 pb-3' : ''}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div role="group" aria-label="Horizon de la variation" className={dense ? 'flex gap-px' : 'inline-flex rounded-lg bg-surface-2 p-0.5'}>
          {HORIZONS.map((h) => (
            <button key={h.id} type="button" aria-pressed={horizon === h.id} onClick={() => setHorizon(h.id)} className={bouton} title={`Variation ${h.libelle}`}>
              {h.court}
            </button>
          ))}
        </div>
        <Legende dense={dense} />
      </div>

      {(horizon === '1j' || horizon === '1s') && (
        <p className={`mt-2 text-encre-3 ${dense ? 'font-mono text-[0.66rem]' : 'text-xs'}`}>Séries mensuelles (BCE, OCDE) : sur un mois ou un an seulement.</p>
      )}

      {familles.length === 0 ? (
        <p className="mt-3 text-[0.85rem] text-encre-3">Pas encore assez d’historique pour cette carte.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {familles.map((f) => (
            <section key={f.id} aria-label={f.libelle}>
              <h3 className={`mb-1 text-encre-3 ${dense ? 'font-mono text-[0.6rem] font-semibold tracking-[0.12em] uppercase' : 'etiquette'}`}>{f.libelle}</h3>
              <ul className={`grid gap-1 ${dense ? 'grid-cols-[repeat(auto-fill,minmax(6.6rem,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(5.4rem,1fr))]'}`}>
                {f.tuiles.map((t) => (
                  <li key={t.serie.id}>
                    <Case t={t} dense={dense} libelle={libelle} choisir={choisir} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className={`mt-3 text-encre-3 ${dense ? 'font-mono text-[0.66rem]' : 'text-xs'}`}>
        Couleur : ampleur du mouvement pour la série, en écarts-types de ses variations de même horizon (pleine à {ECHELLE_CARTE} σ). Rendement pour un prix ou
        un indice, écart en points pour un taux. Pâle : série en retard de plus de 7 jours.
        {choisir ? ' Une tuile ouvre son graphique.' : ''}
      </p>
    </div>
  );
}

function Case({ t, dense, libelle, choisir }: { t: Tuile; dense: boolean; libelle: string; choisir?: ((id: string) => void) | undefined }) {
  const s = t.serie;
  const ecart = formaterEcart(s, t.de.valeur, t.a.valeur);
  const titre = `${s.libelle} : ${formaterValeur(s, t.de.valeur)} (${libellePeriode(t.de.periode)}) → ${formaterValeur(s, t.a.valeur)} (${libellePeriode(t.a.periode)}), ${ecart} ${libelle}${
    t.score === null ? ' ; historique trop court pour l’ampleur' : ` ; ${formaterScore(t.score)}`
  }${t.figee ? ' ; série en retard' : ''}`;
  const contenu = (
    <>
      <span className={`block truncate font-semibold ${dense ? 'text-[0.72rem]' : 'text-[0.74rem]'}`}>{s.court}</span>
      <span className={`block font-semibold tabular-nums ${dense ? 'font-mono text-[0.78rem]' : 'text-[0.86rem]'}`}>
        <span aria-hidden className="mr-0.5 text-[0.6rem]">
          {t.variation > 0 ? '▲' : t.variation < 0 ? '▼' : ''}
        </span>
        {ecart}
      </span>
      <span className="block truncate font-mono text-[0.6rem] text-encre-2 tabular-nums">
        {t.score === null ? '— σ' : formaterScore(t.score)}
        {t.figee || t.a.periode.length === 7 ? ` · ${quand(t.a.periode)}` : ''}
      </span>
    </>
  );
  const classe = `block w-full border border-trait/60 px-1.5 py-1 text-left text-encre ${dense ? '' : 'rounded-md'} ${t.figee ? 'opacity-50' : ''}`;
  const style = { background: fond(t) ?? 'var(--surface)' };
  return choisir ? (
    <button type="button" onClick={() => choisir(s.id)} title={titre} aria-label={titre} className={`${classe} hover:border-encre-3`} style={style}>
      {contenu}
    </button>
  ) : (
    <div title={titre} aria-label={titre} role="img" className={classe} style={style}>
      {contenu}
    </div>
  );
}

function Legende({ dense }: { dense: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 text-encre-3 ${dense ? 'font-mono text-[0.62rem]' : 'text-[0.72rem]'}`} aria-label="Légende : ambre pour une baisse, bleu pour une hausse">
      <span>▼ baisse</span>
      <span
        aria-hidden
        className="h-2 w-20 border border-trait/60"
        style={{
          background:
            'linear-gradient(to right, color-mix(in srgb, var(--carte-baisse) 58%, var(--surface)), var(--surface), color-mix(in srgb, var(--carte-hausse) 58%, var(--surface)))',
        }}
      />
      <span>hausse ▲</span>
    </div>
  );
}
