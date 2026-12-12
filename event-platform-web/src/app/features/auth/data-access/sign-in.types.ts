// Contract of /api/auth for signing in without a password (plan 16.8).
export interface SignInOptions {
  // Null when the bot check is off (development).
  readonly turnstileSiteKey: string | null;
  // The form the API expects the Turnstile token for; the widget is rendered with it.
  readonly turnstileAction: string;
  readonly codeLength: number;
}

// The same answer for every valid address.
export interface CodeSent {
  readonly resendAfterSeconds: number;
  readonly expiresInSeconds: number;
}

export interface SignedIn {
  // Where the sign-in was asked from; null for the start page.
  readonly returnUrl: string | null;
  // The account has no name yet: /login/name comes first.
  readonly needsName: boolean;
}
