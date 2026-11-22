import { describe, expect, it } from 'vitest';
import { BROUILLON_VIDE, brouillonEntame, composerEtat, dimensionsRemplies } from '../src/lib/nouveauDossier';

describe('création pas à pas d’un dossier', () => {
  it('assemble les réponses dans l’ordre de la grille, sans les dimensions vides', () => {
    const etat = composerEtat({ temps: 'Réunion de mars.', acteurs: 'La BCE veut finir le cycle.\nLe Trésor : soutenir la croissance.', institutions: '   ' });
    expect(etat).toBe('## Acteurs\nLa BCE veut finir le cycle.\nLe Trésor : soutenir la croissance.\n\n## Calendrier et temporalités\nRéunion de mars.');
    expect(composerEtat({})).toBe('');
  });
  it('compte les dimensions remplies et repère un brouillon entamé', () => {
    expect(dimensionsRemplies({ acteurs: 'x', marches: ' ' })).toBe(1);
    expect(brouillonEntame(BROUILLON_VIDE)).toBe(false);
    expect(brouillonEntame({ ...BROUILLON_VIDE, frontId: 'f-energie' })).toBe(false);
    expect(brouillonEntame({ ...BROUILLON_VIDE, reponses: { acteurs: 'x' } })).toBe(true);
  });
});
