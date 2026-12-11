import { Component, computed, input } from '@angular/core';

export type AvatarSize = 'sm' | 'md' | 'lg';

// Initials of a person in a circle, e.g. <app-avatar [name]="user.displayName ?? user.email" />.
// Decorative: the name is always shown next to it or is in the accessible name of its control.
@Component({
  selector: 'app-avatar',
  host: {
    'aria-hidden': 'true',
    '[attr.data-size]': 'size()',
  },
  templateUrl: './avatar.component.html',
  styleUrl: './avatar.component.scss',
})
export class AvatarComponent {
  // A name, or the email address while the account has none.
  readonly name = input.required<string>();
  readonly size = input<AvatarSize>('md');

  protected readonly initials = computed(() => initials(this.name()));
}

// First letters of the first and last word ("Ana Marić" -> "AM"); one letter for a single word or
// an email address. Letters, not UTF-16 units, so a name starting with an accented letter stays whole.
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) {
    return '';
  }
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
  return (first + last).toLocaleUpperCase();
}
