export type BatchMode = 'Classroom' | 'Online' | 'Hybrid';
export type BatchStatus = 'Scheduled' | 'Running' | 'Completed' | 'Cancelled';

export interface Batch {
  batchId: number;
  batchCode: string;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  trainerId: number;
  trainerCode: string;
  trainerName: string;
  startDate: string;
  endDate: string;
  mode: BatchMode;
  capacity: number;
  enrolledCount: number;
  waitlistedCount: number;
  remainingSeats: number;
  status: BatchStatus;
}

export interface BatchPayload {
  batchCode: string;
  courseId: number;
  trainerId: number;
  startDate: string;
  endDate: string;
  mode: BatchMode;
  capacity: number;
  status: BatchStatus;
}
