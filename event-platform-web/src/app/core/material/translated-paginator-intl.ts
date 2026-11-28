import { Service, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { TranslocoService } from '@jsverse/transloco';

interface PaginatorLabels {
  readonly itemsPerPage: string;
  readonly firstPage: string;
  readonly previousPage: string;
  readonly nextPage: string;
  readonly lastPage: string;
}

// Paginator labels from the app catalog (`paginator.*`), updated when the language changes.
// Provided for every portal by provideMaterialDefaults().
@Service({ autoProvided: false })
export class TranslatedPaginatorIntl extends MatPaginatorIntl {
  private readonly transloco = inject(TranslocoService);

  constructor() {
    super();
    this.transloco
      .selectTranslateObject<PaginatorLabels>('paginator')
      .pipe(takeUntilDestroyed())
      .subscribe((labels) => {
        this.itemsPerPageLabel = labels.itemsPerPage;
        this.firstPageLabel = labels.firstPage;
        this.previousPageLabel = labels.previousPage;
        this.nextPageLabel = labels.nextPage;
        this.lastPageLabel = labels.lastPage;
        this.changes.next();
      });
  }

  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    if (length === 0) {
      return this.transloco.translate('paginator.empty', { length });
    }

    const start = page * pageSize + 1;
    const end = Math.min((page + 1) * pageSize, length);
    return this.transloco.translate('paginator.range', { start, end, length });
  };
}
