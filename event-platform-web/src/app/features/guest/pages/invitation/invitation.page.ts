import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { exampleGuestPageUrl } from '../../../../core/config/prototype-links';

// Personal invitation link (/i/:invitationToken) for one household: invitation and RSVP in
// phase 2 (plan 10). Prototype placeholder.
@Component({
  selector: 'app-invitation-page',
  imports: [RouterLink, TranslocoDirective],
  templateUrl: './invitation.page.html',
  styleUrl: './invitation.page.scss',
})
export class InvitationPage {
  // Bound from the route; identifies the household, separate from the shared guest page token.
  readonly invitationToken = input.required<string>();

  protected readonly exampleGuestPageUrl = exampleGuestPageUrl;
}
