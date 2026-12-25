export interface StudentUser {
  id?: number;
  barcode?: string;
  name?: string;
  firstname?: string;
  middlename?: string;
  lastname?: string;
  full_name?: string;
  course?: string;
  year_level?: string | number;
  email?: string;
  contact_no?: string;
  photo?: string;
  photo_path?: string;
}

export interface BookTitleSummary {
  id: number;
  title: string;
  author?: string;
  category?: string;
  publisher?: string;
  publication_year?: string | number;
  isbn?: string;
  description?: string;
  cover_image?: string;
  quantity?: number;
  available_quantity?: number;
  reserved_quantity?: number;
  borrowed_quantity?: number;
  barcode?: string;
  match_reason?: string;
}

export interface StudentLoan {
  id: number;
  loan_id?: number;
  title: string;
  author?: string;
  barcode?: string;
  book_barcode?: string;
  transaction_code?: string;
  borrow_date?: string;
  due_date?: string;
  return_date?: string;
  status: string;
  return_status?: string;
  renewal_status?: string;
  fine_amount?: number;
}

export interface StudentProfileChangeRequest {
  id: number;
  status: string;
  submitted_at?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  requested_changes?: Record<string, unknown>;
}
