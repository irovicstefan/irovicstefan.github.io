import { Routes } from '@angular/router';
import { redirectSignedInFromLogin, requireSignedIn } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';

// Account access (plan 16.7.1, 16.8): /login (email and code), /login/verify (the link from the email),
// /login/name (the name after the first sign-in) and /invite/:token; matched in app.routes.ts. The
// first sign-in creates the account, so /register and /forgot-password only lead to /login.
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
        pathMatch: 'full',
        title: 'pageTitle.login',
        canActivate: [redirectSignedInFromLogin],
        loadComponent: () => import('./pages/sign-in/sign-in.page').then(({ SignInPage }) => SignInPage),
      },
      {
        path: 'login/verify',
        title: 'pageTitle.signInLink',
        loadComponent: () => import('./pages/sign-in-link/sign-in-link.page').then(({ SignInLinkPage }) => SignInLinkPage),
      },
      {
        path: 'login/name',
        title: 'pageTitle.signInName',
        canActivate: [requireSignedIn],
        loadComponent: () => import('./pages/sign-in-name/sign-in-name.page').then(({ SignInNamePage }) => SignInNamePage),
      },
      { path: 'register', redirectTo: '/login' },
      { path: 'forgot-password', redirectTo: '/login' },
      {
        path: 'invite/:token',
        title: 'pageTitle.invite',
        loadComponent: () => import('./pages/invite/invite.page').then(({ InvitePage }) => InvitePage),
      },
    ],
  },
];
