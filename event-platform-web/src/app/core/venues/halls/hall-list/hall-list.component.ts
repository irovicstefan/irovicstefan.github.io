import { Component, DestroyRef, computed, inject, input } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { getApiProblemDetails } from '../../../http/api-problem-details';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { HallCreateDialogComponent, HallCreateDialogData } from '../hall-create-dialog/hall-create-dialog.component';
import { HallDetail, HallsClient } from '../hall.types';

// The halls of a venue as a table section (plan 16.7.2 list pattern): name and level, tables,
// capacity and grid; a row opens the hall. Owners and the admin create halls here.
@Component({
  selector: 'app-hall-list',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    RouterLink,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './hall-list.component.html',
})
export class HallListComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly client = input.required<HallsClient>();
  readonly canManage = input(false);
  // Router commands of a hall's page.
  readonly hallLink = input.required<(hallId: string) => readonly unknown[]>();
  readonly description = input<string>();

  protected readonly halls = rxResource({ params: () => this.client(), stream: ({ params }) => params.list() });
  protected readonly problem = computed(() => getApiProblemDetails(this.halls.error()));
  protected readonly columns = ['name', 'tables', 'seats', 'grid'];

  protected create(): void {
    this.dialog
      .open<HallCreateDialogComponent, HallCreateDialogData, HallDetail>(HallCreateDialogComponent, {
        data: { create: (request) => this.client().create(request) },
        width: '36rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      // The scheme of a new hall is drawn next.
      .subscribe((hall) => void this.router.navigate([...this.hallLink()(hall.id)]));
  }
}
