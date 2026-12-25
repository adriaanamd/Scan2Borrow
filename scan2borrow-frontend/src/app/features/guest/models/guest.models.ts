export interface GuestVisitor {
  id?: number;
  firstname?: string;
  middlename?: string;
  lastname?: string;
  full_name?: string;
  email?: string;
  contact_no?: string;
  purpose?: string;
  id_type?: string;
  id_barcode?: string;
  photo_path?: string;
  address?: string;
}

export interface GuestLoan {
  id: number;
  title: string;
  author?: string;
  barcode?: string;
  borrow_date?: string;
  due_date?: string;
  return_date?: string;
  status: string;
  fine_amount?: number;
}
