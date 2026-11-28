import { DOCUMENT } from '@angular/common';
import { Service, inject, signal } from '@angular/core';
import { readPreference, writePreference } from '../storage/preference-storage';

export type ThemePreference = 'light' | 'dark' | 'system';

const themeStorageKey = 'event-platform-theme';
const themePreferences: readonly ThemePreference[] = ['light', 'dark', 'system'];

// Light/dark/system preference for the signed-in portals. Applied as <html data-theme>;
// 'system' follows the OS through `color-scheme: light dark` in the tokens.
@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly preference = signal<ThemePreference>(this.getInitialPreference());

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
