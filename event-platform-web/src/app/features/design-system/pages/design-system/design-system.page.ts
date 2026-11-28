import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { AppLanguage, supportedLanguages } from '../../../../core/i18n/i18n.config';
import { ThemePreference, ThemeService } from '../../../../core/theme/theme.service';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';
import { ButtonsSectionComponent } from '../../sections/buttons/buttons-section.component';
import { DataSectionComponent } from '../../sections/data/data-section.component';
import { FeedbackSectionComponent } from '../../sections/feedback/feedback-section.component';
import { FormFieldsSectionComponent } from '../../sections/form-fields/form-fields-section.component';
import { NavigationSectionComponent } from '../../sections/navigation/navigation-section.component';
import { SelectionSectionComponent } from '../../sections/selection/selection-section.component';
import { SurfacesSectionComponent } from '../../sections/surfaces/surfaces-section.component';

// Living reference of the shared UI. Every shared component and every global pattern in use
// is shown in one of the sections, in both languages and both themes.
@Component({
  selector: 'app-design-system-page',
  imports: [
    ButtonsSectionComponent,
    DataSectionComponent,
    DsSectionComponent,
    FeedbackSectionComponent,
    FormFieldsSectionComponent,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    NavigationSectionComponent,
    RouterLink,
    SelectionSectionComponent,
    SurfacesSectionComponent,
    TranslocoDirective,
  ],
  templateUrl: './design-system.page.html',
})
export class DesignSystemPage {
  private readonly theme = inject(ThemeService);
  private readonly transloco = inject(TranslocoService);

  protected readonly languages = supportedLanguages;
  protected readonly themePreference = this.theme.preference;
  protected readonly activeLanguage = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  protected setLanguage(language: AppLanguage): void {
    this.transloco.setActiveLang(language);
  }

  protected setTheme(preference: ThemePreference): void {
    this.theme.setPreference(preference);
  }
}
