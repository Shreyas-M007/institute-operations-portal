export interface Course {
  courseId: number;
  courseCode: string;
  title: string;
  category: string;
  durationHours: number;
  fee: number;
  description: string | null;
  active: boolean;
  batchCount: number;
}

export interface CoursePayload {
  courseCode: string;
  title: string;
  category: string;
  durationHours: number;
  fee: number;
  description: string | null;
  active: boolean;
}
