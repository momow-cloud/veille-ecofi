import { describe, expect, it, vi } from 'vitest';
import { SERIES, TOUTES_LES_SERIES } from '@ecofi/shared';
import { releverBri, releverCftc, releverSerie, releverSeries, seriesDuPassage } from '../src/series.ts';

const CSV = 'KEY,FREQ,TIME_PERIOD,OBS_VALUE\nX,M,2026-09,3.8\nX,M,2026-10,4\n';
const ipch = SERIES.find((s) => s.id === 'ipch')!;
const CSV_FRED = 'observation_date,SP500\n2026-11-19,7175.83\n2026-11-20,6910.39\n';
const CSV_OFR = 'Date,OFR FSI,Credit\n2026-11-20,-0.9,0.1\n2026-11-23,-1.082,-0.806\n';
const CSV_BRI = 'FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE\nD,US,2026-09-15,3.625\nD,US,2026-09-16,NaN\nD,US,2026-09-17,3.875\nD,US,2026-09-18,3.875\nD,CH,2026-09-15,0\nD,CH,2026-09-16,0\n';
const JSON_CFTC = JSON.stringify([
  { report_date_as_yyyy_mm_dd: '2026-11-10T00:00:00.000', cftc_contract_market_code: '099741', noncomm_positions_long_all: '240000', noncomm_positions_short_all: '350000' },
  { report_date_as_yyyy_mm_dd: '2026-11-17T00:00:00.000', cftc_contract_market_code: '099741', noncomm_positions_long_all: '230074', noncomm_positions_short_all: '372784' },
]);
/** Répond comme la source interrogée : FRED, l'OFR, la BRI, la CFTC ou le portail de la BCE. */
const reponse = (url: string) =>
  new Response(
    url.includes('fred.stlouisfed.org')
      ? CSV_FRED
      : url.includes('financialresearch.gov')
        ? CSV_OFR
        : url.includes('stats.bis.org')
          ? CSV_BRI
          : url.includes('publicreporting.cftc.gov')
            ? JSON_CFTC
            : CSV,
  );
const csv = () => vi.fn().mockImplementation(async (url: string) => reponse(String(url)));

describe('relevé des séries de la BCE', () => {
  it('lit une série et demande du CSV', async () => {
    const faireFetch = csv();
    const r = await releverSerie(ipch, { faireFetch });
    expect(r.erreur).toBeUndefined();
    expect(r.observations).toEqual([{ periode: '2026-09', valeur: 3.8 }, { periode: '2026-10', valeur: 4 }]);
    expect(faireFetch.mock.calls[0]![0]).toContain('data-api.ecb.europa.eu/service/data/HICP/M.U2.N.000000.4D0.ANR?format=csvdata');
  });

  it('cherche le taux directeur sur trois ans', async () => {
    const faireFetch = csv();
    await releverSerie(SERIES.find((s) => s.id === 'bce-depot')!, { faireFetch, maintenant: new Date('2026-11-23T00:00:00Z') });
    expect(faireFetch.mock.calls[0]![0]).toContain('startPeriod=2023-01-01');
  });

  it('refait un essai après une panne passagère, y compris une page d’erreur servie en 200', async () => {
    const faireFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('<html>ECB Data Portal… HTTP status code: 503</html>'))
      .mockImplementation(async () => new Response(CSV));
    const r = await releverSerie(ipch, { faireFetch, attenteMs: 0 });
    expect(r.erreur).toBeUndefined();
    expect(faireFetch).toHaveBeenCalledTimes(2);
  });

  it('une série en échec n’arrête pas les autres', async () => {
    const faireFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('non', { status: 404 }))
      .mockResolvedValueOnce(new Response('non', { status: 404 }))
      .mockRejectedValueOnce(new Error('délai dépassé'))
      .mockRejectedValueOnce(new Error('délai dépassé'))
      .mockResolvedValueOnce(new Response('observation_date,SP500\n'))
      .mockImplementation(async (url: string) => reponse(String(url)));
    const r = await releverSeries({ faireFetch, attenteMs: 0 });
    expect(r).toHaveLength(TOUTES_LES_SERIES.length);
    const autres = r.filter((x) => x.serie.source !== 'bri' && x.serie.source !== 'cftc');
    const bri = r.filter((x) => x.serie.source === 'bri');
    expect(autres.slice(0, 3).map((x) => x.erreur)).toEqual(['HTTP 404', 'délai dépassé', 'aucune observation']);
    expect(autres.slice(3).every((x) => !x.erreur && x.observations.length === 2)).toBe(true);
    // La BRI d'un seul appel : la Fed a bougé (la valeur du bord de fenêtre n'est pas envoyée), la BNS non.
    expect(bri.every((x) => !x.erreur)).toBe(true);
    expect(bri.find((x) => x.serie.cle === 'US')!.observations).toEqual([{ periode: '2026-09-17', valeur: 3.875 }]);
    expect(bri.find((x) => x.serie.cle === 'CH')!.observations).toEqual([]);
    // La CFTC d'un seul appel aussi : l'euro a ses deux semaines, un marché absent de la réponse est en échec.
    const cftc = r.filter((x) => x.serie.source === 'cftc');
    expect(cftc.find((x) => x.serie.id === 'cftc-euro')!.observations).toEqual([
      { periode: '2026-11-10', valeur: -110_000 },
      { periode: '2026-11-17', valeur: -142_710 },
    ]);
    expect(cftc.find((x) => x.serie.id === 'cftc-or')!.erreur).toBe('aucune observation');
    expect(faireFetch).toHaveBeenCalledTimes(autres.length + 1 + 2 + 1);
  });

  it('relevé historique de la BRI : depuis 1999, la première valeur gardée', async () => {
    const faireFetch = csv();
    const r = await releverBri(TOUTES_LES_SERIES.filter((s) => s.cle === 'US' && s.source === 'bri'), { faireFetch, historique: true });
    expect(faireFetch.mock.calls[0]![0]).toContain('WS_CBPOL/1.0/D.?startPeriod=1999-01-01&format=csv&detail=dataonly');
    expect(r[0]!.observations).toEqual([{ periode: '2026-09-15', valeur: 3.625 }, { periode: '2026-09-17', valeur: 3.875 }]);
  });

  it('BRI en panne : toutes les banques en échec, sans arrêter le reste', async () => {
    const faireFetch = vi.fn().mockResolvedValue(new Response('<html>erreur</html>'));
    const r = await releverBri(TOUTES_LES_SERIES.filter((s) => s.source === 'bri'), { faireFetch, attenteMs: 0 });
    expect(faireFetch).toHaveBeenCalledTimes(2);
    expect(r.every((x) => x.erreur && x.observations.length === 0)).toBe(true);
  });

  it('CFTC : huit semaines en relevé courant, dix ans en historique ; en panne, tous les marchés en échec', async () => {
    const marches = TOUTES_LES_SERIES.filter((s) => s.source === 'cftc');
    const maintenant = new Date('2026-11-26T00:00:00Z');
    const faireFetch = csv();
    await releverCftc(marches, { faireFetch, maintenant });
    await releverCftc(marches, { faireFetch, maintenant, historique: true });
    expect(decodeURIComponent(String(faireFetch.mock.calls[0]![0]))).toContain("'2026-09-27T00:00:00'");
    expect(decodeURIComponent(String(faireFetch.mock.calls[1]![0]))).toContain("'2016-11-");
    const enPanne = vi.fn().mockResolvedValue(new Response('<html>erreur</html>'));
    const r = await releverCftc(marches, { faireFetch: enPanne, attenteMs: 0 });
    expect(enPanne).toHaveBeenCalledTimes(2);
    expect(r.every((x) => x.erreur && x.observations.length === 0)).toBe(true);
  });

  it("saute les séries restantes une fois le temps du relevé écoulé", async () => {
    const faireFetch = csv();
    const r = await releverSeries({ faireFetch, budgetMs: 0 });
    expect(r.every((x) => x.erreur === "temps du relevé dépassé")).toBe(true);
    expect(faireFetch).not.toHaveBeenCalled();
  });
});

describe('relevé historique des séries', () => {
  it('demande toute la série, et le taux directeur depuis 1999', async () => {
    const faireFetch = csv();
    await releverSerie(ipch, { faireFetch, historique: true });
    await releverSerie(SERIES.find((s) => s.id === 'bce-depot')!, { faireFetch, historique: true });
    expect(faireFetch.mock.calls[0]![0]).not.toContain('lastNObservations');
    expect(faireFetch.mock.calls[1]![0]).toContain('startPeriod=1999-01-01');
  });

  it('demande quatre ans de la courbe de la BCE, pas tout son historique', async () => {
    const faireFetch = csv();
    const point = TOUTES_LES_SERIES.find((s) => s.id === 'yc-euro-10y')!;
    await releverSerie(point, { faireFetch, historique: true, maintenant: new Date('2026-11-25T00:00:00Z') });
    await releverSerie(point, { faireFetch, maintenant: new Date('2026-11-25T00:00:00Z') });
    expect(faireFetch.mock.calls[0]![0]).toContain('YC/B.U2.EUR.4F.G_N_A.SV_C_YM.SR_10Y?format=csvdata&detail=dataonly&startPeriod=2022-11-');
    expect(faireFetch.mock.calls[1]![0]).toContain('lastNObservations=25');
  });
});

describe('séries à tour de rôle', () => {
  it('partage les séries de la BCE en deux moitiés disjointes, et relève FRED à chaque fois', () => {
    const fred = TOUTES_LES_SERIES.filter((s) => s.source !== 'bce' && s.source !== 'ocde').map((s) => s.id);
    const a = seriesDuPassage(0, 2).map((s) => s.id);
    const b = seriesDuPassage(1, 2).map((s) => s.id);
    expect(fred.length).toBeGreaterThan(0);
    expect(a.filter((id) => b.includes(id)).sort()).toEqual([...fred].sort());
    expect([...new Set([...a, ...b])].sort()).toEqual(TOUTES_LES_SERIES.map((s) => s.id).sort());
    expect(seriesDuPassage(7, 2)).toEqual(seriesDuPassage(1, 2));
  });
});

describe('actions européennes de l’OCDE', () => {
  it('demande l’indice d’un pays en CSV (25 mois, ou tout en historique) et le lit comme la BCE', async () => {
    const faireFetch = vi.fn().mockImplementation(
      async () =>
        new Response(
          'DATAFLOW,REF_AREA,FREQ,MEASURE,UNIT_MEASURE,ACTIVITY,ADJUSTMENT,TRANSFORMATION,TIME_HORIZ,METHODOLOGY,TIME_PERIOD,OBS_VALUE,OBS_STATUS\n' +
            'OECD.SDD.STES:DSD_STES@DF_FINMARK(4.0),FRA,M,SHARE,IX,_Z,_Z,_Z,_Z,N,2026-10,157.033,A\n' +
            'OECD.SDD.STES:DSD_STES@DF_FINMARK(4.0),FRA,M,SHARE,IX,_Z,_Z,_Z,_Z,N,2026-09,162.9005,A\n',
        ),
    );
    const france = SERIES.find((s) => s.id === 'actions-france')!;
    const r = await releverSerie(france, { faireFetch });
    await releverSerie(france, { faireFetch, historique: true });
    expect(faireFetch.mock.calls[0]![0]).toBe('https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_FINMARK,4.0/FRA.M.SHARE.IX.....?format=csv&lastNObservations=25');
    expect(faireFetch.mock.calls[1]![0]).not.toContain('lastNObservations');
    // Sans langue explicite, Node envoie « Accept-Language: * » et l'OCDE répond 500.
    expect(faireFetch.mock.calls[0]![1].headers['accept-language']).toBe('fr');
    expect(r.observations).toEqual([
      { periode: '2026-09', valeur: 162.9005 },
      { periode: '2026-10', valeur: 157.033 },
    ]);
  });
});

describe('indice de stress de l’OFR', () => {
  it('lit la colonne de l’indice dans le fichier de l’OFR', async () => {
    const faireFetch = csv();
    const r = await releverSerie(SERIES.find((s) => s.id === 'ofr-stress')!, { faireFetch });
    expect(faireFetch.mock.calls[0]![0]).toBe('https://www.financialresearch.gov/financial-stress-index/data/fsi.csv');
    expect(r.observations).toEqual([{ periode: '2026-11-20', valeur: -0.9 }, { periode: '2026-11-23', valeur: -1.082 }]);
  });
});
