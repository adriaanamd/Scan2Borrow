export interface StaffDashboardStats {
  total_titles?: number;
  total_copies?: number;
  available_copies?: number;
  active_loans?: number;
  overdue_loans?: number;
  total_borrowers?: number;
  pending_approvals?: number;
  pending_returns?: number;
  pending_guests?: number;
}

export interface BookCopy {
  id: number;
  title_id?: number;
  barcode: string;
  accession_number?: string;
  status: string;
  location?: string;
  is_printed?: number | boolean;
  borrowed_at?: string;
  due_date?: string;
}

export interface BorrowerSummary {
  id: number;
  barcode?: string;
  full_name?: string;
  name?: string;
  role?: string;
  email?: string;
  contact_no?: string;
  course?: string;
  department?: string;
  active_loans?: number;
  overdue_count?: number;
  photo_path?: string;
}

export interface CirculationHandoff {
  borrowerBarcode: string;
  copyBarcodes: string[];
}
