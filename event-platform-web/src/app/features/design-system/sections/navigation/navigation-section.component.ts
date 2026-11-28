import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoDirective } from '@jsverse/transloco';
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
    TranslocoDirective,
  ],
  templateUrl: './navigation-section.component.html',
})
export class NavigationSectionComponent {}
