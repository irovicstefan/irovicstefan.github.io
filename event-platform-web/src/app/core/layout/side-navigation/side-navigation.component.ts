import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { readPreference, writePreference } from '../../storage/preference-storage';
import { NavigationLink, NavigationSection, WorkspaceKind } from '../navigation.types';

const collapsedStorageKey = 'event-platform-navigation-collapsed';
const workspaceKinds: readonly WorkspaceKind[] = ['venue', 'event', 'admin'];

// Renders the account's navigation (plan 16.7.2): a section per kind of workspace, each with the kind
// and the selected venue or event in its heading, then the profile. With several sections, a heading
// collapses its section; the choice is kept on the device, and a section opens again when the account
// moves into it. Does not own the sidenav container or the responsive state (see AppShellComponent).
@Component({
  selector: 'app-side-navigation',
  imports: [MatIconModule, MatListModule, MatTooltipModule, NgTemplateOutlet, RouterLink, RouterLinkActive, TranslocoDirective],
  templateUrl: './side-navigation.component.html',
  styleUrl: './side-navigation.component.scss',
})
export class SideNavigationComponent {
  readonly sections = input.required<readonly NavigationSection[]>();
  // The section of the current page, if any (the profile has none).
  readonly activeKind = input<WorkspaceKind>();
  // Icon-only mode. Labels stay in the DOM (visually hidden) so links keep their accessible names.
  readonly rail = input.required<boolean>();
  readonly navigationSelected = output<void>();

  protected readonly profileLink: NavigationLink = { labelKey: 'navigation.profile', icon: 'account_circle', url: '/account', exact: true };
  // A single section is not collapsible: hiding it would leave an empty navigation.
  protected readonly collapsible = computed(() => this.sections().length > 1);
  private readonly collapsed = signal<ReadonlySet<WorkspaceKind>>(readCollapsed());

  constructor() {
    // Only when the account enters a section, so the current section can still be collapsed.
    effect(() => {
      const kind = this.activeKind();
      if (kind && untracked(this.collapsed).has(kind)) {
        this.setCollapsed(kind, false);
      }
    });
  }

  // The rail shows every icon: collapsing works on the headings, which the rail does not show.
  protected isExpanded(kind: WorkspaceKind): boolean {
    return this.rail() || !this.collapsible() || !this.collapsed().has(kind);
  }

  protected toggle(kind: WorkspaceKind): void {
    this.setCollapsed(kind, !this.collapsed().has(kind));
  }

  private setCollapsed(kind: WorkspaceKind, collapsed: boolean): void {
    const next = new Set(this.collapsed());
    if (collapsed) {
      next.add(kind);
    } else {
      next.delete(kind);
    }
    this.collapsed.set(next);
    writePreference(collapsedStorageKey, JSON.stringify([...next]));
  }
}

function readCollapsed(): ReadonlySet<WorkspaceKind> {
  try {
    const stored: unknown = JSON.parse(readPreference(collapsedStorageKey) ?? '[]');
    return new Set(Array.isArray(stored) ? workspaceKinds.filter((kind) => stored.includes(kind)) : []);
  } catch {
    return new Set();
  }
}
