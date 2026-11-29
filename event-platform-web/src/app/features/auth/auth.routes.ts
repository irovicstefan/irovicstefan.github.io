import { Routes } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';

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
        loadComponent: () => import('./pages/login/login.page').then(({ LoginPage }) => LoginPage),
      },
      {
        path: 'register',
        title: 'pageTitle.register',
        loadComponent: () => import('./pages/register/register.page').then(({ RegisterPage }) => RegisterPage),
      },
      {
        path: 'forgot-password',
        title: 'pageTitle.forgotPassword',
        loadComponent: () => import('./pages/forgot-password/forgot-password.page').then(({ ForgotPasswordPage }) => ForgotPasswordPage),
      },
      {
        path: 'invite/:token',
        title: 'pageTitle.invite',
        loadComponent: () => import('./pages/invite/invite.page').then(({ InvitePage }) => InvitePage),
      },
    ],
  },
];
