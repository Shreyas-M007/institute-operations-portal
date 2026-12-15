export type StudentStatus = 'Active' | 'Inactive';

export interface Student {
  studentId: number;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  registrationDate: string;
  status: StudentStatus;
  enrolmentCount: number;
}

export interface StudentPayload {
  studentCode: string;
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  registrationDate: string;
  status: StudentStatus;
}
