import { Routes } from '@angular/router';
import { continueSignIn } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';

const loadAuthEntry = () => import('./pages/auth-entry/auth-entry.page').then(({ AuthEntryPage }) => AuthEntryPage);

// Account access: /login, /register, /forgot-password, /invite/:token (matched in app.routes.ts).
export const authRoutes: Routes = [
  {
    path: '',
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('auth', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () => import('./components/auth-layout/auth-layout.component').then(({ AuthLayoutComponent }) => AuthLayoutComponent),
    children: [
      {
        path: 'login',
        title: 'pageTitle.login',
        data: { mode: 'login' },
        canActivate: [continueSignIn],
        loadComponent: loadAuthEntry,
      },
      {
        path: 'register',
        title: 'pageTitle.register',
        data: { mode: 'register' },
        canActivate: [continueSignIn],
        loadComponent: loadAuthEntry,
      },
      {
        path: 'forgot-password',
        title: 'pageTitle.forgotPassword',
        data: { mode: 'forgot' },
        loadComponent: loadAuthEntry,
      },
      {
        path: 'invite/:token',
        title: 'pageTitle.invite',
        loadComponent: () => import('./pages/invite/invite.page').then(({ InvitePage }) => InvitePage),
      },
    ],
  },
];
