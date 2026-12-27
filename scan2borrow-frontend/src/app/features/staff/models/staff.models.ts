export interface StaffDashboardStats {
  total_books?: number;
  available_books?: number;
  borrowed_books?: number;
  borrowers?: number;
  active_loans?: number;
  overdue_loans?: number;
  pending_approvals?: number;
  // Optional legacy/summary aliases
  total_titles?: number;
  total_copies?: number;
  available_copies?: number;
  total_borrowers?: number;
  pending_returns?: number;
  pending_guests?: number;
}

export interface BorrowingActivityPoint {
  month?: string;
  label?: string;
  count?: number;
}

export interface CategoryTrendSeries {
  name?: string;
  counts?: number[];
}

export interface CategoryBorrowingActivity {
  months?: Array<{ month?: string; label?: string }>;
  series?: CategoryTrendSeries[];
}

export interface LoanStatusBreakdown {
  available?: number;
  borrowed?: number;
  overdue?: number;
  pending?: number;
}

export interface NamedCount {
  name?: string;
  count?: number;
}

export interface TopBorrowerRow {
  id?: number;
  name?: string;
  barcode?: string;
  borrowing_count?: number;
}

export interface TopCourseBorrowerRow {
  rank?: number;
  course?: string;
  borrower_count?: number;
}

export interface RecentActivityRow {
  transaction_code?: string;
  borrower?: string;
  title?: string;
  quantity?: number;
  borrow_date?: string;
  due_date?: string;
  status?: string;
}

export interface PendingBorrowApproval {
  id: number;
  transaction_code?: string;
  borrow_date?: string;
  due_date?: string;
  requested_at?: string;
  status?: string;
  user_id?: number;
  borrower?: string;
  firstname?: string;
  lastname?: string;
  id_barcode?: string;
  borrower_photo?: string;
  photo?: string;
  profile_photo?: string;
  title?: string;
  author?: string;
  book_barcode?: string;
  cover_file?: string;
  book_count?: number;
}

export interface PendingReturnApproval {
  id: number;
  type: string;
  user_id?: number;
  borrower?: string;
  title?: string;
  book_barcode?: string;
  due_date?: string;
  requested_at?: string;
  return_status?: string;
  evidence_photo?: string;
}

export interface StaffDashboardOverview {
  borrowing_activity?: BorrowingActivityPoint[];
  category_borrowing_activity?: CategoryBorrowingActivity;
  loan_status?: LoanStatusBreakdown;
  category_breakdown?: NamedCount[];
  top_genres?: NamedCount[];
  top_borrowers?: TopBorrowerRow[];
  top_course_borrowers?: TopCourseBorrowerRow[];
  recent_activity?: RecentActivityRow[];
}

export interface StaffDashboardPayload {
  stats?: StaffDashboardStats;
  pending?: PendingBorrowApproval[];
  return_approvals?: PendingReturnApproval[];
  overview?: StaffDashboardOverview;
  recent?: RecentActivityRow[];
}

export interface BookCopy {
  id?: number;
  copy_id?: number;
  title_id?: number;
  barcode: string;
  accession_no?: string;
  accession_number?: string;
  floor_no?: string;
  section_name?: string;
  shelf_no?: string;
  row_no?: string;
  status: string;
  location?: string;
  is_printed?: number | boolean;
  printed_at?: string | null;
  deleted_at?: string | null;
  borrowed_at?: string;
  due_date?: string | null;
  return_date?: string | null;
  title?: string;
}

export interface BookReportSummary {
  total_copies?: number;
  available_copies?: number;
  reserved_copies?: number;
  borrowed_copies?: number;
  active_loans?: number;
  returned_loans?: number;
  overdue_loans?: number;
}

export interface BookReportHistoryRow {
  borrower?: string;
  copy_barcode?: string;
  borrow_date?: string;
  due_date?: string;
  return_date?: string;
  status?: string;
  fine_amount?: string | number;
}

export interface BookReportData {
  book?: {
    title_id?: number;
    title?: string;
    author?: string;
    category_name?: string;
    cover?: string;
  };
  summary?: BookReportSummary;
  recent_activity?: BookReportHistoryRow[];
  history?: BookReportHistoryRow[];
}

export interface CopyHistoryCopy {
  copy_id?: number | null;
  barcode?: string;
  accession_no?: string;
  title?: string;
  author?: string;
  status?: string;
  location?: string;
  deleted_at?: string | null;
}

export interface CopyAuditEvent {
  id: number;
  type?: string;
  label?: string;
  event_type?: string;
  barcode?: string;
  actor_user_id?: number | null;
  actor?: string;
  from_status?: string | null;
  to_status?: string | null;
  reason?: string | null;
  notes?: string;
  occurred_at?: string;
}

export interface BorrowerSummary {
  id: number;
  barcode?: string;
  firstname?: string;
  lastname?: string;
  full_name?: string;
  name?: string;
  role?: string;
  email?: string;
  contact_no?: string;
  course?: string;
  year_level?: string | number;
  department?: string;
  position?: string;
  status?: string;
  active_loans?: number;
  overdue_count?: number;
  borrow_limit_count?: number;
  photo?: string;
  photo_path?: string;
}

export interface CirculationLoan {
  id: number;
  loan_key?: string;
  storage?: string;
  title?: string;
  author?: string;
  copy_barcode?: string;
  barcode?: string;
  due_date?: string;
  borrow_date?: string;
  return_date?: string;
  status?: string;
  fine_amount?: number | string;
}

export interface CirculationSummary {
  active?: number;
  returned?: number;
  overdue?: number;
  total_fine?: number | string;
}

export interface CirculationRequestedBook {
  id: number;
  request_type?: 'borrow' | 'return';
  type?: string;
  title?: string;
  book_title?: string;
  author?: string;
  requested_at?: string;
  requested_date?: string;
  due_date?: string;
  return_date?: string;
}

export interface OverdueLoanRow {
  id: number;
  user_id?: number;
  borrower?: string;
  borrower_name?: string;
  id_barcode?: string;
  email?: string;
  title?: string;
  book_barcode?: string;
  quantity?: number;
  due_date?: string;
  days_late?: number;
  fine_amount?: number | string;
}

export interface StaffReportData {
  label?: string;
  headers?: string[];
  data?: Array<Array<string | number | null | undefined>>;
}

export interface GuestRequestRow {
  id: number;
  visitor_id?: number;
  book_id?: number;
  name?: string;
  visitor_name?: string;
  firstname?: string;
  lastname?: string;
  visitor_number?: string;
  visitor_photo?: string;
  id_barcode?: string;
  title?: string;
  author?: string;
  accession?: string;
  accession_no?: string;
  barcode?: string;
  due_date?: string;
  request_status?: string;
  status?: string;
  verification_photo?: string;
  requested_at?: string;
  created_at?: string;
}

export interface StaffAccountRow {
  id: number;
  barcode?: string;
  name?: string;
  firstname?: string;
  lastname?: string;
  full_name?: string;
  role?: string;
  email?: string;
  status?: string;
  access_profile?: string;
}

export interface BorrowerCandidateRow {
  id: number;
  barcode?: string;
  name?: string;
  firstname?: string;
  lastname?: string;
  course?: string;
}

export interface CourseRow {
  id?: number;
  name: string;
  created_at?: string;
}

export interface ProfileChangeRequestRow {
  id: number;
  user_id?: number;
  user_name?: string;
  borrower_name?: string;
  barcode?: string;
  email?: string;
  role?: string;
  status?: string;
  original_values?: Record<string, string>;
  requested_values?: Record<string, string>;
  original_photo?: string | null;
  requested_photo?: string | null;
  review_note?: string | null;
  requested_at?: string | null;
}

export interface CirculationHandoff {
  borrowerBarcode: string;
  copyBarcodes: string[];
}

export interface BackupRecordRow {
  id: string;
  filename: string;
  created_at: string;
  created_by: number;
  size_bytes: number;
  checksum: string;
  total_rows: number;
  table_count: number;
  row_counts?: Record<string, number>;
}

export interface BackupRestoreResult {
  restored_tables: number;
  restored_rows: number;
  row_counts: Record<string, number>;
  checksum: string;
  verified: boolean;
}
