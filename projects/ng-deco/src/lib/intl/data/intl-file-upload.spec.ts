import { DC_INTL_CONFIG_EN } from './intl-en';
import { DC_INTL_CONFIG_FR } from './intl-fr';

describe('fileUpload.uploadSummary', () => {
  it.each([
    [2, 0, '2 files uploaded'],
    [1, 0, '1 file uploaded'],
    [2, 1, '2 files uploaded, 1 failed'],
    [0, 1, '1 upload failed'],
    [0, 3, '3 uploads failed'],
  ])('formats %s uploaded and %s failed in English', (uploaded, failed, text) => {
    expect(DC_INTL_CONFIG_EN.fileUpload.uploadSummary(uploaded, failed)).toBe(text);
  });

  it.each([
    [2, 0, '2 fichiers envoyés'],
    [1, 0, '1 fichier envoyé'],
    [2, 1, '2 fichiers envoyés, 1 en échec'],
    [0, 1, '1 envoi en échec'],
    [0, 3, '3 envois en échec'],
  ])('formats %s uploaded and %s failed in French', (uploaded, failed, text) => {
    expect(DC_INTL_CONFIG_FR.fileUpload.uploadSummary(uploaded, failed)).toBe(text);
  });
});

describe('fileUpload selection hints', () => {
  it('words the hints for one or several files in French', () => {
    const { dropHint, dropActiveHint, filesSelectionHint } = DC_INTL_CONFIG_FR.fileUpload;
    expect([dropHint(true), dropActiveHint(true), filesSelectionHint(true)]).toEqual([
      'Glissez-déposez les fichiers ici',
      'Déposez les fichiers pour les ajouter',
      'Importer des fichiers',
    ]);
    expect([dropHint(false), dropActiveHint(false), filesSelectionHint(false)]).toEqual([
      'Glissez-déposez un fichier ici',
      "Déposez le fichier pour l'ajouter",
      'Importer un fichier',
    ]);
  });
});
