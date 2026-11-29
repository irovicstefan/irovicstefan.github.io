import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { exampleGuestPageUrl } from '../../../../core/config/prototype-links';

// Short product page: what the platform does and the entry points of the main flows.
@Component({
  selector: 'app-landing-page',
  imports: [MatButtonModule, MatIconModule, RouterLink, TranslocoDirective],
  templateUrl: './landing.page.html',
  styleUrl: './landing.page.scss',
})
export class LandingPage {
  protected readonly exampleGuestPageUrl = exampleGuestPageUrl;
  protected readonly features = [
    { icon: 'group', titleKey: 'public.guestsTitle', textKey: 'public.guestsText' },
    { icon: 'storefront', titleKey: 'public.venueTitle', textKey: 'public.venueText' },
    { icon: 'qr_code_2', titleKey: 'public.guestPageTitle', textKey: 'public.guestPageText' },
  ] as const;
}
