import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { DashboardSummary } from '../../core/models/dashboard.model';
import { DashboardService } from '../../core/services/dashboard.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { DashboardComponent } from './dashboard.component';

const MOCK_SUMMARY: DashboardSummary = {
  activeCourses: 4,
  totalCourses: 5,
  activeTrainers: 3,
  runningBatches: 2,
  scheduledBatches: 2,
  totalStudents: 8,
  activeStudents: 7,
  activeEnrolments: 7,
  waitlistedEnrolments: 1,
  totalEnrolments: 10,
  batches: [],
};

describe('DashboardComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsModule, RouterTestingModule],
      declarations: [
        DashboardComponent,
        AlertBannerComponent,
        LoadingSpinnerComponent,
        StatusBadgeComponent,
      ],
      providers: [
        {
          provide: DashboardService,
          useValue: { getSummary: () => of(MOCK_SUMMARY) },
        },
      ],
    }).compileComponents();
  });

  it('maps local hours to the expected time-of-day greeting', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    const component = fixture.componentInstance;

    expect(component.computeGreeting(new Date(2026, 11, 20, 4, 59))).toBe('Good evening');
    expect(component.computeGreeting(new Date(2026, 11, 20, 5, 0))).toBe('Good morning');
    expect(component.computeGreeting(new Date(2026, 11, 20, 11, 59))).toBe('Good morning');
    expect(component.computeGreeting(new Date(2026, 11, 20, 12, 0))).toBe('Good afternoon');
    expect(component.computeGreeting(new Date(2026, 11, 20, 16, 59))).toBe('Good afternoon');
    expect(component.computeGreeting(new Date(2026, 11, 20, 17, 0))).toBe('Good evening');
    expect(component.computeGreeting(new Date(2026, 11, 20, 23, 59))).toBe('Good evening');

    fixture.destroy();
  });

  it('updates the hero greeting dynamically as time crosses into afternoon and evening', () => {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date(2026, 11, 20, 11, 59, 0));
      const fixture = TestBed.createComponent(DashboardComponent);
      fixture.detectChanges();

      const heading = () =>
        (fixture.nativeElement as HTMLElement).querySelector('.hero-title')?.textContent?.trim();

      expect(heading()).toBe('Good morning, Operations Team');

      jasmine.clock().tick(60_000);
      fixture.detectChanges();
      expect(heading()).toBe('Good afternoon, Operations Team');

      jasmine.clock().tick(5 * 60 * 60_000);
      fixture.detectChanges();
      expect(heading()).toBe('Good evening, Operations Team');

      fixture.destroy();
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
