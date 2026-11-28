// Per-browser UI preferences (language, theme, navigation state) in localStorage.
// Accessing localStorage throws when site data is blocked and in some private modes; preferences
// are a convenience, so a failure falls back to the default instead of breaking the app.

export function readPreference(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePreference(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not persisted; the preference still applies for this session.
  }
}
