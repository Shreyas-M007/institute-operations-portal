import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-data-table',
  templateUrl: './data-table.component.html',
  styleUrls: ['./data-table.component.css']
})
export class DataTableComponent implements OnChanges, OnDestroy {
  private static nextId = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly inputId = `table-search-${++DataTableComponent.nextId}`;

  @Input() search = '';
  @Input() debounceMs = 250;
  @Input() searchPlaceholder = 'Search records...';
  @Input() empty = false;
  @Input() loading = false;
  @Input() emptyTitle = 'No matching records';
  @Input() emptyMessage = 'Try clearing filters or adding a new record.';

  @Output() searchChange = new EventEmitter<string>();

  draftSearch = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['search']) {
      this.draftSearch = this.search;
    }
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
  }

  onInputChange(value: string): void {
    this.draftSearch = value;
    if (this.timer) {
      clearTimeout(this.timer);
    }

    const delay = value === '' ? 0 : this.debounceMs;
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
