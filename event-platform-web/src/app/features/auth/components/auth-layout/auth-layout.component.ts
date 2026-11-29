import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

// Centered card layout of the account pages (sign in, register, forgot password, invitation).
@Component({
  selector: 'app-auth-layout',
  imports: [MatIconModule, RouterLink, RouterOutlet, TranslocoDirective],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
})
export class AuthLayoutComponent {}
