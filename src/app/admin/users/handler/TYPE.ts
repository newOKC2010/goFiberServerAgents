// ตรงกับ response ของ backend GET /users (cid ถูก mask มาแล้ว)
export interface AdminUser {
  id:         number;
  cid:        string;
  first_name: string;
  last_name:  string;
  email:      string | null;
  role:       'admin' | 'user';
  hosp_code:  string | null;  // null = เห็นทุก รพ.
  hosp_name:  string | null;
  is_active:  boolean;
  created_at: string;
}

export interface CreateUserForm {
  cid:        string;
  first_name: string;
  last_name:  string;
  email:      string;
  role:       'admin' | 'user';
  hosp_code:  string; // '' = เห็นทุก รพ.
}
