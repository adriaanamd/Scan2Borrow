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
  title_id?: number;
  title: string;
  author?: string;
  category?: string;
  category_name?: string;
  publisher?: string;
  publication_year?: string | number;
  isbn?: string;
  description?: string;
  cover_image?: string;
  cover_file?: string;
  quantity?: number;
  available_quantity?: number;
  reserved_quantity?: number;
  borrowed_quantity?: number;
  lost_quantity?: number;
  damaged_quantity?: number;
  floor_no?: string | number;
  section_name?: string;
  shelf_no?: string | number;
  row_no?: string | number;
  keywords?: string | string[];
  status?: string;
  barcode?: string;
  already_borrowed?: boolean;
  match_reason?: string;
  score?: number;
}

export interface NormalizedBook {
  id: number;
  title: string;
  author: string;
  category: string;
  publisher: string;
  publicationYear: string;
  isbn: string;
  description: string;
  coverUrl: string;
  quantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  borrowedQuantity: number;
  lostQuantity: number;
  damagedQuantity: number;
  floor: string;
  section: string;
  shelf: string;
  row: string;
  locationLabel: string;
  keywords: string[];
  status: string;
  barcode: string;
  alreadyBorrowed: boolean;
  matchReason: string;
  raw: BookTitleSummary;
}

export interface CatalogFacetOption {
  value: string;
  label: string;
  count: number;
}

export interface CatalogFacets {
  categories: CatalogFacetOption[];
  floors: CatalogFacetOption[];
  statuses: CatalogFacetOption[];
}

export type CatalogSortKey = 'newest' | 'title_asc' | 'author_asc' | 'available_desc';
export type CatalogViewMode = 'grid' | 'list';

export interface ActiveHoldSummary {
  id?: number;
  hold_id?: number;
  title_id?: number;
  status?: string;
}

export interface BarcodeCopyLookup {
  copy_id?: number;
  title_id: number;
  barcode: string;
  status: string;
  title: string;
  author?: string;
  quantity?: number;
  available_quantity?: number;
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
