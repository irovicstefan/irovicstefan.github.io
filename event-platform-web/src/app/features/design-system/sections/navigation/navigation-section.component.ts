import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { DsExampleComponent } from '../../components/ds-example/ds-example.component';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';

@Component({
  selector: 'app-navigation-section',
  imports: [
    DsExampleComponent,
    DsSectionComponent,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    MatTabsModule,
    MatTooltipModule,
    RouterLink,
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
}
