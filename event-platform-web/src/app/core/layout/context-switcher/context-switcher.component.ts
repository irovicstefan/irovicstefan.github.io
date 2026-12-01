import { Component, ElementRef, Injector, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenu, MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { matchesSearch } from '../../../shared/text/search-text';
import { ContextSwitcher, ContextSwitcherItem } from '../navigation.types';

// More places than this get a search field; a shorter list is read at a glance.
const searchThreshold = 8;
// Keys the menu handles while the search field has focus: arrows move to the items, Escape and Tab close.
const menuKeys = new Set(['ArrowDown', 'ArrowUp', 'Escape', 'Tab']);

// The place the account is working in, at the end of the header, with a menu of every place
// (venues, events, administration). Without a current place (the profile) the button reads
// "Workspaces". A long list gets a search field at the top of the menu.
@Component({
  selector: 'app-context-switcher',
  imports: [MatButtonModule, MatDividerModule, MatIconModule, MatInputModule, MatMenuModule, RouterLink, TranslocoDirective],
  templateUrl: './context-switcher.component.html',
  styleUrl: './context-switcher.component.scss',
})
export class ContextSwitcherComponent {
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);
  private readonly menu = viewChild.required(MatMenu);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly switcher = input.required<ContextSwitcher>();
  // Lets the owner reload the items, so the list is current while the menu is open.
  readonly opened = output<void>();

  protected readonly query = signal('');
  protected readonly current = computed(() =>
    this.switcher()
      .groups.flatMap(({ items }) => items)
      .find(({ selected }) => selected),
  );
  protected readonly searchable = computed(() => this.switcher().groups.flatMap(({ items }) => items).length > searchThreshold);
  protected readonly groups = computed(() => {
    const query = this.query();
    return query
      ? this.switcher()
          .groups.map((group) => ({
            ...group,
            items: group.items.filter((item) => matchesSearch(query, this.label(item), item.detail ?? '')),
          }))
          .filter(({ items }) => items.length)
      : this.switcher().groups;
  });

  protected onOpened(): void {
    this.opened.emit();
    if (this.searchable()) {
      // After the menu has focused its first item: the field takes the focus, and the next
      // ArrowDown starts again at the first item.
      afterNextRender(
        () => {
          this.searchInput()?.nativeElement.focus();
          this.menu().resetActiveItem();
        },
        { injector: this.injector },
      );
    }
  }

  // Every other key belongs to the field, not to the menu's type-ahead.
  protected keepKeyInField(event: KeyboardEvent): void {
    if (!menuKeys.has(event.key)) {
      event.stopPropagation();
    }
  }

  protected label(item: ContextSwitcherItem): string {
    return item.labelKey ? this.transloco.translate(item.labelKey) : (item.label ?? '');
  }
}
