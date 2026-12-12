import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, output, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslocoDirective } from '@jsverse/transloco';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const scriptUrl = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptLoad: Promise<TurnstileApi> | null = null;

// Cloudflare's script is loaded once, only on the sign-in page and only when a site key is configured.
// A failed load is forgotten, so "Try again" loads it anew.
function loadTurnstile(document: Document): Promise<TurnstileApi> {
  scriptLoad ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile did not load.')));
    script.onerror = () => {
      script.remove();
      reject(new Error('Turnstile did not load.'));
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    scriptLoad = null;
    throw error;
  });
  return scriptLoad;
}

// The bot check of the code request (plan 16.8): Cloudflare Turnstile, which usually passes without
// any action and needs no puzzle. Emits the token, or null when it expired or failed; a token works
// once, so the page calls reset() after each request. When the script cannot load (a blocker, a
// strict network), it says so and offers to try again instead of leaving the request disabled.
@Component({
  selector: 'app-turnstile',
  imports: [ErrorStateComponent, MatButtonModule, TranslocoDirective],
  templateUrl: './turnstile.component.html',
  host: { class: 'block' },
})
export class TurnstileComponent {
  private readonly document = inject(DOCUMENT);
  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');
  private api: TurnstileApi | null = null;
  private widgetId: string | null = null;
  private destroyed = false;

  readonly siteKey = input.required<string>();
  // Which form the token is for; the API refuses a token made for another one.
  readonly action = input.required<string>();
  // "sr" or "en"; Cloudflare shows its few words in this language.
  readonly language = input('en');
  readonly tokenChange = output<string | null>();

  protected readonly unavailable = signal(false);

  constructor() {
    afterNextRender(() => this.load());
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      if (this.api && this.widgetId) this.api.remove(this.widgetId);
    });
  }

  reset(): void {
    if (this.api && this.widgetId) this.api.reset(this.widgetId);
  }

  protected retry(): void {
    this.unavailable.set(false);
    this.load();
  }

  private load(): void {
    loadTurnstile(this.document)
      .then((api) => {
        if (this.destroyed) return;
        this.api = api;
        this.widgetId = api.render(this.container().nativeElement, {
          sitekey: this.siteKey(),
          action: this.action(),
          language: this.language(),
          theme: 'auto',
          size: 'flexible',
          callback: (token: string) => this.tokenChange.emit(token),
          'expired-callback': () => this.tokenChange.emit(null),
          'error-callback': () => this.tokenChange.emit(null),
        });
      })
      .catch(() => {
        if (this.destroyed) return;
        this.unavailable.set(true);
        this.tokenChange.emit(null);
      });
  }
}
