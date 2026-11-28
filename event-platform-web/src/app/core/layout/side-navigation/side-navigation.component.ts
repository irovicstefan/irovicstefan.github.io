import { NgTemplateOutlet } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { PortalNavigation } from '../navigation.types';

// Renders a portal's navigation: links, section headings, active state and the collapsed icon rail.
// Does not own the sidenav container or the responsive state (see AppShellComponent).
@Component({
  selector: 'app-side-navigation',
  imports: [MatIconModule, MatListModule, MatTooltipModule, NgTemplateOutlet, RouterLink, RouterLinkActive, TranslocoDirective],
  templateUrl: './side-navigation.component.html',
  styleUrl: './side-navigation.component.scss',
})
export class SideNavigationComponent {
  readonly navigation = input.required<PortalNavigation>();
  // Icon-only mode. Labels stay in the DOM (visually hidden) so links keep their accessible names.
  readonly rail = input.required<boolean>();
  readonly navigationSelected = output<void>();
}
