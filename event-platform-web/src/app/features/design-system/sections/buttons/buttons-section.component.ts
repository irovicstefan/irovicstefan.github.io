import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoDirective } from '@jsverse/transloco';
import { timer } from 'rxjs';
import { DsExampleComponent } from '../../components/ds-example/ds-example.component';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';

@Component({
  selector: 'app-buttons-section',
  imports: [
    DsExampleComponent,
    DsSectionComponent,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    TranslocoDirective,
  ],
  templateUrl: './buttons-section.component.html',
})
export class ButtonsSectionComponent {
  private readonly destroyRef = inject(DestroyRef);

  protected readonly publishing = signal(false);

  protected simulatePublish(): void {
    if (this.publishing()) {
      return;
    }
    this.publishing.set(true);
    timer(1500)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.publishing.set(false));
  }
}
