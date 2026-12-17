import { Component, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.css',
})
export class DataTableComponent {
  private static nextId = 0;
  private readonly destroyRef = inject(DestroyRef);
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly inputId = `table-search-${++DataTableComponent.nextId}`;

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
