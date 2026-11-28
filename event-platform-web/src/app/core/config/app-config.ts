import { InjectionToken } from '@angular/core';

export interface AppConfig {
  readonly apiUrl: string;
}

// The API is always same-origin: in development `ng serve` proxies /api (proxy.conf.json),
// in production ASP.NET Core serves both the Angular build and the API.
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  factory: () => ({ apiUrl: '/api' }),
});
