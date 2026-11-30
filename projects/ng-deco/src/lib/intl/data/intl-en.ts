import { _lowerFirst } from '../_intl.utils';
import type { DcIntlConfig } from '../intl-config';
import type { provideDcIntl } from '../intl-provider'; // eslint-disable-line @typescript-eslint/no-unused-vars -- Used only by JSDoc links.

/**
 * Supplies a complete English configuration of interface labels and message formatters.
 *
 * Register this configuration under the exact application locale key, such as `en` or `en-US`.
 * It does not register Angular locale data or configure a date adapter.
 * The week-label formatter interpolates the numeric week using Latin digits.
 * File-picker messages handle singular/plural counts and interpolate supplied size and accepted-type
 * strings unchanged.
 *
 * @example
 * Configure English labels for a fixed application locale.
 * ```ts
 * import { LOCALE_ID, type ApplicationConfig } from '@angular/core';
 * import { DC_INTL_CONFIG_EN, provideDcIntl } from '@jcdfr/ng-deco/intl';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     { provide: LOCALE_ID, useValue: 'en-US' },
 *     provideDcIntl({ 'en-US': DC_INTL_CONFIG_EN }),
 *   ],
 * };
 * ```
 *
 * @see {@link DcIntlConfig}
 * @see {@link provideDcIntl}
 */
export const DC_INTL_CONFIG_EN: DcIntlConfig = {
  alert: {
    close: 'Close alert',
  },

  carousel: {
    carousel: 'Carousel',
    slide: 'Slide',
    prev: 'Previous slide',
    next: 'Next slide',
    scrollSnap: 'Scroll snap',
  },

  dataFlowDiagram: {
    nodes: 'Nodes',
    flowType: 'Connection type',
    collapseLabels: 'Collapse labels',
    resetPositions: 'Reset positions',
    toggleSelection: 'Toggle selection',
    save: 'Save',
  },

  datePicker: {
    weekLabel: 'Week number',
    rangeLabel: 'Date range',
    startDate: 'Start date',
    endDate: 'End date',
  },

  dialog: {
    cancel: 'Cancel',
    confirm: 'Confirm',
  },

  fileUpload: {
    browse: 'Browse',
    dropHint: (multiple) => (multiple ? 'Drag and drop files here' : 'Drag and drop a file here'),
    dropActiveHint: (multiple) => (multiple ? 'Drop files to add them' : 'Drop the file to add it'),
    filesSelectionHint: (multiple) => (multiple ? 'Import files' : 'Import a file'),
    filesSelectedHint: (count) =>
      count === 0
        ? 'No files selected'
        : count === 1
          ? '1 file selected'
          : `${count} files selected`,
    required: 'Required',
    acceptedTypes: (types) => `Accepted formats: ${types}`,
    maxFileSize: (size) => `Max ${size} per file`,
    maxFiles: (max) => (max === 1 ? '1 file max' : `${max} files max`),
    maxFilesReached: 'File limit reached',
    remove: (fileName) => `Remove ${fileName}`,
    dismiss: (fileName) => `Dismiss ${fileName}`,
    uploaded: 'Uploaded',
    rejectedAccept: 'File format not accepted',
    rejectedMaxFileSize: (maxSize) => `File is too large (max ${maxSize})`,
    rejectedMaxFiles: (max) => `Limit of ${max} file${max === 1 ? '' : 's'} reached`,
    filesAdded: (count) => (count === 1 ? '1 file added' : `${count} files added`),
    fileRemoved: (fileName) => `${fileName} removed`,
    fileDismissed: (fileName) => `${fileName} dismissed`,
    fileRejected: (fileName, reason) => `${fileName} rejected: ${_lowerFirst(reason, 'en')}`,
    fileExcluded: (fileName, reason) => `${fileName} removed: ${_lowerFirst(reason, 'en')}`,
    uploadSummary: (uploaded, failed) => {
      const done = uploaded === 1 ? '1 file uploaded' : `${uploaded} files uploaded`;
      if (!failed) {
        return done;
      }
      if (uploaded) {
        return `${done}, ${failed} failed`;
      }
      return failed === 1 ? '1 upload failed' : `${failed} uploads failed`;
    },
  },

  focusContent: {
    skipLinks: 'Skip to main content',
  },

  fontFamily: {
    label: 'Font family',
  },

  fontSize: {
    label: 'Font size',
    small: 'Small',
    medium: 'Medium',
    large: 'Large',
  },

  iam: {
    noRole: 'None',
  },

  layout: {
    sidenav: 'Side navigation',
    sidebar: 'Sidebar',
    closeSidebar: 'Close sidebar',
    mobileMenu: 'Mobile menu',
    toggleMobileMenu: 'Toggle mobile menu',
    mobileViewSelector: 'View selector',
    mobileViewContentLabel: 'Main',
  },

  loading: {
    label: 'Loading...',
  },

  localeId: {
    label: 'Language',
  },

  motion: {
    label: 'Animation effects',
    enabled: 'Enabled',
    reduced: 'Reduced',
    system: 'System',
  },

  theme: {
    label: 'Theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
  },

  weekNumbers: {
    weekNumbers: 'Week numbers',
    week: 'Week',
    formatWeekLabel: (week, dayRange) => `Week ${week}, ${dayRange}`,
  },

  // ----- Material -----

  matDatepicker: {
    calendarLabel: 'Calendar',
    closeCalendarLabel: 'Close calendar',
    comparisonDateLabel: 'Comparison range',
    nextMonthLabel: 'Next month',
    nextMultiYearLabel: 'Next 24 years',
    nextYearLabel: 'Next year',
    openCalendarLabel: 'Open calendar',
    prevMonthLabel: 'Previous month',
    prevMultiYearLabel: 'Previous 24 years',
    prevYearLabel: 'Previous year',
    switchToMonthViewLabel: 'Choose date',
    switchToMultiYearViewLabel: 'Choose month and year',
  },

  matPaginator: {
    firstPageLabel: 'First page',
    lastPageLabel: 'Last page',
    previousPageLabel: 'Previous page',
    nextPageLabel: 'Next page',
    itemsPerPageLabel: 'Items per page:',
  },

  matStepper: {
    optionalLabel: 'Optional',
    completedLabel: 'Completed',
    editableLabel: 'Editable',
  },
};
