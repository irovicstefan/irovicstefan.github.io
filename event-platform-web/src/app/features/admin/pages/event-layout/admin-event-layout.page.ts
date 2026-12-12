import { Component, computed, inject, input, viewChild } from '@angular/core';
import { EventLayoutWorkspaceComponent } from '../../../../core/events/layout/event-layout-workspace/event-layout-workspace.component';
import { UnsavedChanges } from '../../../../core/routing/unsaved-changes.guard';
import { AdminApi } from '../../data-access/admin.api';

// One hall of any venue's event for the platform admin (onboarding with the partner, support), with the
// same screen as the venue portal.
@Component({
  selector: 'app-admin-event-layout-page',
  imports: [EventLayoutWorkspaceComponent],
  templateUrl: './admin-event-layout.page.html',
})
export class AdminEventLayoutPage implements UnsavedChanges {
  private readonly workspace = viewChild.required(EventLayoutWorkspaceComponent);
  private readonly api = inject(AdminApi);

  // Bound from the route.
  readonly eventId = input.required<string>();
  readonly layoutId = input.required<string>();

  protected readonly client = computed(() => this.api.eventLayout(this.eventId()));
  protected readonly eventLink = computed(() => ['/admin/events', this.eventId()]);

  hasUnsavedChanges(): boolean {
    return this.workspace().hasUnsavedChanges();
  }
}
