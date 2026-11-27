import { describe, expect, it } from 'vitest';
import {
  comparerCommuniques,
  comparerTextes,
  extraireBce,
  extraireFed,
  idCommuniqueValide,
  lireListeBce,
  lireListeFed,
  texteHtml,
  urlCommunique,
} from '../src/communiques.ts';

// Fragments qui reprennent la structure des vraies pages (relevées le 27/11/2026).
const LISTE_FED = `
  <strong>Statement:</strong><br>
  <a href="/monetarypolicy/files/monetary20261028a1.pdf">PDF</a> | <a href="/newsevents/pressreleases/monetary20261028a.htm">HTML</a><br>
  <a href="/newsevents/pressreleases/monetary20250822a.htm">Statement on Longer-Run Goals and Monetary Policy Strategy</a>
  <strong>Statement:</strong><br>
  <a href="/monetarypolicy/files/monetary20260916a1.pdf">PDF</a> | <a href="/newsevents/pressreleases/monetary20260916a.htm">HTML</a><br>`;

const LISTE_BCE = `
  <a href="/press/pr/date/2026/html/ecb.mp260910~314e508016.en.html">Monetary policy decisions</a>
  <a href="/press/pr/date/2026/html/ecb.mp260910~314e508016.fr.html">FR</a>
  <a href="/press/accounts/2026/html/ecb.mg260709~0e7f8241c9.en.html">Account</a>
  <a href="/press/pr/date/2026/html/ecb.mp261029~9a493adf17.en.html">Monetary policy decisions</a>`;

const PAGE_FED = `
  <div id="article">
    <div class="heading col-xs-12 col-sm-8 col-md-8">
      <p class="article__time">October 28, 2026</p>
      <h3 class="title">Federal Reserve issues FOMC statement</h3>
      <p class="releaseTime">For release at 2:00 p.m. EDT
    </div>
    <div class="col-xs-12 col-sm-8 col-md-8">
      <p>The Federal Open Market Committee approved the following statement for release by a 10 &ndash; 2 vote:</p>
      <p>The Committee decided to maintain the target range at 3-3/4 to 4 percent.</p>
      <p>Inflation remains elevated.<strong> </strong>The Committee&#39;s goal is 2 percent.</p>
      <p>&nbsp;</p>
      <p>For media inquiries, please email us.</p>
      <p><a href="/x">Implementation Note issued October 28, 2026</a></p>
    </div>
  </div>`;

const PAGE_BCE = `
  <div class="section">menu</div>
  <main >
    <div class="title"><h1>Décisions de politique monétaire</h1></div>
    <div class="section"><p class="ecb-publicationDate">29 octobre 2026 </p><p>Le Conseil des gouverneurs a décidé ce jour de laisser inchangés les taux.</p><h2>Taux d’intérêt directeurs de la BCE</h2><p>Les taux resteront inchangés, à 2,50&nbsp;%.</p><p>***</p><p><em>Veuillez consulter la version anglaise.</em></p></div>
    <div class="related-topics"><p>Hors du texte</p></div>
  </main>`;

describe('communiqués : listes', () => {
  it('Fed : seuls les liens « Statement », du plus récent au plus ancien', () => {
    expect(lireListeFed(LISTE_FED)).toEqual([
      { id: '20261028', date: '2026-10-28' },
      { id: '20260916', date: '2026-09-16' },
    ]);
  });

  it('BCE : les décisions de politique monétaire, sans doublon de langue ni compte rendu', () => {
    expect(lireListeBce(LISTE_BCE)).toEqual([
      { id: '261029~9a493adf17', date: '2026-10-29' },
      { id: '260910~314e508016', date: '2026-09-10' },
    ]);
  });

  it('construit les adresses et refuse les identifiants douteux', () => {
    expect(urlCommunique('fed', '20261028')).toBe('https://www.federalreserve.gov/newsevents/pressreleases/monetary20261028a.htm');
    expect(urlCommunique('bce', '261029~9a493adf17', 'fr')).toBe('https://www.ecb.europa.eu/press/pr/date/2026/html/ecb.mp261029~9a493adf17.fr.html');
    expect(idCommuniqueValide('fed', '2026102')).toBe(false);
    expect(idCommuniqueValide('bce', '261029~../../x')).toBe(false);
    expect(() => urlCommunique('bce', 'https://ailleurs.example')).toThrow();
  });
});

describe('communiqués : extraction', () => {
  it('décode les entités et resserre les espaces', () => {
    expect(texteHtml('a&nbsp;b &amp; <b>c</b>&#39;d&#x2019;e\n\n f')).toBe('a b & c\'d’e f');
  });

  it('Fed : le texte, du vote jusqu’au contact presse exclu', () => {
    expect(extraireFed(PAGE_FED)).toEqual([
      { texte: 'The Federal Open Market Committee approved the following statement for release by a 10 – 2 vote:' },
      { texte: 'The Committee decided to maintain the target range at 3-3/4 to 4 percent.' },
      { texte: "Inflation remains elevated. The Committee's goal is 2 percent." },
    ]);
  });

  it('BCE : la section du communiqué, date et séparateur exclus, intertitres marqués', () => {
    expect(extraireBce(PAGE_BCE)).toEqual([
      { texte: 'Le Conseil des gouverneurs a décidé ce jour de laisser inchangés les taux.' },
      { titre: true, texte: 'Taux d’intérêt directeurs de la BCE' },
      { texte: 'Les taux resteront inchangés, à 2,50 %.' },
      { texte: 'Veuillez consulter la version anglaise.' },
    ]);
  });

  it('page inattendue : rien plutôt que du bruit', () => {
    expect(extraireFed('<html><p>Page not found</p></html>')).toEqual([]);
    expect(extraireBce('<html><p>Page not found</p></html>')).toEqual([]);
  });
});

describe('communiqués : comparaison', () => {
  it('mot à mot : le retrait avant l’ajout, morceaux fusionnés', () => {
    expect(comparerTextes('The Committee decided to raise the target range by 1/4 point', 'The Committee decided to maintain the target range')).toEqual([
      { sorte: 'egal', texte: 'The Committee decided to' },
      { sorte: 'retrait', texte: 'raise' },
      { sorte: 'ajout', texte: 'maintain' },
      { sorte: 'egal', texte: 'the target range' },
      { sorte: 'retrait', texte: 'by 1/4 point' },
    ]);
  });

  it('deux changements séparés par un ou deux mots communs forment un seul bloc', () => {
    expect(comparerTextes('Prices generate pressures to the outlook today', 'Prices rise, posing risks to the growth outlook today')).toEqual([
      { sorte: 'egal', texte: 'Prices' },
      { sorte: 'retrait', texte: 'generate pressures to the' },
      { sorte: 'ajout', texte: 'rise, posing risks to the growth' },
      { sorte: 'egal', texte: 'outlook today' },
    ]);
  });

  it('apparie les paragraphes qui se ressemblent, le reste est ajouté ou retiré', () => {
    const ancien = [
      { texte: 'Approved by a 12 – 0 vote:' },
      { texte: 'Economic activity is expanding at a solid pace.' },
      { texte: 'Today the Committee raised rates in a long paragraph about energy.' },
      { titre: true, texte: 'Key rates' },
    ];
    const nouveau = [
      { texte: 'Approved by a 10 – 2 vote:' },
      { texte: 'Economic activity is expanding at a strong pace.' },
      { titre: true, texte: 'Key rates' },
      { texte: 'Voting against were Cook and Hammack.' },
    ];
    const { paragraphes, bilan } = comparerCommuniques(ancien, nouveau);
    expect(paragraphes.map((p) => p.sorte)).toEqual(['modifie', 'modifie', 'retrait', 'egal', 'ajout']);
    expect(paragraphes[3]!.titre).toBe(true);
    expect(paragraphes[1]!.morceaux).toEqual([
      { sorte: 'egal', texte: 'Economic activity is expanding at a' },
      { sorte: 'retrait', texte: 'solid' },
      { sorte: 'ajout', texte: 'strong' },
      { sorte: 'egal', texte: 'pace.' },
    ]);
    expect(bilan).toMatchObject({ modifies: 2, ajoutes: 1, retires: 1 });
    // « 10 – 2 » (un seul bloc : le tiret commun est fondu), « strong », puis les six mots du vote.
    expect(paragraphes[0]!.morceaux).toEqual([
      { sorte: 'egal', texte: 'Approved by a' },
      { sorte: 'retrait', texte: '12 – 0' },
      { sorte: 'ajout', texte: '10 – 2' },
      { sorte: 'egal', texte: 'vote:' },
    ]);
    expect(bilan.motsAjoutes).toBe(3 + 1 + 6);
  });

  it('deux textes identiques : rien de changé', () => {
    const p = [{ texte: 'Inflation remains elevated.' }];
    expect(comparerCommuniques(p, p).bilan).toEqual({ modifies: 0, ajoutes: 0, retires: 0, motsAjoutes: 0, motsRetires: 0 });
  });
});
