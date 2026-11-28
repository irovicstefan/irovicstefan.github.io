import { Component } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TranslocoDirective } from '@jsverse/transloco';
import { DsExampleComponent } from '../../components/ds-example/ds-example.component';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';

@Component({
  selector: 'app-selection-section',
  imports: [
    DsExampleComponent,
    DsSectionComponent,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatRadioModule,
    MatSlideToggleModule,
    TranslocoDirective,
  ],
  templateUrl: './selection-section.component.html',
})
export class SelectionSectionComponent {}
