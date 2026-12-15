export interface Trainer {
  trainerId: number;
  trainerCode: string;
  fullName: string;
  email: string;
  phone: string;
  expertise: string;
  active: boolean;
  batchCount: number;
}

export interface TrainerPayload {
  trainerCode: string;
  fullName: string;
  email: string;
  phone: string;
  expertise: string;
  active: boolean;
}
