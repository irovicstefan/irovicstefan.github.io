import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TranslocoDirective } from '@jsverse/transloco';
import { timer } from 'rxjs';
import { supportedLanguages } from '../../../../core/i18n/i18n.config';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';

@Component({
  selector: 'app-surfaces-section',
  imports: [
    DsSectionComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    ReactiveFormsModule,
    SettingActionComponent,
    TranslocoDirective,
  ],
  templateUrl: './surfaces-section.component.html',
})
export class SurfacesSectionComponent {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly languages = supportedLanguages;

  // Sample user data: the event name is entered by the organizer and is not translated.
  protected readonly form = new FormGroup({
    eventName: new FormControl('Proslava 40. rođendana', { nonNullable: true }),
    defaultLanguage: new FormControl('sr-Latn', { nonNullable: true }),
    guestPageEnabled: new FormControl(true, { nonNullable: true }),
  });

  // Sample venue profile: several rows saved together with the button in the footer.
  protected readonly profileForm = new FormGroup({
    phone: new FormControl('+381 21 555 0100', { nonNullable: true }),
    arrival: new FormControl('', { nonNullable: true }),
  });

  // Sample user data, shown only.
  protected readonly venueName = 'Restoran Lipa';

  // The sample actions only show the progress state; a real page asks for confirmation first.
  protected readonly running = signal<'signOut' | 'delete' | null>(null);

  protected run(action: 'signOut' | 'delete'): void {
    this.running.set(action);
    timer(1500)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.running.set(null));
  }
}
