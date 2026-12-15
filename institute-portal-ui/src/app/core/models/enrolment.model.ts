export type EnrolmentStatus = 'Enrolled' | 'Waitlisted' | 'Completed' | 'Withdrawn';

export interface Enrolment {
  enrolmentId: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  batchId: number;
  batchCode: string;
  courseTitle: string;
  enrolmentDate: string;
  status: EnrolmentStatus;
  attendancePercentage: number;
  remarks: string | null;
}

export interface EnrolmentCreatePayload {
  studentId: number;
  batchId: number;
  enrolmentDate?: string;
  status: EnrolmentStatus;
  attendancePercentage?: number;
  remarks?: string | null;
}

export interface EnrolmentUpdatePayload {
  enrolmentDate?: string;
  status: EnrolmentStatus;
  attendancePercentage: number;
  remarks?: string | null;
}
