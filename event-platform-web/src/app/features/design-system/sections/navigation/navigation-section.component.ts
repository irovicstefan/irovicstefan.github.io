import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { ContextSwitcherComponent } from '../../../../core/layout/context-switcher/context-switcher.component';
import { ContextSwitcher, NavigationSection } from '../../../../core/layout/navigation.types';
import { SideNavigationComponent } from '../../../../core/layout/side-navigation/side-navigation.component';
import { AvatarComponent, AvatarSize } from '../../../../shared/ui/avatar/avatar.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { DsExampleComponent } from '../../components/ds-example/ds-example.component';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';

@Component({
  selector: 'app-navigation-section',
  imports: [
    AvatarComponent,
    ContextSwitcherComponent,
    DsExampleComponent,
    DsSectionComponent,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    MatTabsModule,
    MatTooltipModule,
    RouterLink,
    SideNavigationComponent,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './navigation-section.component.html',
})
export class NavigationSectionComponent {
  // Event names are user data, not UI text, so the sample keeps them out of the catalogs.
  protected readonly sampleEvents = [
    { name: 'Proslava 40. rođendana', guests: 86, tables: 11, active: true },
    { name: 'Krštenje', guests: 42, tables: 6, active: false },
  ] as const;
  protected readonly sampleVenue = { name: 'Restoran Lipa', phone: '+381 21 555 0100' } as const;
  protected readonly sampleVenues = [
    { name: 'Restoran Lipa', city: 'Beograd', roleKey: 'workspace.roles.owner' },
    { name: 'Sala Dunav', city: 'Novi Sad', roleKey: 'workspace.roles.coordinator' },
  ] as const;
  // A person's name is user data too.
  protected readonly sampleName = 'Ana Marić';
  protected readonly avatarSizes: readonly AvatarSize[] = ['sm', 'md', 'lg'];
  // Venue and event names are user data as well. The links lead to the prototype portals.
  protected readonly sampleSections: readonly NavigationSection[] = [
    {
      kind: 'venue',
      labelKey: 'portal.venue',
      name: 'Restoran Lipa',
      links: [
        { labelKey: 'navigation.dashboard', icon: 'space_dashboard', url: '/venues/demo', exact: true },
        { labelKey: 'navigation.events', icon: 'event', url: '/venues/demo/events', exact: false },
      ],
    },
    {
      kind: 'event',
      labelKey: 'portal.event',
      name: 'Proslava 40. rođendana',
      links: [
        { labelKey: 'navigation.overview', icon: 'space_dashboard', url: '/events/demo', exact: true },
        { labelKey: 'navigation.guests', icon: 'group', url: '/events/demo/guests', exact: false },
        { labelKey: 'navigation.eventSettings', icon: 'settings', url: '/events/demo/settings', exact: false },
      ],
    },
    {
      kind: 'admin',
      labelKey: 'portal.admin',
      links: [{ labelKey: 'navigation.designSystem', icon: 'palette', url: '/design-system', exact: false }],
    },
  ];
  // The selected item points back to this page.
  protected readonly sampleSwitcher: ContextSwitcher = {
    groups: [
      {
        labelKey: 'header.venues',
        items: [
          { label: 'Restoran Lipa', detail: 'Beograd', url: '/design-system', selected: true },
          { label: 'Sala Dunav', detail: 'Novi Sad', url: '/venues/demo', selected: false },
        ],
      },
      {
        labelKey: 'header.events',
        items: [
          { label: 'Proslava 40. rođendana', detail: '12. 6. 2027.', url: '/events/demo', selected: false },
          { label: 'Krštenje', detail: '5. 9. 2027.', url: '/events/demo-krstenje', selected: false },
        ],
      },
      { items: [{ labelKey: 'portal.admin', url: '/admin', selected: false }] },
    ],
  };
}
