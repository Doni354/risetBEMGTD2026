'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { useAuth } from '@/hooks/useAuth';
import { LetterFormField, LetterService } from '@/lib/types';
import {
  Loader2,
  FileSignature,
  CheckCircle2,
  Copy,
  Check,
  Smartphone,
  Download,
  Upload,
  FileText,
  ExternalLink,
  Trash2,
  RefreshCw,
  LogOut,
  AlertCircle,
  ArrowRight,
  Info,
} from 'lucide-react';

interface UploadedAttachment {
  fieldId: string;
  label: string;
  name: string;
  url: string;
  publicId?: string;
  fileType: string;
  size?: number;
}

interface SubmittedResult {
  id: string;
  trackingCode: string;
  submittedEmail: string;
}

interface LetterRequestFormProps {
  service: LetterService;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function LetterRequestForm({ service }: LetterRequestFormProps) {
  const { user, loading: authLoading, idToken, logout } = useAuth();

  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Standard applicant fields
  const [applicantName, setApplicantName] = useState('');
  const [applicantNik, setApplicantNik] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantAddress, setApplicantAddress] = useState('');

  // Dynamic form fields
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<
    Record<string, UploadedAttachment>
  >({});
  const [uploadingFields, setUploadingFields] = useState<
    Record<string, boolean>
  >({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] =
    useState<SubmittedResult | null>(null);
  const [copied, setCopied] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const successRef = useRef<HTMLDivElement | null>(null);

  // Pre-fill applicant name from Google account when first signing in
  useEffect(() => {
    if (user?.displayName && !applicantName) {
      setApplicantName(user.displayName);
    }
  }, [user, applicantName]);

  const handleGoogleSignIn = async () => {
    try {
      setSigningIn(true);
      setAuthError(null);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      if (firebaseErr?.code === 'auth/popup-closed-by-user') return;
      console.error('Google Sign-In error:', err);
      setAuthError(
        firebaseErr?.message || 'Gagal masuk dengan Google. Silakan coba lagi.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleFieldChange = (fieldId: string, value: string) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleFileUpload = async (field: LetterFormField, file: File) => {
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[field.id];
      return next;
    });

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadErrors((prev) => ({
        ...prev,
        [field.id]: 'Ukuran file maksimal 10 MB.',
      }));
      return;
    }

    try {
      setUploadingFields((prev) => ({ ...prev, [field.id]: true }));
      const token = (await user?.getIdToken()) || idToken;
      if (!token) {
        throw new Error('Sesi login tidak ditemukan. Silakan masuk kembali.');
      }

      const body = new FormData();
      body.append('file', file);
      body.append('purpose', 'attachment');

      const res = await fetch('/api/upload/document', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Gagal mengunggah berkas.');
      }

      setAttachments((prev) => ({
        ...prev,
        [field.id]: {
          fieldId: field.id,
          label: field.label,
          name: data.name || file.name,
          url: data.url,
          publicId: data.publicId,
          fileType: data.fileType || file.type || 'document',
          size: data.size ?? file.size,
        },
      }));
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal mengunggah berkas.';
      setUploadErrors((prev) => ({ ...prev, [field.id]: message }));
    } finally {
      setUploadingFields((prev) => ({ ...prev, [field.id]: false }));
      if (fileInputRefs.current[field.id]) {
        fileInputRefs.current[field.id]!.value = '';
      }
    }
  };

  const handleRemoveAttachment = (fieldId: string) => {
    setAttachments((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!user) {
      setSubmitError('Silakan masuk dengan akun Google terlebih dahulu.');
      return;
    }

    // Check if any upload is still in progress
    if (Object.values(uploadingFields).some(Boolean)) {
      setSubmitError('Tunggu hingga semua proses unggah berkas selesai.');
      return;
    }

    // Validate standard fields
    const cleanName = applicantName.trim();
    const cleanNik = applicantNik.replace(/\D/g, '');
    const cleanPhone = applicantPhone.trim();
    const cleanAddress = applicantAddress.trim();

    if (!cleanName) {
      setSubmitError('Nama lengkap wajib diisi.');
      return;
    }
    if (cleanNik.length !== 16) {
      setSubmitError('NIK harus terdiri dari tepat 16 digit angka.');
      return;
    }
    if (!cleanPhone || cleanPhone.length < 9) {
      setSubmitError('Nomor WhatsApp aktif wajib diisi dengan benar.');
      return;
    }
    if (!cleanAddress) {
      setSubmitError('Alamat / Dusun wajib diisi.');
      return;
    }

    // Validate dynamic required fields
    const fields = service.formFields || [];
    for (const field of fields) {
      if (!field.required) continue;
      if (field.type === 'file') {
        if (!attachments[field.id]) {
          setSubmitError(`Berkas "${field.label}" wajib diunggah.`);
          return;
        }
      } else {
        if (!formData[field.id]?.trim()) {
          setSubmitError(`Kolom "${field.label}" wajib diisi.`);
          return;
        }
      }
    }

    try {
      setSubmitting(true);
      const token = (await user.getIdToken()) || idToken;
      if (!token) {
        throw new Error('Sesi login kedaluwarsa. Silakan login kembali.');
      }

      const cleanFormData: Record<string, string> = {};
      for (const field of fields) {
        if (field.type !== 'file') {
          cleanFormData[field.id] = (formData[field.id] || '').trim();
        }
      }

      const res = await fetch('/api/letter-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serviceId: service.id,
          applicantName: cleanName,
          applicantNik: cleanNik,
          applicantPhone: cleanPhone,
          applicantAddress: cleanAddress,
          formData: cleanFormData,
          attachments: Object.values(attachments),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || data.message || 'Gagal mengirim pengajuan surat.'
        );
      }

      setSubmittedResult({
        id: data.id,
        trackingCode: data.trackingCode || data.request?.trackingCode || data.id,
        submittedEmail: user.email || '',
      });

      setTimeout(() => {
        successRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 100);
    } catch (err: unknown) {
      console.error('Submit letter request error:', err);
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat mengirim pengajuan.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!submittedResult?.trackingCode) return;
    try {
      await navigator.clipboard.writeText(submittedResult.trackingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback if clipboard API blocked
    }
  };

  const handleResetForm = () => {
    setSubmittedResult(null);
    setSubmitError(null);
    setApplicantNik('');
    setApplicantPhone('');
    setApplicantAddress('');
    setFormData({});
    setAttachments({});
    setUploadErrors({});
  };

  // ── Loading Auth State ──
  if (authLoading) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-lg flex flex-col items-center justify-center min-h-[260px]">
        <Loader2 className="w-8 h-8 text-[#1B4332] animate-spin mb-3" />
        <p className="text-sm text-gray-500">Memeriksa sesi akun Anda...</p>
      </div>
    );
  }

  // ── Celebratory Success State ──
  if (submittedResult) {
    return (
      <div
        ref={successRef}
        className="bg-white rounded-3xl overflow-hidden border-2 border-emerald-200 shadow-xl scroll-mt-24"
      >
        {/* Top Celebratory Banner */}
        <div className="bg-gradient-to-br from-[#1B4332] to-[#0D2B1D] p-6 sm:p-8 text-center text-white relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-44 h-44 bg-[#C9A84C]/20 rounded-full blur-2xl pointer-events-none" />
          <div className="w-16 h-16 rounded-2xl bg-[#C9A84C]/20 border border-[#C9A84C]/40 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9 text-[#C9A84C]" />
          </div>
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-200 text-xs font-bold uppercase tracking-wider mb-2">
            Pengajuan Diterima
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Pengajuan Surat Berhasil!
          </h2>
          <p className="text-white/75 text-sm mt-2">
            Permohonan <strong>{service.title}</strong> Anda telah masuk ke
            sistem pelayanan Desa Dlemer.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Tracking Code Box */}
          <div className="rounded-2xl bg-[#FAFAF8] border-2 border-dashed border-[#C9A84C]/60 p-5 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-2">
              Kode Pelacakan Surat Anda
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <code className="font-mono text-2xl sm:text-3xl font-extrabold tracking-wider text-[#1B4332] bg-white px-4 py-2 rounded-xl border border-gray-200 shadow-xs select-all">
                {submittedResult.trackingCode}
              </code>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B4332] text-white text-xs font-bold hover:bg-[#2D6A4F] transition shadow-xs"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#C9A84C]" />
                    Tersalin!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Salin Kode
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mobile App Tracking Instructions (CRITICAL) */}
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1B4332] text-[#C9A84C] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#1B4332] text-base">
                  Pantau Status &amp; Unduh Surat Digital di Aplikasi Mobile
                </h3>
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed mt-1">
                  Buka <strong>Aplikasi Mobile Desa Dlemer</strong> dan{' '}
                  <strong>login menggunakan akun Google yang sama persis</strong>
                  {submittedResult.submittedEmail ? (
                    <>
                      {' '}
                      (
                      <span className="font-semibold text-[#1B4332] break-all">
                        {submittedResult.submittedEmail}
                      </span>
                      )
                    </>
                  ) : null}{' '}
                  untuk memantau progres verifikasi dan mengunduh surat
                  bertanda tangan digital saat selesai.
                </p>
              </div>
            </div>

            {/* Status Flow Indicator */}
            <div className="flex items-center justify-between gap-2 bg-white rounded-xl p-3 border border-emerald-100 text-[11px] sm:text-xs font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                Menunggu
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                Diproses
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                Selesai
              </span>
            </div>

            <Link
              href="/app"
              className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-xl bg-[#C9A84C] text-[#1B4332] font-extrabold text-sm hover:bg-[#FFE599] transition shadow-md hover:shadow-lg"
            >
              <Download className="w-4 h-4" />
              Belum Punya Aplikasi? Unduh APK Desa Dlemer
            </Link>
          </div>

          {/* Secondary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={handleResetForm}
              className="w-full py-3 px-4 rounded-xl border border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition"
            >
              Ajukan Surat Lagi
            </button>
            <Link
              href="/surat"
              className="w-full py-3 px-4 rounded-xl bg-[#1B4332]/8 text-[#1B4332] font-semibold text-sm hover:bg-[#1B4332]/15 transition text-center"
            >
              Daftar Layanan Surat
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Unauthenticated State (Inline Google Sign-In) ──
  if (!user) {
    return (
      <div className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-lg">
        <div className="bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] p-6 text-white">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <FileSignature className="w-5 h-5 text-[#C9A84C]" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C9A84C]">
                Formulir Online
              </span>
              <h2 className="font-display font-bold text-xl text-white">
                Ajukan Surat Secara Online
              </h2>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <p className="text-sm text-gray-600 leading-relaxed">
            Masuk dengan akun Google Anda untuk mengisi formulir{' '}
            <strong>{service.title}</strong> secara online. Akun Google yang
            sama akan terhubung dengan{' '}
            <strong>Aplikasi Mobile Desa Dlemer</strong> untuk memantau status
            dan mengunduh surat digital Anda.
          </p>

          {authError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-2xl border-2 border-[#1B4332]/20 bg-white text-gray-800 font-bold text-sm hover:bg-[#FAFAF8] hover:border-[#1B4332] transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {signingIn ? (
              <Loader2 className="w-5 h-5 text-[#1B4332] animate-spin" />
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            <span>
              {signingIn
                ? 'Menghubungkan ke Google...'
                : 'Masuk dengan Google untuk Mengajukan Surat'}
            </span>
          </button>

          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FAFAF8] border border-gray-200/70 text-xs text-gray-600">
            <Info className="w-4 h-4 text-[#C9A84C] shrink-0 mt-0.5" />
            <span>
              <strong>Catatan:</strong>{' '}Anda tetap berada di halaman ini setelah
              masuk. Jika hanya ingin mengunduh &amp; mencetak format surat,
              Anda tidak perlu login.
            </span>
          </div>
        </div>
      </div>
    );
  }

  // ── Authenticated Request Form ──
  const dynamicFields = service.formFields || [];
  const isAnyUploading = Object.values(uploadingFields).some(Boolean);

  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-lg">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <FileSignature className="w-5 h-5 text-[#C9A84C]" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C9A84C]">
              Formulir Pengajuan Online
            </span>
            <h2 className="font-display font-bold text-xl text-white">
              Isi Data Permohonan
            </h2>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Signed-in Google Account Bar */}
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAFAF8] border border-gray-200/80">
          <div className="flex items-center gap-3 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Akun Google'}
                className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#1B4332] text-[#C9A84C] font-bold text-sm flex items-center justify-center shrink-0">
                {(user.displayName || user.email || 'W')[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-gray-900 truncate">
                {user.displayName || 'Warga Desa Dlemer'}
              </p>
              <p className="text-[11px] text-gray-500 truncate">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            title="Ganti Akun / Keluar"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 hover:text-red-600 hover:bg-red-50 border border-gray-200 transition shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Ganti Akun</span>
          </button>
        </div>

        {submitError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Standard Applicant Inputs */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B4332] pb-2 border-b border-gray-100">
              Data Pemohon
            </h3>

            <div>
              <label
                htmlFor="applicantName"
                className="block text-xs font-bold text-gray-700 mb-1.5"
              >
                Nama Lengkap <span className="text-red-500">*</span>
              </label>
              <input
                id="applicantName"
                type="text"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder="Sesuai KTP"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition"
              />
            </div>

            <div>
              <label
                htmlFor="applicantNik"
                className="block text-xs font-bold text-gray-700 mb-1.5"
              >
                NIK (16 Digit) <span className="text-red-500">*</span>
              </label>
              <input
                id="applicantNik"
                type="text"
                inputMode="numeric"
                required
                maxLength={16}
                value={applicantNik}
                onChange={(e) =>
                  setApplicantNik(e.target.value.replace(/\D/g, '').slice(0, 16))
                }
                placeholder="3526xxxxxxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-mono text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition"
              />
              <p className="text-[11px] text-gray-400 mt-1">
                {applicantNik.length}/16 digit angka sesuai KTP
              </p>
            </div>

            <div>
              <label
                htmlFor="applicantPhone"
                className="block text-xs font-bold text-gray-700 mb-1.5"
              >
                No. WhatsApp <span className="text-red-500">*</span>
              </label>
              <input
                id="applicantPhone"
                type="tel"
                required
                value={applicantPhone}
                onChange={(e) => setApplicantPhone(e.target.value)}
                placeholder="081234567890"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition"
              />
            </div>

            <div>
              <label
                htmlFor="applicantAddress"
                className="block text-xs font-bold text-gray-700 mb-1.5"
              >
                Alamat / Dusun <span className="text-red-500">*</span>
              </label>
              <textarea
                id="applicantAddress"
                required
                rows={2}
                value={applicantAddress}
                onChange={(e) => setApplicantAddress(e.target.value)}
                placeholder="Contoh: Dusun Dlemer Timur, RT 02 / RW 01, Desa Dlemer"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition resize-y"
              />
            </div>
          </div>

          {/* Dynamic Fields */}
          {dynamicFields.length > 0 && (
            <div className="space-y-4 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B4332] pb-2 border-b border-gray-100">
                Informasi &amp; Berkas Tambahan
              </h3>

              {dynamicFields.map((field) => {
                const value = formData[field.id] || '';
                const uploaded = attachments[field.id];
                const isUploading = !!uploadingFields[field.id];
                const uploadError = uploadErrors[field.id];

                return (
                  <div key={field.id}>
                    <label
                      htmlFor={`field-${field.id}`}
                      className="block text-xs font-bold text-gray-700 mb-1.5"
                    >
                      {field.label}{' '}
                      {field.required && <span className="text-red-500">*</span>}
                    </label>

                    {field.type === 'text' && (
                      <input
                        id={`field-${field.id}`}
                        type="text"
                        required={field.required}
                        value={value}
                        onChange={(e) =>
                          handleFieldChange(field.id, e.target.value)
                        }
                        placeholder={field.placeholder || ''}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition"
                      />
                    )}

                    {field.type === 'textarea' && (
                      <textarea
                        id={`field-${field.id}`}
                        rows={3}
                        required={field.required}
                        value={value}
                        onChange={(e) =>
                          handleFieldChange(field.id, e.target.value)
                        }
                        placeholder={field.placeholder || ''}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition resize-y"
                      />
                    )}

                    {field.type === 'number' && (
                      <input
                        id={`field-${field.id}`}
                        type="number"
                        required={field.required}
                        value={value}
                        onChange={(e) =>
                          handleFieldChange(field.id, e.target.value)
                        }
                        placeholder={field.placeholder || ''}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition"
                      />
                    )}

                    {field.type === 'date' && (
                      <input
                        id={`field-${field.id}`}
                        type="date"
                        required={field.required}
                        value={value}
                        onChange={(e) =>
                          handleFieldChange(field.id, e.target.value)
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition"
                      />
                    )}

                    {field.type === 'select' && (
                      <select
                        id={`field-${field.id}`}
                        required={field.required}
                        value={value}
                        onChange={(e) =>
                          handleFieldChange(field.id, e.target.value)
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition"
                      >
                        <option value="">
                          {field.placeholder || '-- Pilih opsi --'}
                        </option>
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}

                    {field.type === 'file' && (
                      <div className="space-y-2">
                        <input
                          ref={(el) => {
                            fileInputRefs.current[field.id] = el;
                          }}
                          id={`field-${field.id}`}
                          type="file"
                          accept=".pdf,.doc,.docx,image/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFileUpload(field, f);
                          }}
                          className="hidden"
                        />

                        {isUploading ? (
                          <div className="flex items-center gap-3 p-4 rounded-xl border border-[#1B4332]/20 bg-[#1B4332]/5 text-sm text-[#1B4332]">
                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                            <span className="font-medium">
                              Mengunggah berkas...
                            </span>
                          </div>
                        ) : uploaded ? (
                          <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-2.5">
                            <div className="flex items-start gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-gray-900 truncate">
                                  {uploaded.name}
                                </p>
                                <p className="text-[11px] text-emerald-700">
                                  Berhasil diunggah
                                  {uploaded.size
                                    ? ` · ${formatFileSize(uploaded.size)}`
                                    : ''}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <a
                                href={uploaded.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-semibold text-[#1B4332] hover:bg-gray-50 transition"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Lihat Berkas
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  fileInputRefs.current[field.id]?.click()
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 transition"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Ganti
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveAttachment(field.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-red-200 text-[11px] font-semibold text-red-600 hover:bg-red-50 transition"
                              >
                                <Trash2 className="w-3 h-3" />
                                Hapus
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              fileInputRefs.current[field.id]?.click()
                            }
                            className="w-full flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-gray-200 hover:border-[#1B4332]/40 bg-[#FAFAF8] hover:bg-[#1B4332]/5 transition text-center cursor-pointer"
                          >
                            <Upload className="w-5 h-5 text-[#1B4332]" />
                            <span className="text-xs font-bold text-gray-700">
                              Pilih Berkas untuk Diunggah
                            </span>
                            <span className="text-[11px] text-gray-400">
                              PDF, DOC/DOCX, atau Gambar (maks. 10 MB)
                            </span>
                          </button>
                        )}

                        {uploadError && (
                          <p className="text-xs text-red-600 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{uploadError}</span>
                          </p>
                        )}
                      </div>
                    )}

                    {field.helperText && (
                      <p className="text-[11px] text-gray-400 mt-1">
                        {field.helperText}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || isAnyUploading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#1B4332] text-white font-bold text-sm hover:bg-[#2D6A4F] transition shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Mengirim Pengajuan...
                </>
              ) : (
                <>
                  <FileSignature className="w-4 h-4 text-[#C9A84C]" />
                  Kirim Pengajuan Surat
                </>
              )}
            </button>
            <p className="text-[11px] text-gray-400 text-center mt-2.5 leading-relaxed">
              Dengan mengirim formulir ini, Anda menyatakan data yang diisikan
              adalah benar dan dapat dipertanggungjawabkan.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
