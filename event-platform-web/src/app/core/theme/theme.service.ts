import { DOCUMENT } from '@angular/common';
import { Service, computed, inject, signal } from '@angular/core';
import { readPreference, writePreference } from '../storage/preference-storage';

export type ThemePreference = 'light' | 'dark' | 'system';

const themeStorageKey = 'event-platform-theme';
const themePreferences: readonly ThemePreference[] = ['system', 'light', 'dark'];

// The choices as the account menu, the staff header and the profile show them: the default
// (system) first.
export const themeOptions = [
  { preference: 'system', labelKey: 'header.themeSystem', icon: 'contrast' },
  { preference: 'light', labelKey: 'header.themeLight', icon: 'light_mode' },
  { preference: 'dark', labelKey: 'header.themeDark', icon: 'dark_mode' },
] as const satisfies readonly { preference: ThemePreference; labelKey: string; icon: string }[];

export type ThemeOption = (typeof themeOptions)[number];

// Light/dark/system preference for the signed-in portals. Applied as <html data-theme>;
// 'system' follows the OS through `color-scheme: light dark` in the tokens.
@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly preference = signal<ThemePreference>(this.getInitialPreference());
  readonly option = computed(() => themeOptions.find(({ preference }) => preference === this.preference()) ?? themeOptions[0]);

  constructor() {
    this.apply(this.preference());
  }

  setPreference(preference: ThemePreference): void {
    this.preference.set(preference);
    this.apply(preference);
    writePreference(themeStorageKey, preference);
  }

  private apply(preference: ThemePreference): void {
    this.document.documentElement.dataset['theme'] = preference;
  }

  private getInitialPreference(): ThemePreference {
    const preference = readPreference(themeStorageKey);
    return themePreferences.includes(preference as ThemePreference) ? (preference as ThemePreference) : 'system';
  }
}
