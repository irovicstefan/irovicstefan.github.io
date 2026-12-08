import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, output, viewChild } from '@angular/core';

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
function loadTurnstile(document: Document): Promise<TurnstileApi> {
  scriptLoad ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile did not load.')));
    script.onerror = () => {
      scriptLoad = null;
      reject(new Error('Turnstile did not load.'));
    };
    document.head.append(script);
  });
  return scriptLoad;
}

// The bot check of the code request (plan 16.8): Cloudflare Turnstile, which usually passes without
// any action and needs no puzzle. Emits the token, or null when it expired or failed; a token works
// once, so the page calls reset() after each request.
@Component({
  selector: 'app-turnstile',
  templateUrl: './turnstile.component.html',
  host: { class: 'block' },
})
export class TurnstileComponent {
  private readonly document = inject(DOCUMENT);
  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');
  private api: TurnstileApi | null = null;
  private widgetId: string | null = null;

  readonly siteKey = input.required<string>();
  // "sr" or "en"; Cloudflare shows its few words in this language.
  readonly language = input('en');
  readonly tokenChange = output<string | null>();

  constructor() {
    afterNextRender(() => {
      loadTurnstile(this.document)
        .then((api) => {
          this.api = api;
          this.widgetId = api.render(this.container().nativeElement, {
            sitekey: this.siteKey(),
            language: this.language(),
            theme: 'auto',
            size: 'flexible',
            callback: (token: string) => this.tokenChange.emit(token),
            'expired-callback': () => this.tokenChange.emit(null),
            'error-callback': () => this.tokenChange.emit(null),
          });
        })
        .catch(() => this.tokenChange.emit(null));
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.api && this.widgetId) this.api.remove(this.widgetId);
    });
  }

  reset(): void {
    if (this.api && this.widgetId) this.api.reset(this.widgetId);
  }
}
