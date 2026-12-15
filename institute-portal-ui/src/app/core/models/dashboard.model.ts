import { Batch } from './batch.model';

export interface DashboardSummary {
  activeCourses: number;
  totalCourses: number;
  activeTrainers: number;
  runningBatches: number;
  scheduledBatches: number;
  totalStudents: number;
  activeStudents: number;
  activeEnrolments: number;
  waitlistedEnrolments: number;
  totalEnrolments: number;
  batches: Batch[];
}
