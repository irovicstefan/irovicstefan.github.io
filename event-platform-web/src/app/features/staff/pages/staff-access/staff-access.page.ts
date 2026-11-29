import { Component, ElementRef, Injector, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../../core/i18n/language.service';
import { AppHeaderComponent } from '../../../../core/layout/app-header/app-header.component';
import { prototypeEvent, prototypeStaffLinks, prototypeStaffPin } from '../../../../core/prototype/prototype-data';
import { PrototypeEventService } from '../../../../core/prototype/prototype-event.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { KitchenViewComponent } from '../../components/kitchen-view/kitchen-view.component';
import { ReceptionViewComponent } from '../../components/reception-view/reception-view.component';

// Entry point of a staff link: token → PIN → the reception or kitchen view of one event.
// Guests and seating show only while the event is activated (paid by the organizer, plan 15.1).
// Prototype: token and PIN are checked against demo data. The API will exchange them for a
// short-lived staff session scoped to one event and role, and rate-limit PIN attempts (plan 18.2).
@Component({
  selector: 'app-staff-access-page',
  imports: [
    AppHeaderComponent,
    EmptyStateComponent,
    KitchenViewComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
    ReceptionViewComponent,
    TranslocoDirective,
  ],
  templateUrl: './staff-access.page.html',
  styleUrl: './staff-access.page.scss',
})
export class StaffAccessPage {
  private readonly injector = inject(Injector);
  private readonly language = inject(LanguageService);
  private readonly prototype = inject(PrototypeEventService);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  // Bound from the route.
  readonly staffToken = input.required<string>();

  protected readonly link = computed(() => prototypeStaffLinks[this.staffToken()]);
  protected readonly event = computed(() => {
    const link = this.link();
    return link ? prototypeEvent(link.eventId) : undefined;
  });
  protected readonly roleKey = computed(() => {
    const link = this.link();
    return link ? `staff.${link.role}` : undefined;
  });
  protected readonly paid = computed(() => {
    const link = this.link();
    return link ? this.prototype.isPaid(link.eventId) : false;
  });
  protected readonly dateLabel = computed(() => {
    const event = this.event();
    return event ? new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'long' }).format(new Date(event.date)) : '';
  });

  protected readonly prototypePin = prototypeStaffPin;
  protected readonly form = new FormGroup({
    pin: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  protected readonly unlocked = signal(false);

  protected submit(): void {
    const { pin } = this.form.controls;
    if (pin.value.trim() !== prototypeStaffPin) {
      pin.setErrors({ wrongPin: true });
      return;
    }
    this.unlocked.set(true);
    // The form disappears with the focused field; continue from the top of the new content.
    afterNextRender(() => this.main().nativeElement.focus(), { injector: this.injector });
  }

  // A plain href="#main-content" would resolve against <base href> and reload the start page.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
