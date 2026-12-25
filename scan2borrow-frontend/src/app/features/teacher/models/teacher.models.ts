export interface TeacherUser {
  id?: number;
  barcode?: string;
  name?: string;
  firstname?: string;
  middlename?: string;
  lastname?: string;
  full_name?: string;
  department?: string;
  position?: string;
  email?: string;
  contact_no?: string;
  photo?: string;
  photo_path?: string;
}

export interface TeacherProfileChangeRequest {
  id: number;
  status: string;
  submitted_at?: string;
}
