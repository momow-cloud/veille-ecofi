import { describe, expect, it, vi } from 'vitest';
import { SERIES } from '@ecofi/shared';
import { releverSerie, releverSeries, seriesDuPassage } from '../src/series.ts';

const CSV = 'KEY,FREQ,TIME_PERIOD,OBS_VALUE\nX,M,2026-09,3.8\nX,M,2026-10,4\n';
const ipch = SERIES.find((s) => s.id === 'ipch')!;
const CSV_FRED = 'observation_date,SP500\n2026-11-19,7175.83\n2026-11-20,6910.39\n';
/** Répond comme la source interrogée : FRED ou le portail de la BCE. */
const csv = () => vi.fn().mockImplementation(async (url: string) => new Response(String(url).includes('fred.stlouisfed.org') ? CSV_FRED : CSV));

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
      .mockImplementation(async (url: string) => new Response(String(url).includes('fred.stlouisfed.org') ? CSV_FRED : CSV));
    const r = await releverSeries({ faireFetch, attenteMs: 0 });
    expect(r).toHaveLength(SERIES.length);
    expect(r.slice(0, 3).map((x) => x.erreur)).toEqual(['HTTP 404', 'délai dépassé', 'aucune observation']);
    expect(r.slice(3).every((x) => !x.erreur && x.observations.length === 2)).toBe(true);
    expect(faireFetch).toHaveBeenCalledTimes(SERIES.length + 2);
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
});

describe('séries à tour de rôle', () => {
  it('partage les séries de la BCE en deux moitiés disjointes, et relève FRED à chaque fois', () => {
    const fred = SERIES.filter((s) => s.source === 'fred').map((s) => s.id);
    const a = seriesDuPassage(0, 2).map((s) => s.id);
    const b = seriesDuPassage(1, 2).map((s) => s.id);
    expect(fred.length).toBeGreaterThan(0);
    expect(a.filter((id) => b.includes(id)).sort()).toEqual([...fred].sort());
    expect([...new Set([...a, ...b])].sort()).toEqual(SERIES.map((s) => s.id).sort());
    expect(seriesDuPassage(7, 2)).toEqual(seriesDuPassage(1, 2));
  });
});
