import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="surface-card">
      <div class="surface-card-header">
        <div class="search-wrap">
          <label [for]="inputId" class="visually-hidden">{{ searchPlaceholder() }}</label>
          <input
            [id]="inputId"
            type="search"
            class="form-control form-control-sm"
            [placeholder]="searchPlaceholder()"
            [ngModel]="search()"
            (ngModelChange)="searchChange.emit($event)"
          />
        </div>
        <div class="toolbar-slot">
          <ng-content select="[table-filters]"></ng-content>
        </div>
      </div>

      @if (empty() && !loading()) {
        <div class="empty-state" role="status">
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
        flex: 1 1 260px;
        max-width: 380px;
      }
      .toolbar-slot {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
      }
      .empty-state {
        text-align: center;
        padding: 3rem 1.5rem;
      }
      .empty-title {
        font-weight: 600;
        font-size: 1rem;
        color: var(--text-primary);
        margin: 0 0 0.25rem;
      }
      .empty-desc {
        color: var(--text-muted);
        font-size: 0.88rem;
        margin: 0 0 1rem;
      }
    `,
  ],
})
export class DataTable {
  private static nextId = 0;
  readonly inputId = `table-search-${++DataTable.nextId}`;

  readonly search = input('');
  readonly searchPlaceholder = input('Search records...');
  readonly empty = input(false);
  readonly loading = input(false);
  readonly emptyTitle = input('No matching records');
  readonly emptyMessage = input('Try clearing filters or adding a new record.');

  readonly searchChange = output<string>();
}
