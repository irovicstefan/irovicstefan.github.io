import { Service, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { BehaviorSubject, combineLatest, of, switchMap } from 'rxjs';

// Route `title` values are translation keys. The document title becomes "<Page> · <App name>"
// and is re-translated whenever the active language changes.
@Service({ autoProvided: false })
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly transloco = inject(TranslocoService);
  private readonly titleKey = new BehaviorSubject<string | undefined>(undefined);

  constructor() {
    super();
    combineLatest([
      this.titleKey.pipe(switchMap((key) => (key ? this.transloco.selectTranslate<string>(key) : of(null)))),
      this.transloco.selectTranslate<string>('app.name'),
    ]).subscribe(([page, appName]) => this.title.setTitle(page ? `${page} · ${appName}` : appName));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.titleKey.next(this.buildTitle(snapshot));
  }
}
