export type Review = {
  id: string | number;
  supplier_id: string | number;
  author_name?: string | null;
  comment: string;
  rating?: number | null;
  created_at?: string | null;
};

export type Supplier = {
  id: string | number;
  name: string;
  icao_codes?: string[] | string | null;
  iata_codes?: string[] | string | null;
  city?: string | null;
  country?: string | null;
  region?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  note_content?: string | null;
  entry_type?: string | null;
  is_featured?: boolean | null;
  review_count?: number | null;
  reviews_count?: number | null;
  notes_count?: number | null;
  reviews?: Review[] | null;
  notes?: unknown;
  operational_note?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
};
