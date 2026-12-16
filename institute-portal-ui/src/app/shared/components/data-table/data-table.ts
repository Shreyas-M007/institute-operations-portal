import { Component, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="surface-card">
      <div class="surface-card-header">
        <div class="search-wrap">
          <i class="bi bi-search search-icon" aria-hidden="true"></i>
          <label [for]="inputId" class="visually-hidden">{{ searchPlaceholder() }}</label>
          <input
            [id]="inputId"
            type="search"
            class="form-control form-control-sm search-input"
            [placeholder]="searchPlaceholder()"
            [ngModel]="draftSearch()"
            (ngModelChange)="onInputChange($event)"
          />
        </div>
        <div class="toolbar-slot">
          <ng-content select="[table-filters]"></ng-content>
        </div>
      </div>

      @if (empty() && !loading()) {
        <div class="empty-state" role="status">
          <div class="empty-icon">
            <i class="bi bi-inbox" aria-hidden="true"></i>
          </div>
          <p class="empty-title">{{ emptyTitle() }}</p>
          <p class="empty-desc">{{ emptyMessage() }}</p>
          <ng-content select="[empty-action]"></ng-content>
        </div>
      } @else {
        <div class="table-responsive">
          <ng-content></ng-content>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .search-wrap {
        position: relative;
        flex: 1 1 280px;
        max-width: 390px;
      }
      .search-icon {
        position: absolute;
        left: 0.72rem;
        top: 50%;
        transform: translateY(-50%);
        color: var(--ink-muted);
        font-size: 0.85rem;
        pointer-events: none;
      }
      .search-input {
        padding-left: 2.15rem;
      }
      .toolbar-slot {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
      }
      .empty-state {
        text-align: center;
        padding: 3.25rem 1.5rem;
      }
      .empty-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: var(--bg-subtle);
        color: var(--ink-muted);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.25rem;
        margin-bottom: 0.75rem;
      }
      .empty-title {
        font-weight: 700;
        font-size: 0.98rem;
        color: var(--ink-primary);
        margin: 0 0 0.25rem;
      }
      .empty-desc {
        color: var(--ink-muted);
        font-size: 0.86rem;
        margin: 0 0 1rem;
      }
    `,
  ],
})
export class DataTable {
  private static nextId = 0;
  private readonly destroyRef = inject(DestroyRef);
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly inputId = `table-search-${++DataTable.nextId}`;

  readonly search = input('');
  readonly debounceMs = input(250);
  readonly searchPlaceholder = input('Search records...');
  readonly empty = input(false);
  readonly loading = input(false);
  readonly emptyTitle = input('No matching records');
  readonly emptyMessage = input('Try clearing filters or adding a new record.');

  readonly searchChange = output<string>();
  readonly draftSearch = signal('');

  constructor() {
    effect(() => {
      this.draftSearch.set(this.search());
    });
    this.destroyRef.onDestroy(() => {
      if (this.timer) clearTimeout(this.timer);
    });
  }

  onInputChange(value: string): void {
    this.draftSearch.set(value);
    if (this.timer) clearTimeout(this.timer);

    const delay = value === '' ? 0 : this.debounceMs();
    if (delay <= 0) {
      this.searchChange.emit(value);
      return;
    }
    this.timer = setTimeout(() => {
      this.timer = null;
      this.searchChange.emit(value);
    }, delay);
  }
}
