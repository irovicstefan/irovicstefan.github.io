import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { TranslocoDirective } from '@jsverse/transloco';
import { ThemePreference, ThemeService, themeOptions } from '../../theme/theme.service';

// The theme choice as its own header button, for the staff pages (no account, so no account menu).
// Signed-in pages choose the theme in the account menu and on the profile.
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
