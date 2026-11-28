import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { DC_INTL_CONFIG_EN, provideDcIntl } from 'ng-deco';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideDcIntl({
      en: DC_INTL_CONFIG_EN,
    }),
  ],
};
