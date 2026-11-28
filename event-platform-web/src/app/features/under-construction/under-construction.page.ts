import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';

// Temporary placeholder for portal pages that are planned but not built yet.
// Shows the route title (a translation key) as the page heading.
@Component({
  selector: 'app-under-construction-page',
  imports: [EmptyStateComponent, TranslocoDirective],
  templateUrl: './under-construction.page.html',
})
export class UnderConstructionPage {
  protected readonly titleKey = toSignal(inject(ActivatedRoute).title);
}
