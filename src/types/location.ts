/**
 * Dynamic Location Hierarchy TypeScript Models
 * Phase 3.5 — Country -> State -> District -> Taluka/Tehsil -> City/Village
 *
 * NOTE: Location entities are completely dynamic in Firestore.
 * No states, districts, or villages are hard-coded into the application codebase.
 */

export interface Country {
  id: string;
  name: string; // e.g. "भारत"
  nameEn: string; // e.g. "India"
  code: string; // e.g. "IN"
  currency?: string;
  phoneCode?: string;
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface State {
  id: string;
  countryId: string;
  name: string; // e.g. "मध्य प्रदेश"
  nameEn: string; // e.g. "Madhya Pradesh"
  code?: string; // e.g. "MP"
  slug: string;
  order?: number;
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface District {
  id: string;
  countryId: string;
  stateId: string;
  name: string; // e.g. "भोपाल"
  nameEn: string; // e.g. "Bhopal"
  slug: string;
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface Taluka {
  id: string;
  countryId: string;
  stateId: string;
  districtId: string;
  name: string; // e.g. "हुजूर"
  nameEn: string; // e.g. "Huzur"
  slug: string;
  type?: 'taluka' | 'tehsil' | 'block' | 'mandal';
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface City {
  id: string;
  countryId: string;
  stateId: string;
  districtId: string;
  talukaId?: string | null;
  name: string;
  nameEn: string;
  pincode?: string;
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface Village {
  id: string;
  countryId: string;
  stateId: string;
  districtId: string;
  talukaId: string;
  name: string;
  nameEn: string;
  pincode?: string;
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

// --------------------------------------------------------------------------
// Create / Update Inputs
// --------------------------------------------------------------------------

export interface CreateCountryInput {
  name: string;
  nameEn: string;
  code: string;
  currency?: string;
  phoneCode?: string;
  isActive?: boolean;
}

export interface UpdateCountryInput {
  name?: string;
  nameEn?: string;
  code?: string;
  currency?: string;
  phoneCode?: string;
  isActive?: boolean;
}

export interface CreateStateInput {
  countryId: string;
  name: string;
  nameEn: string;
  code?: string;
  slug?: string;
  order?: number;
  isActive?: boolean;
}

export interface UpdateStateInput {
  countryId?: string;
  name?: string;
  nameEn?: string;
  code?: string;
  slug?: string;
  order?: number;
  isActive?: boolean;
}

export interface CreateDistrictInput {
  countryId: string;
  stateId: string;
  name: string;
  nameEn: string;
  slug?: string;
  isActive?: boolean;
}

export interface UpdateDistrictInput {
  name?: string;
  nameEn?: string;
  slug?: string;
  isActive?: boolean;
}

export interface CreateTalukaInput {
  countryId: string;
  stateId: string;
  districtId: string;
  name: string;
  nameEn: string;
  slug?: string;
  type?: 'taluka' | 'tehsil' | 'block' | 'mandal';
  isActive?: boolean;
}

export interface UpdateTalukaInput {
  name?: string;
  nameEn?: string;
  slug?: string;
  type?: 'taluka' | 'tehsil' | 'block' | 'mandal';
  isActive?: boolean;
}

export interface CreateCityInput {
  countryId: string;
  stateId: string;
  districtId: string;
  talukaId?: string | null;
  name: string;
  nameEn: string;
  pincode?: string;
  isActive?: boolean;
}

export interface UpdateCityInput {
  talukaId?: string | null;
  name?: string;
  nameEn?: string;
  pincode?: string;
  isActive?: boolean;
}

export interface CreateVillageInput {
  countryId: string;
  stateId: string;
  districtId: string;
  talukaId: string;
  name: string;
  nameEn: string;
  pincode?: string;
  isActive?: boolean;
}

export interface UpdateVillageInput {
  name?: string;
  nameEn?: string;
  pincode?: string;
  isActive?: boolean;
}

export interface ResolvedLocationHierarchy {
  country?: Country | null;
  state?: State | null;
  district?: District | null;
  taluka?: Taluka | null;
  city?: City | null;
  village?: Village | null;
  fullLocationPath: string;
}
