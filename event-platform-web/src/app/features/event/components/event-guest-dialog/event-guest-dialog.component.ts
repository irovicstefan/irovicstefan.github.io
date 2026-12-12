import { TextFieldModule } from '@angular/cdk/text-field';
import { Component, DestroyRef, ElementRef, Signal, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { problemMessage } from '../../../../core/http/problem-message';
import { requiredText } from '../../../../shared/forms/required-text';
import { normalizeSearchText } from '../../../../shared/text/search-text';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import {
  Guest,
  GuestCategory,
  GuestDetails,
  GuestList,
  GuestMeal,
  GuestStatus,
  guestCategories,
  guestLimits,
  guestMeals,
  guestNeedsFor,
  guestStatuses,
} from '../../data-access/guest.types';

export interface EventGuestDialogData {
  // Shows or edits this guest; without it the dialog adds a new one, filled from `copyOf` when given.
  readonly guest?: Guest;
  readonly copyOf?: Guest;
  // Viewers read the guest without changing it.
  readonly readonly?: boolean;
  // The current list, to point out a guest with the same name.
  readonly guests: Signal<readonly Guest[]>;
  readonly save: (details: GuestDetails) => Observable<GuestList>;
  // Every saved change, also the ones made with "save and add another" before the dialog closes.
  readonly saved: (list: GuestList) => void;
}

// The name of the guest saved by the closing button.
export type EventGuestDialogResult = string;

type Mode = 'view' | 'edit' | 'create';

// Adds, copies, edits or shows one guest of the event (plan 8.4). The category suggests whether the
// guest needs a seat and a meal (a baby neither), and the organizer changes that. A name already on the
// list is pointed out, not refused: two guests may have the same name. "Save and add another" keeps
// the category and status for the next guest, so a family or a whole table is entered quickly.
@Component({
  selector: 'app-event-guest-dialog',
  imports: [
    ErrorStateComponent,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    ReactiveFormsModule,
    TextFieldModule,
    TranslocoDirective,
  ],
  templateUrl: './event-guest-dialog.component.html',
})
export class EventGuestDialogComponent {
  private readonly data = inject<EventGuestDialogData>(MAT_DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<EventGuestDialogComponent, EventGuestDialogResult>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  protected readonly mode: Mode = this.data.readonly ? 'view' : this.data.guest ? 'edit' : 'create';
  protected readonly categories = guestCategories;
  protected readonly statuses = guestStatuses;
  protected readonly meals = guestMeals;
  protected readonly limits = guestLimits;

  protected readonly copyOf = this.data.guest ? null : (this.data.copyOf?.name ?? null);
  private readonly initial = this.data.guest ?? this.data.copyOf;
  protected readonly form = new FormGroup({
    name: new FormControl(this.initial?.name ?? '', {
      nonNullable: true,
      validators: [requiredText, Validators.maxLength(guestLimits.name)],
    }),
    category: new FormControl<GuestCategory>(this.initial?.category ?? 'adult', { nonNullable: true }),
    status: new FormControl<GuestStatus>(this.initial?.status ?? 'expected', { nonNullable: true }),
    needsSeat: new FormControl(this.initial?.needsSeat ?? true, { nonNullable: true }),
    needsMeal: new FormControl(this.initial?.needsMeal ?? true, { nonNullable: true }),
    meal: new FormControl<GuestMeal>(this.initial?.meal ?? 'notChosen', { nonNullable: true }),
    mealNote: new FormControl(this.initial?.mealNote ?? '', { nonNullable: true, validators: Validators.maxLength(guestLimits.mealNote) }),
    venueNote: new FormControl(this.initial?.venueNote ?? '', { nonNullable: true, validators: Validators.maxLength(guestLimits.note) }),
    privateNote: new FormControl(this.initial?.privateNote ?? '', {
      nonNullable: true,
      validators: Validators.maxLength(guestLimits.note),
    }),
  });
  private readonly controls = this.form.controls;

  protected readonly needsMeal = toSignal(this.controls.needsMeal.valueChanges, { initialValue: this.controls.needsMeal.value });
  protected readonly meal = toSignal(this.controls.meal.valueChanges, { initialValue: this.controls.meal.value });
  private readonly name = toSignal(this.controls.name.valueChanges, { initialValue: this.controls.name.value });
  // Another guest with the same name (case and diacritics aside): maybe the same person entered twice.
  protected readonly sameName = computed(() => {
    const name = normalizeSearchText(this.name());
    if (!name) return null;
    const editedId = this.data.guest?.id;
    return this.data.guests().find((guest) => guest.id !== editedId && normalizeSearchText(guest.name) === name)?.name ?? null;
  });

  // Which button runs, for its progress indicator.
  protected readonly saving = signal<'save' | 'next' | null>(null);
  private readonly submitError = signal<unknown>(null);
  protected readonly errorMessage = computed(() => {
    const error = this.submitError();
    return error ? problemMessage(error, this.transloco) : null;
  });
  // The guests added with "save and add another", announced in the dialog.
  protected readonly added = signal<string | null>(null);

  constructor() {
    if (this.mode === 'view') this.form.disable();
    // Only a category chosen here changes the suggestion; a saved guest keeps its own choice when opened.
    this.controls.category.valueChanges.pipe(takeUntilDestroyed()).subscribe((category) => this.form.patchValue(guestNeedsFor(category)));
  }

  protected submit(next: boolean): void {
    if (this.saving() || this.mode === 'view') return;

    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const value = this.form.getRawValue();
    const meal = value.needsMeal ? value.meal : 'notChosen';
    const details: GuestDetails = {
      name: value.name.trim(),
      category: value.category,
      status: value.status,
      needsSeat: value.needsSeat,
      needsMeal: value.needsMeal,
      meal,
      mealNote: meal === 'other' ? textOrNull(value.mealNote) : null,
      venueNote: textOrNull(value.venueNote),
      privateNote: textOrNull(value.privateNote),
    };

    this.submitError.set(null);
    this.setSaving(next ? 'next' : 'save');
    this.data
      .save(details)
      .pipe(
        finalize(() => this.setSaving(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (list) => {
          this.data.saved(list);
          if (next) this.startNext(details);
          else this.dialogRef.close(details.name);
        },
        error: (error: unknown) => this.submitError.set(error),
      });
  }

  // The next guest of the same kind: category, status and what they need stay, the rest is empty.
  private startNext({ name, category, status }: GuestDetails): void {
    // Every value is given: a control's default is the guest the dialog started from (e.g. a copy).
    this.form.reset({
      name: '',
      category,
      status,
      ...guestNeedsFor(category),
      meal: 'notChosen',
      mealNote: '',
      venueNote: '',
      privateNote: '',
    });
    this.added.set(name);
    this.nameInput()?.nativeElement.focus();
  }

  // The dialog stays open while the request runs, so its result is never lost.
  private setSaving(saving: 'save' | 'next' | null): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving !== null;
  }
}

function textOrNull(value: string): string | null {
  return value.trim() || null;
}
