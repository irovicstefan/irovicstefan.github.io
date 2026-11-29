import { Component, DestroyRef, computed, inject, input } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { TranslocoDirective } from '@jsverse/transloco';
import { AppLanguage } from '../../../../core/i18n/i18n.config';
import { LanguageService } from '../../../../core/i18n/language.service';

// Public guest page (/e/:publicToken): no account, no portal shell and no Angular Material, so it
// stays small for phones on slow connections (plan 8.9, 14.1). Prototype skeleton of the sections.
@Component({
  selector: 'app-guest-page',
  imports: [TranslocoDirective],
  templateUrl: './guest-page.page.html',
  styleUrl: './guest-page.page.scss',
})
export class GuestPagePage {
  private readonly language = inject(LanguageService);

  // Bound from the route. Random and revocable; never the internal event ID.
  readonly publicToken = input.required<string>();

  protected readonly languages = this.language.languages;
  protected readonly activeLanguage = this.language.active;

  // Sample user data until the published event comes from the public API.
  protected readonly event = { name: 'Proslava 40. rođendana', date: '2027-06-12' };
  protected readonly dateLabel = computed(() =>
    new Intl.DateTimeFormat(this.activeLanguage(), { dateStyle: 'full' }).format(new Date(this.event.date)),
  );

  constructor() {
    // Guest pages are shared by link and QR code, not meant for search engines (not a protection).
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    inject(DestroyRef).onDestroy(() => meta.removeTag('name="robots"'));
  }

  protected setLanguage(language: AppLanguage): void {
    this.language.select(language);
  }
}
