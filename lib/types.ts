/**
 * TypeScript interfaces untuk seluruh data model aplikasi.
 * Digunakan di frontend (React) dan backend (API routes).
 */

/** Profil Desa - dokumen tunggal di Firestore (collection: village_profile, doc: main-village) */
export interface VillageProfile {
  id: string;
  villageName: string;
  description: string;
  location: string;
  imageUrl?: string;
  contactEmail: string;
  contactPhone: string;
  visionMission?: string;
  demographics?: {
    population?: number;
    households?: number;
    area?: string;
  };
  highlights?: VillageHighlight[];
  socialMedia?: {
    instagram?: string;
    facebook?: string;
    whatsapp?: string;
  };
  updatedAt: number;
  createdAt: number;
}

/** Potensi unggulan desa */
export interface VillageHighlight {
  icon: string;
  title: string;
  description: string;
}

/** Produk marketplace - collection: products */
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  images?: string[]; // Array of image URLs
  category: string;
  stock: number;
  whatsappLink: string;
  approved: boolean;
  createdBy: string;
  approvedBy?: string;
  approvedAt?: number;
  createdAt: number;
  updatedAt: number;
}

/** Acara/Event warga desa - collection: events */
export interface VillageEvent {
  id: string;
  title: string;
  description: string;
  location: string;
  date: number; // unix timestamp
  endDate?: number | null;
  organizer: string; // nama penyelenggara
  category: EventCategory;
  imageUrl?: string;
  images?: string[]; // Array of image URLs
  approved: boolean;
  createdBy: string; // uid admin or 'warga:{phone}'
  approvedBy?: string;
  approvedAt?: number;
  createdAt: number;
  updatedAt: number;
}

/** Helper utility to extract all images from an item safely */
export function getItemImages(item?: { images?: string[]; imageUrl?: string } | null): string[] {
  if (!item) return [];
  if (Array.isArray(item.images) && item.images.length > 0) {
    return item.images.filter((img): img is string => typeof img === 'string' && img.trim().length > 0);
  }
  if (item.imageUrl && typeof item.imageUrl === 'string' && item.imageUrl.trim().length > 0) {
    return [item.imageUrl.trim()];
  }
  return [];
}

export type EventCategory =
  | 'Keagamaan'
  | 'Olahraga'
  | 'Kebudayaan'
  | 'Pendidikan'
  | 'Sosial'
  | 'Pemerintahan'
  | 'Lainnya';

export type UserRole = 'superadmin' | 'admin' | 'moderator' | 'user';

/** Admin user - collection: admin_users */
export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: number;
  lastLogin?: number;
  photoURL?: string;
}

/** Kategori layanan surat desa */
export type LetterCategory =
  | 'Kependudukan'
  | 'Sosial'
  | 'Usaha'
  | 'Pertanahan'
  | 'Nikah & Keluarga'
  | 'Umum'
  | 'Lainnya';

/** Tipe field formulir pengajuan surat */
export type LetterFieldType = 'text' | 'textarea' | 'number' | 'date' | 'select' | 'file';

/** Definisi field formulir dinamis untuk layanan surat */
export interface LetterFormField {
  id: string;
  label: string;
  type: LetterFieldType;
  required: boolean;
  placeholder?: string;
  helperText?: string;
  options?: string[];
}

/** Lampiran dokumen (template layanan atau hasil surat) */
export interface LetterAttachment {
  name: string;
  url: string;
  publicId?: string;
  fileType: string;
  size?: number;
}

/** Langkah prosedur pengurusan surat */
export interface LetterStep {
  title: string;
  description: string;
}

/** Layanan surat desa - collection: letter_services */
export interface LetterService {
  id: string;
  title: string;
  slug: string;
  category: LetterCategory;
  description: string;
  estimatedTime: string;
  fee: string;
  requirements: string[];
  steps: LetterStep[];
  templates: LetterAttachment[];
  formFields: LetterFormField[];
  allowOnlineRequest: boolean;
  isActive: boolean;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

/** Status pengajuan surat */
export type LetterRequestStatus = 'pending' | 'processing' | 'completed' | 'rejected';

/** Metode penyelesaian pengajuan surat */
export type LetterCompletionType = 'pickup' | 'digital' | 'both';

/** Lampiran berkas yang diunggah pemohon */
export interface LetterRequestAttachment {
  fieldId: string;
  label: string;
  name: string;
  url: string;
  publicId?: string;
  fileType: string;
  size?: number;
}

/** Pengajuan surat warga - collection: letter_requests */
export interface LetterRequest {
  id: string;
  trackingCode: string;
  serviceId: string;
  serviceTitle: string;
  serviceCategory: LetterCategory;
  userId: string;
  userEmail: string;
  userName: string;
  userPhotoURL?: string;
  applicantName: string;
  applicantNik: string;
  applicantPhone: string;
  applicantAddress: string;
  formData: Record<string, string>;
  attachments: LetterRequestAttachment[];
  status: LetterRequestStatus;
  adminNote?: string;
  completionType?: LetterCompletionType;
  resultFile?: LetterAttachment | null;
  processedBy?: string;
  processedAt?: number;
  createdAt: number;
  updatedAt: number;
}
