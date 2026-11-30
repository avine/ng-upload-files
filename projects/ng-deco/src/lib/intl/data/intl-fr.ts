import { _lowerFirst } from '../_intl.utils';
import type { DcIntlConfig } from '../intl-config';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Supplies a complete French configuration of interface labels and message formatters.
 *
 * Register this configuration under the exact application locale key, such as `fr` or `fr-FR`.
 * It does not register Angular locale data or configure a date adapter.
 * The week-label formatter interpolates the numeric week using Latin digits.
 * File-picker messages handle singular/plural counts and interpolate supplied size and accepted-type
 * strings unchanged.
 *
 * @example
 * Configure French labels for a fixed application locale.
 * ```ts
 * import { LOCALE_ID, type ApplicationConfig } from '@angular/core';
 * import { DC_INTL_CONFIG_FR, provideDcIntl } from '@jcdfr/ng-deco/intl';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     { provide: LOCALE_ID, useValue: 'fr-FR' },
 *     provideDcIntl({ 'fr-FR': DC_INTL_CONFIG_FR }),
 *   ],
 * };
 * ```
 *
 * @see {@link DcIntlConfig}
 * @see {@link provideDcIntl}
 */
export const DC_INTL_CONFIG_FR: DcIntlConfig = {
  alert: {
    close: "Fermer l'alerte",
  },

  carousel: {
    carousel: 'Carrousel',
    slide: 'Diapositive',
    prev: 'Diapositive précédente',
    next: 'Diapositive suivante',
    scrollSnap: "Point d'ancrage",
  },

  dataFlowDiagram: {
    nodes: 'Nœuds',
    flowType: 'Types de connexion',
    collapseLabels: 'Réduire les labels',
    resetPositions: 'Recalculer les positions',
    toggleSelection: 'Basculer la sélection',
    save: 'Sauvegarder',
  },

  datePicker: {
    weekLabel: 'Semaine',
    rangeLabel: 'Plage de dates',
    startDate: 'Date de début',
    endDate: 'Date de fin',
  },

  dialog: {
    cancel: 'Annuler',
    confirm: 'Confirmer',
  },

  fileUpload: {
    browse: 'Parcourir',
    dropHint: (multiple) =>
      multiple ? 'Glissez-déposez les fichiers ici' : 'Glissez-déposez un fichier ici',
    dropActiveHint: (multiple) =>
      multiple ? 'Déposez les fichiers pour les ajouter' : "Déposez le fichier pour l'ajouter",
    filesSelectionHint: (multiple) => (multiple ? 'Importer des fichiers' : 'Importer un fichier'),
    filesSelectedHint: (count) =>
      count === 0
        ? 'Aucun fichier sélectionné'
        : count === 1
          ? '1 fichier sélectionné'
          : `${count} fichiers sélectionnés`,
    required: 'Obligatoire',
    acceptedTypes: (types) => `Formats acceptés : ${types}`,
    maxFileSize: (size) => `Taille maximale de ${size} par fichier`,
    maxFiles: (max) => (max === 1 ? '1 fichier maximum' : `${max} fichiers maximum`),
    maxFilesReached: 'Limite de fichiers atteinte',
    remove: (fileName) => `Retirer ${fileName}`,
    dismiss: (fileName) => `Masquer ${fileName}`,
    uploaded: 'Envoyé',
    rejectedAccept: 'Format de fichier non accepté',
    rejectedMaxFileSize: (maxSize) => `Le fichier est trop volumineux (maximum ${maxSize})`,
    rejectedMaxFiles: (max) => `Limite de ${max} fichier${max === 1 ? '' : 's'} atteinte`,
    filesAdded: (count) => (count === 1 ? '1 fichier ajouté' : `${count} fichiers ajoutés`),
    fileRemoved: (fileName) => `${fileName} retiré`,
    fileDismissed: (fileName) => `${fileName} masqué`,
    fileRejected: (fileName, reason) => `${fileName} refusé : ${_lowerFirst(reason, 'fr')}`,
    fileExcluded: (fileName, reason) => `${fileName} retiré : ${_lowerFirst(reason, 'fr')}`,
    uploadSummary: (uploaded, failed) => {
      const done = uploaded === 1 ? '1 fichier envoyé' : `${uploaded} fichiers envoyés`;
      if (!failed) {
        return done;
      }
      if (uploaded) {
        return `${done}, ${failed} en échec`;
      }
      return failed === 1 ? '1 envoi en échec' : `${failed} envois en échec`;
    },
  },

  focusContent: {
    skipLinks: 'Aller au contenu principal',
  },

  fontFamily: {
    label: 'Police de caractères',
  },

  fontSize: {
    label: 'Taille de la police',
    small: 'Petite',
    medium: 'Moyenne',
    large: 'Grande',
  },

  iam: {
    noRole: 'Aucun',
  },

  layout: {
    sidenav: 'Navigation latérale',
    sidebar: 'Barre latérale',
    closeSidebar: 'Fermer la barre latérale',
    mobileMenu: 'Menu mobile',
    toggleMobileMenu: 'Ouvrir/fermer le menu mobile',
    mobileViewSelector: 'Sélecteur de vue',
    mobileViewContentLabel: 'Page',
  },

  loading: {
    label: 'Chargement...',
  },

  localeId: {
    label: 'Langue',
  },

  motion: {
    label: "Effets d'animation",
    enabled: 'Activé',
    reduced: 'Réduit',
    system: 'Système',
  },

  theme: {
    label: 'Thème',
    light: 'Clair',
    dark: 'Foncé',
    system: 'Système',
  },

  weekNumbers: {
    weekNumbers: 'Numéros de semaine',
    week: 'Sem.',
    formatWeekLabel: (week, dayRange) => `Semaine ${week}, ${dayRange}`,
  },

  // ----- Material -----

  matDatepicker: {
    calendarLabel: 'Calendrier',
    closeCalendarLabel: 'Fermer le calendrier',
    comparisonDateLabel: 'Plage de comparaison',
    nextMonthLabel: 'Mois suivant',
    nextMultiYearLabel: '24 prochaines années',
    nextYearLabel: "L'année suivante",
    openCalendarLabel: 'Ouvrir le calendrier',
    prevMonthLabel: 'Mois précédent',
    prevMultiYearLabel: '24 précédentes années',
    prevYearLabel: "L'année précédente",
    switchToMonthViewLabel: 'Sélectionner une date',
    switchToMultiYearViewLabel: 'Sélectionner un mois et une année',
  },

  matPaginator: {
    firstPageLabel: 'Première page',
    lastPageLabel: 'Dernière page',
    previousPageLabel: 'Page précédente',
    nextPageLabel: 'Page suivante',
    itemsPerPageLabel: "Nombre d'éléments par page :",
  },

  matStepper: {
    optionalLabel: 'Optionnelle',
    completedLabel: 'Complète',
    editableLabel: 'Modifiable',
  },
};
