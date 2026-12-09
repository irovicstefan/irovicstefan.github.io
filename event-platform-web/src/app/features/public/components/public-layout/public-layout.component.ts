import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { LanguageMenuComponent } from '../../../../core/layout/language-menu/language-menu.component';

// Layout of the public product site (/, /privacy, /terms): product header, content, and a footer
// with the legal pages. Signed out: one sign-in link (/login; the first sign-in creates the account).
// Signed in: one link back into the app ("/" resolves the account's workspace). Actions appear once
// the session is known.
@Component({
  selector: 'app-public-layout',
  imports: [LanguageMenuComponent, MatButtonModule, MatIconModule, RouterLink, RouterOutlet, TranslocoDirective],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.scss',
})
export class PublicLayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly user = toSignal(this.auth.loadSession().pipe(catchError(() => of(null))));
}
