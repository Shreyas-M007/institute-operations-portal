import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { DataTableComponent } from './data-table.component';

describe('DataTableComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsModule],
      declarations: [DataTableComponent]
    }).compileComponents();
  });

  it('debounces non-empty search emissions and emits empty clears immediately', () => {
    jasmine.clock().install();
    try {
      const fixture = TestBed.createComponent(DataTableComponent);
      const component = fixture.componentInstance;
      const emitted: string[] = [];
      component.searchChange.subscribe((val) => emitted.push(val));

      component.onInputChange('Java');
      expect(emitted).toEqual([]);

      jasmine.clock().tick(250);
      expect(emitted).toEqual(['Java']);

      component.onInputChange('');
      expect(emitted).toEqual(['Java', '']);
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
