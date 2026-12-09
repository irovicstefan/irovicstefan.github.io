import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageMenuComponent } from '../../../../core/layout/language-menu/language-menu.component';

// Centered card layout of the account pages (sign-in, the link from the email, the name, invitation).
@Component({
  selector: 'app-auth-layout',
  imports: [LanguageMenuComponent, MatIconModule, RouterLink, RouterOutlet, TranslocoDirective],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
})
export class AuthLayoutComponent {}
