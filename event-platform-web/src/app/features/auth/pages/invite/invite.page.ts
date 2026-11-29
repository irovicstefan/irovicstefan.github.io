import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

// Invitation link (/invite/:token): a venue invites an organizer, an organizer invites a
// collaborator, or a venue invites staff. Prototype: a venue invites an organizer.
@Component({
  selector: 'app-invite-page',
  imports: [MatButtonModule, RouterLink, TranslocoDirective],
  templateUrl: './invite.page.html',
  styleUrl: './invite.page.scss',
})
export class InvitePage {
  // Bound from the route; the API will resolve it to the invitation.
  readonly token = input.required<string>();

  // Sample user data until the invitation comes from the API.
  protected readonly invitation = { venue: 'Restoran Lipa', event: 'Proslava 40. rođendana' };
}
