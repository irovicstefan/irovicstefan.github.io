import { BreakpointObserver } from '@angular/cdk/layout';
import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import type { GridStackOptions, GridStackWidget } from 'gridstack';
import { GridstackComponent, GridstackItemComponent, type nodesCB } from 'gridstack/dist/angular';
import { Observable, filter, map } from 'rxjs';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { HallAddTablesDialogComponent, HallAddTablesDialogData } from '../hall-add-tables-dialog/hall-add-tables-dialog.component';
import { HallGridDialogComponent, HallGridDialogData, HallGridSize } from '../hall-grid-dialog/hall-grid-dialog.component';
import { HallItemDialogComponent, HallItemDialogData } from '../hall-item-dialog/hall-item-dialog.component';
import { HallItemComponent } from '../hall-item/hall-item.component';
import { HallMapComponent } from '../hall-map/hall-map.component';
import { readShowSeats, writeShowSeats } from '../hall-preferences';
import {
  describeHallItem,
  firstFree,
  hallDefaultSizes,
  hallItemIcons,
  hallLandmarkTypes,
  hallLimits,
  isFree,
  isHallTable,
  keepsSquare,
  minimumGrid,
  requiresHallLabel,
  tableStats,
} from '../hall-rules';
import { HallItemType, HallLandmarkType, HallLayoutItem, HallLayoutRequest, HallScheme, HallSchemeItem } from '../hall.types';

interface DraftItem extends HallSchemeItem {
  // The saved id, or a temporary key for an item added in this draft.
  readonly key: string;
}

let nextKey = 0;

// Gridstack's stylesheet is a separate, not injected bundle (angular.json), so only the editor loads
// it, once, and no other page pays for it.
function loadGridstackStyles(document: Document): void {
  const id = 'ep-gridstack-styles';
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = new URL('gridstack.css', document.baseURI).href;
  document.head.append(link);
}

// "Not used" for a saved table of an event's copy, changed right away (not part of the draft).
export interface HallTableUse {
  readonly id: string;
  readonly isUnused: boolean;
}

// The scheme editor of a hall, or of an event's copy of it (plan 8.5): tables and landmarks on a grid,
// dragged and resized with gridstack, saved as a whole. Dragging is never the only way: the list below
// the grid edits every item in a dialog (kind, label, seats, column and row), and a selected item moves
// with the arrow keys, opens with Enter and is removed with Delete; Escape or a click on an empty part
// of the scheme clears the selection. "Seats on tables" shows the seats (off by default, kept per
// device). Below the tablet width, and for readers, the scheme is the read-only map. The list is
// closed by default on every screen. The parent saves (`save`) and passes the saved scheme back.
//
// For an event's copy (`canMarkUnused`), the list and the selection also mark a saved table as not
// used or used again (`markUnused`), right away; the parent passes the changed copy back, and the
// draft takes over the change without losing its own edits. A table with seated guests stays, in use,
// with at least the seats they take (plan 8.5): it is not removed or marked unused, and its dialog
// keeps the seats from going lower; it still moves freely. The API refuses the same (TABLE_HAS_GUESTS).
//
// Not encapsulated: gridstack builds part of its DOM itself, so its stylesheet and the editor's
// styles (all under .hall-editor) must reach it.
@Component({
  selector: 'app-hall-editor',
  imports: [
    GridstackComponent,
    GridstackItemComponent,
    HallItemComponent,
    HallMapComponent,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatTableModule,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './hall-editor.component.html',
  styleUrl: './hall-editor.component.scss',
  encapsulation: ViewEncapsulation.None,
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class HallEditorComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);

  readonly scheme = input.required<HallScheme>();
  readonly canEdit = input(false, { transform: booleanAttribute });
  readonly canMarkUnused = input(false, { transform: booleanAttribute });
  readonly saving = input(false, { transform: booleanAttribute });
  readonly save = output<HallLayoutRequest>();
  readonly markUnused = output<HallTableUse>();

  protected readonly wide = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 768px)')
      .pipe(map(({ matches }) => matches)),
    { initialValue: false },
  );
  protected readonly columns = signal(0);
  protected readonly rows = signal(0);
  protected readonly items = signal<readonly DraftItem[]>([]);
  protected readonly selectedKey = signal<string | null>(null);
  // Rebuilds the grid after a change made outside of it (dialog, keys, grid size, reset).
  protected readonly revision = signal(0);
  protected readonly notice = signal('');
  // The item list under the scheme, closed until asked for.
  protected readonly listOpen = signal(false);
  protected readonly showSeats = signal(readShowSeats());

  protected readonly editing = computed(() => this.canEdit() && this.wide());
  protected readonly selected = computed(() => this.items().find(({ key }) => key === this.selectedKey()));
  protected readonly stats = computed(() => tableStats(this.items()));
  protected readonly remaining = computed(() => this.scheme().itemLimit - this.items().length);
  readonly dirty = computed(() => {
    const scheme = this.scheme();
    return (
      this.columns() !== scheme.columns ||
      this.rows() !== scheme.rows ||
      JSON.stringify(this.items().map(({ key: _, ...item }) => item)) !== JSON.stringify(scheme.items)
    );
  });
  // The list's actions menu: draft edits, and "not used" for an event's copy.
  protected readonly hasItemActions = computed(() => this.canEdit() || this.canMarkUnused());
  // Tables by number or name, then landmarks.
  protected readonly listed = computed(() =>
    [...this.items()].sort(
      (a, b) =>
        Number(isHallTable(b.type)) - Number(isHallTable(a.type)) ||
        (a.label ?? '').localeCompare(b.label ?? '', undefined, { numeric: true }),
    ),
  );
  protected readonly gridOptions = computed<GridStackOptions>(() => ({
    column: this.columns(),
    maxRow: this.rows(),
    minRow: this.rows(),
    float: true,
    // Square cells, so a round table stays round.
    cellHeight: 'auto',
    margin: 2,
    animate: false,
    resizable: { handles: 'se' },
  }));
  protected readonly columnsShown = ['item', 'seats', 'place', 'actions'];
  protected readonly landmarkTypes = hallLandmarkTypes;
  // Landmarks named in a dialog before they are placed ("other").
  protected readonly requiresLabel = requiresHallLabel;
  protected readonly icons = hallItemIcons;
  protected readonly isTable = isHallTable;

  constructor() {
    loadGridstackStyles(inject(DOCUMENT));
    // The draft follows the saved scheme: a new one (first load, after a save, a reload or a new copy)
    // replaces it; the same version (the hall's details saved, a table marked unused) keeps the draft
    // and only takes over the tables' choices for the event.
    effect(() => {
      const scheme = this.scheme();
      untracked(() => this.follow(scheme));
    });
  }

  private shown: HallScheme | null = null;

  private follow(scheme: HallScheme): void {
    const same = this.shown?.id === scheme.id && this.shown.version === scheme.version;
    this.shown = scheme;
    if (!same) {
      this.reset(scheme);
      return;
    }
    const saved = new Map(scheme.items.map((item) => [item.id, item]));
    this.items.update((items) =>
      items.map((item) => {
        const current = item.id ? saved.get(item.id) : undefined;
        return current &&
          (current.name !== item.name ||
            current.isUnused !== item.isUnused ||
            current.guests !== item.guests ||
            current.seats !== item.seats)
          ? { ...item, name: current.name, isUnused: current.isUnused, guests: current.guests, seats: current.seats }
          : item;
      }),
    );
  }

  // Closing or reloading the tab with an unsaved scheme asks first (the browser shows its own text).
  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }

  // One stable object per item until it changes: the gridstack item updates its node whenever its
  // options object is replaced.
  protected readonly widgetOptions = computed(() => new Map(this.items().map((item) => [item.key, this.toWidget(item)])));

  private toWidget(item: DraftItem): GridStackWidget {
    const table = isHallTable(item.type);
    return {
      id: item.key,
      x: item.x,
      y: item.y,
      w: item.width,
      h: item.height,
      // Round and square tables keep equal sides, so they are resized in the dialog only.
      noResize: keepsSquare(item.type),
      maxW: table ? hallLimits.maxTableSize : undefined,
      maxH: table ? hallLimits.maxTableSize : undefined,
    };
  }

  protected iconOf(type: HallItemType): string {
    return hallItemIcons[type];
  }

  protected describe(item: HallSchemeItem): string {
    return describeHallItem(item, (key, params) => this.transloco.translate(key, params));
  }

  // Only a saved table: one added in the draft does not exist for the event yet.
  protected canToggleUse(item: DraftItem): boolean {
    return this.canMarkUnused() && !!item.id && isHallTable(item.type);
  }

  // Seated guests keep the table in use.
  protected toggleUse(item: DraftItem): void {
    if (!item.isUnused && this.hasGuests(item)) {
      this.announce('halls.keepsGuests', { name: this.name(item) });
      return;
    }
    if (item.id && !this.saving()) this.markUnused.emit({ id: item.id, isUnused: !item.isUnused });
  }

  protected hasGuests(item: HallSchemeItem): boolean {
    return (item.guests ?? 0) > 0;
  }

  protected onGridChange({ nodes }: nodesCB): void {
    const moved = new Map(nodes.map((node) => [String(node.id), node]));
    this.items.update((items) =>
      items.map((item) => {
        const node = moved.get(item.key);
        return node
          ? { ...item, x: node.x ?? item.x, y: node.y ?? item.y, width: node.w ?? item.width, height: node.h ?? item.height }
          : item;
      }),
    );
  }

  // Selected on press, not on click: a drag ends without a click, and the item being dragged or
  // resized is the one selected.
  protected onItemPress(item: DraftItem): void {
    this.select(item);
  }

  // Focused on click: gridstack starts a drag on press and blurs the active element, and the keys
  // need the focus.
  protected onItemClick(event: MouseEvent, item: DraftItem): void {
    (event.currentTarget as HTMLElement).focus();
    this.select(item);
  }

  protected setShowSeats(show: boolean): void {
    this.showSeats.set(show);
    writeShowSeats(show);
  }

  protected select(item: DraftItem): void {
    this.selectedKey.set(item.key);
  }

  // A click on an empty part of the scheme clears the selection, as in other editors. Clicks on an
  // item or its resize handle (inside its gridstack-item) select or resize instead.
  protected onBoardClick(event: MouseEvent): void {
    if (!(event.target as Element).closest('gridstack-item')) {
      this.selectedKey.set(null);
    }
  }

  protected onItemKeydown(event: KeyboardEvent, item: DraftItem): void {
    const moves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (event.key in moves) {
      event.preventDefault();
      this.move(item, ...moves[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.edit(item);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.remove(item);
    } else if (event.key === 'Escape' && this.selectedKey() === item.key) {
      // Clears the selection; the item keeps the focus, so Tab and the arrows continue from here.
      event.preventDefault();
      this.selectedKey.set(null);
    }
  }

  // One cell at a time, only onto free cells.
  protected move(shown: DraftItem, dx: number, dy: number): void {
    // Keys may come faster than the view updates, so the current draft decides, not the shown item.
    const item = this.items().find(({ key }) => key === shown.key) ?? shown;
    this.select(item);
    const target = { ...item, x: item.x + dx, y: item.y + dy };
    if (!isFree(target, this.othersThan(item), this.columns(), this.rows())) {
      this.announce('halls.cannotMove', { name: this.name(item) });
      return;
    }
    // No rebuild: the gridstack item moves itself when its options change, and keeps the focus.
    this.items.update((items) => items.map((current) => (current.key === target.key ? target : current)));
    this.restoreFocus();
    this.announce('halls.moved', { name: this.name(item), column: target.x + 1, row: target.y + 1 });
  }

  protected edit(item: DraftItem): void {
    this.select(item);
    this.openItemDialog(item).subscribe((changed) => this.replace({ ...changed, key: item.key }));
  }

  protected remove(item: DraftItem): void {
    if (this.hasGuests(item)) {
      this.announce('halls.keepsGuests', { name: this.name(item) });
      return;
    }
    this.items.update((items) => items.filter(({ key }) => key !== item.key));
    this.selectedKey.set(null);
    this.rebuild();
    this.announce('halls.removed', { name: this.name(item) });
  }

  protected addTables(): void {
    this.dialog
      .open<HallAddTablesDialogComponent, HallAddTablesDialogData, readonly HallLayoutItem[]>(HallAddTablesDialogComponent, {
        data: { items: this.items(), columns: this.columns(), rows: this.rows(), remaining: this.remaining() },
        width: '36rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((tables) => {
        this.items.update((items) => [...items, ...tables.map((table) => ({ ...table, key: `new-${nextKey++}` }))]);
        this.rebuild();
        this.announce('halls.tablesAdded', { count: tables.length });
      });
  }

  protected addLandmark(type: HallLandmarkType): void {
    const size = hallDefaultSizes[type];
    const place = firstFree(size, this.items(), this.columns(), this.rows());
    if (!place) {
      this.announce('halls.noRoom');
      return;
    }
    const item: DraftItem = { key: `new-${nextKey++}`, id: null, type, label: null, ...place, ...size, maxSeats: null, isSpecial: false };
    if (requiresHallLabel(type)) {
      // "Other" means nothing without its name: it is named (and may be placed) before it appears.
      this.openItemDialog(item, true).subscribe((named) => this.place({ ...named, key: item.key }));
      return;
    }
    this.place(item);
  }

  protected resizeGrid(): void {
    this.dialog
      .open<HallGridDialogComponent, HallGridDialogData, HallGridSize>(HallGridDialogComponent, {
        data: { columns: this.columns(), rows: this.rows(), minimum: minimumGrid(this.items()) },
        width: '28rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(({ columns, rows }) => {
        this.columns.set(columns);
        this.rows.set(rows);
        this.rebuild();
      });
  }

  protected discard(): void {
    this.reset(this.scheme());
  }

  protected submit(): void {
    if (this.saving() || !this.dirty()) return;
    this.save.emit({
      version: this.scheme().version,
      columns: this.columns(),
      rows: this.rows(),
      items: this.items().map(({ key: _, ...item }) => item),
    });
  }

  private place(item: DraftItem): void {
    this.items.update((items) => [...items, item]);
    this.selectedKey.set(item.key);
    this.rebuild();
    this.announce('halls.landmarkAdded', { name: this.name(item) });
  }

  // Edits an item of the draft, or names a new one (`adding`); emits only when confirmed.
  private openItemDialog(item: DraftItem, adding = false): Observable<HallLayoutItem> {
    return this.dialog
      .open<HallItemDialogComponent, HallItemDialogData, HallLayoutItem>(HallItemDialogComponent, {
        data: {
          item,
          others: this.othersThan(item),
          otherTableLabels: this.items()
            .filter((other) => other.key !== item.key && isHallTable(other.type))
            .map(({ label }) => label ?? ''),
          columns: this.columns(),
          rows: this.rows(),
          minSeats: item.seats ?? 0,
          adding,
        },
        width: '36rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef));
  }

  private reset(scheme: HallScheme): void {
    this.columns.set(scheme.columns);
    this.rows.set(scheme.rows);
    this.items.set(scheme.items.map((item) => ({ ...item, key: item.id ?? `new-${nextKey++}` })));
    this.selectedKey.set(null);
    this.rebuild();
  }

  private replace(changed: DraftItem): void {
    this.items.update((items) => items.map((item) => (item.key === changed.key ? changed : item)));
    this.rebuild();
  }

  // The grid is rebuilt from the draft; the selected item gets the focus back.
  private rebuild(): void {
    this.revision.update((value) => value + 1);
    this.restoreFocus();
  }

  private restoreFocus(): void {
    const key = this.selectedKey();
    if (!key) return;
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus(), {
      injector: this.injector,
    });
  }

  private othersThan(item: DraftItem): readonly DraftItem[] {
    return this.items().filter(({ key }) => key !== item.key);
  }

  private name(item: HallLayoutItem): string {
    return item.label || this.transloco.translate(`halls.types.${item.type}`);
  }

  private announce(key: string, params?: Record<string, unknown>): void {
    this.notice.set(this.transloco.translate(key, params));
  }
}
