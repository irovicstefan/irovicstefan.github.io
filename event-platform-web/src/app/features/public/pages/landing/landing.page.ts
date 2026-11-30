import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthService } from '../../../../core/auth/auth.service';
import { exampleGuestPageUrl } from '../../../../core/config/prototype-links';

// Short product page for the partner flow (plan 7.1): the venue creates the event and invites the
// organizer, so organizers arrive through an invitation link and venues are asked to become partners.
@Component({
  selector: 'app-landing-page',
  imports: [MatButtonModule, MatIconModule, RouterLink, TranslocoDirective],
  templateUrl: './landing.page.html',
  styleUrl: './landing.page.scss',
})
export class LandingPage {
  private readonly auth = inject(AuthService);
  protected readonly exampleGuestPageUrl = exampleGuestPageUrl;
  protected readonly registerUrl = computed(() => this.auth.loginUrl(undefined, true));
  protected readonly steps = [
    { icon: 'mail', titleKey: 'public.steps.inviteTitle', textKey: 'public.steps.inviteText' },
    { icon: 'edit_note', titleKey: 'public.steps.prepareTitle', textKey: 'public.steps.prepareText' },
    { icon: 'how_to_reg', titleKey: 'public.steps.activateTitle', textKey: 'public.steps.activateText' },
  ] as const;
  protected readonly features = [
    { icon: 'group', titleKey: 'public.guestsTitle', textKey: 'public.guestsText' },
    { icon: 'storefront', titleKey: 'public.venueTitle', textKey: 'public.venueText' },
    { icon: 'qr_code_2', titleKey: 'public.guestPageTitle', textKey: 'public.guestPageText' },
  ] as const;
}
