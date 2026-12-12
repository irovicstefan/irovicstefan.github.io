import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { TranslocoDirective } from '@jsverse/transloco';
import { ThemePreference, ThemeService, themeOptions } from '../../theme/theme.service';

// The theme choice as its own header button. On a phone a signed-in header moves it into the account
// menu; the profile also holds it.
@Component({
  selector: 'app-theme-menu',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, TranslocoDirective],
  templateUrl: './theme-menu.component.html',
})
export class ThemeMenuComponent {
  private readonly theme = inject(ThemeService);

  protected readonly options = themeOptions;
  protected readonly preference = this.theme.preference;
  protected readonly active = this.theme.option;

  protected select(preference: ThemePreference): void {
    this.theme.setPreference(preference);
  }
}
