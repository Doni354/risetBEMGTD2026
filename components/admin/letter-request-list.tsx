'use client';

import { useState, useMemo, useRef } from 'react';
import {
  LetterRequest,
  LetterRequestStatus,
  LetterCompletionType,
  LetterAttachment,
  LetterService,
} from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Search,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  FileText,
  User,
  Phone,
  MapPin,
  CreditCard,
  ExternalLink,
  Upload,
  Trash2,
  X,
  MessageCircle,
  Paperclip,
  Building2,
  FileCheck2,
  Layers,
  AlertCircle,
  Mail,
  Calendar,
} from 'lucide-react';

interface LetterRequestListProps {
  requests: LetterRequest[];
  services?: LetterService[];
  idToken: string | null;
  onUpdated: (request: LetterRequest) => void;
  onDeleted: (id: string) => void;
}

const STATUS_META: Record<
  LetterRequestStatus,
  {
    label: string;
    badgeClass: string;
    activeTabClass: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  pending: {
    label: 'Menunggu',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    activeTabClass: 'bg-amber-500 text-white',
    icon: Clock,
  },
  processing: {
    label: 'Diproses',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    activeTabClass: 'bg-blue-600 text-white',
    icon: Loader2,
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    activeTabClass: 'bg-[#1B4332] text-white',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Ditolak',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    activeTabClass: 'bg-red-600 text-white',
    icon: XCircle,
  },
};

const COMPLETION_OPTIONS: {
  value: LetterCompletionType;
  title: string;
  description: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    value: 'pickup',
    title: 'Siap Diambil di Balai Desa',
    description: 'Warga mengambil dokumen fisik langsung di kantor Balai Desa.',
    icon: Building2,
  },
  {
    value: 'digital',
    title: 'Upload Surat Digital Bertanda Tangan (PDF)',
    description: 'Warga mengunduh surat digital resmi langsung dari aplikasi/web.',
    icon: FileCheck2,
  },
  {
    value: 'both',
    title: 'Keduanya (Upload PDF + Bisa Diambil Fisik)',
    description: 'Surat digital tersedia untuk diunduh dan versi cetak siap diambil di Balai Desa.',
    icon: Layers,
  },
];

function normalizeWhatsAppUrl(phone: string, trackingCode: string, serviceTitle: string): string {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  let normalized = digits;
  if (digits.startsWith('0')) {
    normalized = '62' + digits.slice(1);
  } else if (digits.startsWith('8')) {
    normalized = '62' + digits;
  }
  const text = encodeURIComponent(
    `Halo, terkait pengajuan ${serviceTitle} (${trackingCode}) di Pemerintah Desa Dlemer:`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

function formatDateTime(ts?: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function LetterRequestList({
  requests,
  services = [],
  idToken,
  onUpdated,
  onDeleted,
}: LetterRequestListProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LetterRequestStatus>('all');
  const [selected, setSelected] = useState<LetterRequest | null>(null);

  // Admin Processing Panel state
  const [editStatus, setEditStatus] = useState<LetterRequestStatus>('pending');
  const [editNote, setEditNote] = useState('');
  const [editCompletionType, setEditCompletionType] =
    useState<LetterCompletionType>('pickup');
  const [editResultFile, setEditResultFile] = useState<LetterAttachment | null>(
    null
  );
  const [uploadingResult, setUploadingResult] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelSuccess, setPanelSuccess] = useState<string | null>(null);

  const resultFileInputRef = useRef<HTMLInputElement>(null);

  const openDetail = (req: LetterRequest) => {
    setSelected(req);
    setEditStatus(req.status);
    setEditNote(req.adminNote || '');
    setEditCompletionType(req.completionType || 'pickup');
    setEditResultFile(req.resultFile || null);
    setPanelError(null);
    setPanelSuccess(null);
  };

  const closeDetail = () => {
    if (saving || deleting) return;
    setSelected(null);
  };

  const counts = useMemo(() => {
    const c = { all: requests.length, pending: 0, processing: 0, completed: 0, rejected: 0 };
    requests.forEach((r) => {
      if (r.status in c) c[r.status] += 1;
    });
    return c;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.applicantName.toLowerCase().includes(q) ||
        r.applicantNik.toLowerCase().includes(q) ||
        r.trackingCode.toLowerCase().includes(q) ||
        r.serviceTitle.toLowerCase().includes(q) ||
        (r.userName && r.userName.toLowerCase().includes(q)) ||
        (r.userEmail && r.userEmail.toLowerCase().includes(q))
      );
    });
  }, [requests, search, statusFilter]);

  const handleUploadResultFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!idToken) {
      setPanelError('Autentikasi diperlukan untuk mengunggah file');
      return;
    }

    try {
      setUploadingResult(true);
      setPanelError(null);

      const fd = new FormData();
      fd.append('file', file);
      fd.append('purpose', 'result');

      const res = await fetch('/api/upload/document', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah file surat hasil');
      }

      setEditResultFile({
        name: data.name || file.name,
        url: data.url,
        publicId: data.publicId,
        fileType: data.fileType || file.type || 'application/pdf',
        size: data.size ?? file.size,
      });
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'Gagal mengunggah dokumen'
      );
    } finally {
      setUploadingResult(false);
      if (resultFileInputRef.current) resultFileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!selected || !idToken) return;

    const needsDigitalFile =
      editStatus === 'completed' &&
      (editCompletionType === 'digital' || editCompletionType === 'both');

    if (needsDigitalFile && !editResultFile) {
      setPanelError(
        'Harap unggah file surat digital (PDF/gambar) terlebih dahulu sebelum menyimpan status Selesai.'
      );
      return;
    }

    try {
      setSaving(true);
      setPanelError(null);
      setPanelSuccess(null);

      const payload: {
        status: LetterRequestStatus;
        adminNote: string;
        completionType?: LetterCompletionType;
        resultFile?: LetterAttachment | null;
      } = {
        status: editStatus,
        adminNote: editNote.trim(),
      };

      if (editStatus === 'completed') {
        payload.completionType = editCompletionType;
        payload.resultFile = needsDigitalFile ? editResultFile : null;
      } else {
        payload.resultFile = null;
      }

      const res = await fetch(`/api/letter-requests/${selected.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui pengajuan surat');
      }

      const updated: LetterRequest = data.request || {
        ...selected,
        ...payload,
        updatedAt: Date.now(),
      };

      setSelected(updated);
      onUpdated(updated);
      setPanelSuccess('Perubahan status & catatan berhasil disimpan!');
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected || !idToken) return;
    if (
      !confirm(
        `Hapus permanen pengajuan ${selected.trackingCode} atas nama "${selected.applicantName}"?`
      )
    ) {
      return;
    }

    try {
      setDeleting(true);
      setPanelError(null);

      const res = await fetch(`/api/letter-requests/${selected.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghapus pengajuan surat');
      }

      const deletedId = selected.id;
      setSelected(null);
      onDeleted(deletedId);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus'
      );
    } finally {
      setDeleting(false);
    }
  };

  const formDataEntries = selected
    ? Object.entries(selected.formData || {}).filter(
        ([, val]) => val !== undefined && val !== null && String(val).trim() !== ''
      )
    : [];

  const fieldLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    if (!selected) return map;
    const svc = services.find((s) => s.id === selected.serviceId);
    svc?.formFields?.forEach((f) => {
      map[f.id] = f.label;
    });
    return map;
  }, [selected, services]);

  return (
    <div className="space-y-4">
      {/* Search + Status Filter */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari berdasarkan Nama pemohon, NIK, Kode Tracking, atau Jenis Surat..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition bg-gray-50/50 focus:bg-white"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'pending', label: 'Menunggu' },
              { id: 'processing', label: 'Diproses' },
              { id: 'completed', label: 'Selesai' },
              { id: 'rejected', label: 'Ditolak' },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            const count = counts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? tab.id === 'all'
                      ? 'bg-[#1B4332] text-white shadow-xs'
                      : STATUS_META[tab.id].activeTabClass
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200/70'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-gray-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Request List */}
      {filteredRequests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6 text-gray-300" />
          </div>
          <p className="text-sm font-medium text-gray-600">
            {requests.length === 0
              ? 'Belum ada pengajuan surat masuk'
              : 'Tidak ada pengajuan yang cocok dengan filter'}
          </p>
          <p className="text-xs text-gray-400">
            Pengajuan surat dari warga akan muncul secara otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredRequests.map((req) => {
            const meta = STATUS_META[req.status] || STATUS_META.pending;
            const StatusIcon = meta.icon;
            const attachmentCount = req.attachments?.length || 0;

            return (
              <div
                key={req.id}
                onClick={() => openDetail(req)}
                className="bg-white border border-gray-100 hover:border-[#1B4332]/30 rounded-2xl p-4 cursor-pointer hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center gap-3.5"
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#1B4332]/8 text-[#1B4332] flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-[#C9A84C]/15 text-[#8A6D1B] border border-[#C9A84C]/30">
                        {req.trackingCode}
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
                        {req.serviceCategory}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border inline-flex items-center gap-1 ${meta.badgeClass}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {meta.label}
                      </span>
                    </div>

                    <h4 className="font-semibold text-gray-900 text-sm mt-1 truncate">
                      {req.serviceTitle}
                    </h4>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 mt-1">
                      <span className="inline-flex items-center gap-1 font-medium text-gray-700">
                        <User className="w-3 h-3 text-gray-400" />
                        {req.applicantName}
                      </span>
                      <span className="font-mono text-[11px] text-gray-400">
                        NIK: {req.applicantNik}
                      </span>
                      <span className="inline-flex items-center gap-1 text-gray-400">
                        <Calendar className="w-3 h-3" />
                        {formatDateTime(req.createdAt)}
                      </span>
                      {attachmentCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#1B4332] font-medium">
                          <Paperclip className="w-3 h-3" />
                          {attachmentCount} Berkas
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 flex-shrink-0">
                  {req.status === 'completed' && req.completionType && (
                    <span className="text-[11px] font-medium px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700">
                      {req.completionType === 'pickup'
                        ? 'Ambil di Balai'
                        : req.completionType === 'digital'
                        ? 'Surat Digital'
                        : 'Digital + Fisik'}
                    </span>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-xl text-xs h-8 border-[#1B4332]/25 text-[#1B4332] hover:bg-[#1B4332] hover:text-white"
                  >
                    Proses / Detail
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail & Processing Drawer Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
          onClick={closeDetail}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-2xl h-full overflow-y-auto shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
          >
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#C9A84C]/15 text-[#8A6D1B] border border-[#C9A84C]/30">
                    {selected.trackingCode}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                      STATUS_META[selected.status].badgeClass
                    }`}
                  >
                    {STATUS_META[selected.status].label}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mt-1.5 leading-snug">
                  {selected.serviceTitle}
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Diajukan pada {formatDateTime(selected.createdAt)} · Kategori:{' '}
                  {selected.serviceCategory}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-6 space-y-6 flex-1">
              {/* Google Account Info */}
              <div className="bg-gray-50/80 border border-gray-100 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#1B4332]/15 text-[#1B4332] flex items-center justify-center font-bold text-sm overflow-hidden flex-shrink-0">
                  {selected.userPhotoURL ? (
                    <img
                      src={selected.userPhotoURL}
                      alt={selected.userName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>
                      {(selected.userName || selected.userEmail || 'W')[0].toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                    Akun Warga Pengaju
                  </p>
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {selected.userName || 'Pengguna'}
                  </p>
                  <p className="text-xs text-gray-500 flex items-center gap-1 truncate">
                    <Mail className="w-3 h-3 flex-shrink-0" />
                    {selected.userEmail || '—'}
                  </p>
                </div>
              </div>

              {/* Applicant Info */}
              <div className="bg-white border border-gray-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Data Pemohon
                  </h4>
                  {selected.applicantPhone && (
                    <a
                      href={normalizeWhatsAppUrl(
                        selected.applicantPhone,
                        selected.trackingCode,
                        selected.serviceTitle
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Hubungi WhatsApp
                    </a>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <span className="text-[11px] text-gray-400 flex items-center gap-1">
                      <User className="w-3 h-3" /> Nama Lengkap
                    </span>
                    <p className="font-semibold text-gray-900 mt-0.5">
                      {selected.applicantName}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <span className="text-[11px] text-gray-400 flex items-center gap-1">
                      <CreditCard className="w-3 h-3" /> NIK
                    </span>
                    <p className="font-mono font-semibold text-gray-900 mt-0.5">
                      {selected.applicantNik}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <span className="text-[11px] text-gray-400 flex items-center gap-1">
                      <Phone className="w-3 h-3" /> No. WhatsApp
                    </span>
                    <p className="font-semibold text-gray-900 mt-0.5">
                      {selected.applicantPhone || '—'}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <span className="text-[11px] text-gray-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Alamat / Dusun
                    </span>
                    <p className="font-medium text-gray-900 mt-0.5">
                      {selected.applicantAddress || '—'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dynamic Form Answers */}
              <div className="bg-white border border-gray-200/80 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Jawaban Formulir Pengajuan
                </h4>
                {formDataEntries.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">
                    Tidak ada isian formulir tambahan.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {formDataEntries.map(([key, value]) => (
                      <div key={key} className="py-2.5 first:pt-0 last:pb-0">
                        <p className="text-xs font-medium text-gray-400">
                          {fieldLabelMap[key] || key}
                        </p>
                        <p className="text-sm text-gray-900 font-medium mt-0.5 whitespace-pre-wrap break-words">
                          {String(value)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Uploaded Attachments */}
              <div className="bg-white border border-gray-200/80 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5" />
                  Berkas Lampiran ({selected.attachments?.length || 0})
                </h4>
                {!selected.attachments || selected.attachments.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">
                    Tidak ada berkas yang diunggah oleh pemohon.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selected.attachments.map((att, idx) => {
                      const isImage = att.fileType?.startsWith('image/');
                      return (
                        <div
                          key={`${att.fieldId}-${idx}`}
                          className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl p-3"
                        >
                          {isImage ? (
                            <img
                              src={att.url}
                              alt={att.label || att.name}
                              className="w-12 h-12 rounded-lg object-cover border border-gray-200 flex-shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-[#1B4332]/10 text-[#1B4332] flex items-center justify-center flex-shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-gray-800 truncate">
                              {att.label || 'Berkas Persyaratan'}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {att.name}
                            </p>
                            <p className="text-[11px] text-gray-400">
                              {att.fileType}
                              {att.size ? ` · ${formatFileSize(att.size)}` : ''}
                            </p>
                          </div>
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] bg-white border border-gray-200 hover:border-[#1B4332] px-3 py-1.5 rounded-xl transition flex-shrink-0"
                          >
                            Buka <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Admin Processing Panel */}
              <div className="bg-gradient-to-b from-[#1B4332]/[0.03] to-white border-2 border-[#1B4332]/20 rounded-3xl p-5 space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-[#1B4332]">
                    Panel Pemrosesan Admin
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Perbarui status pengajuan, tambahkan catatan untuk warga, dan unggah surat hasil jika selesai.
                  </p>
                </div>

                {panelError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{panelError}</span>
                  </div>
                )}
                {panelSuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    <span>{panelSuccess}</span>
                  </div>
                )}

                {/* Status Selector */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">
                    Status Pengajuan
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      ['pending', 'processing', 'completed', 'rejected'] as const
                    ).map((st) => {
                      const meta = STATUS_META[st];
                      const Icon = meta.icon;
                      const active = editStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            setEditStatus(st);
                            setPanelError(null);
                            setPanelSuccess(null);
                          }}
                          className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                            active
                              ? `${meta.activeTabClass} border-transparent shadow-sm`
                              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Admin Note */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Catatan Admin untuk Warga{' '}
                    <span className="font-normal text-gray-400">
                      (Tampil di aplikasi mobile & pelacakan surat)
                    </span>
                  </label>
                  <textarea
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    rows={3}
                    placeholder="Contoh: Surat sudah selesai dan bisa diambil di loket Balai Desa hari Senin–Jumat pukul 08.00–14.00 WIB, atau jelaskan kekurangan berkas jika ditolak."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] bg-white transition"
                  />
                </div>

                {/* Conditional Completion Section */}
                {editStatus === 'completed' && (
                  <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-2xl p-4 space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-[#1B4332] mb-2">
                        Metode Penyerahan Surat Selesai
                      </label>
                      <div className="space-y-2">
                        {COMPLETION_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          const checked = editCompletionType === opt.value;
                          return (
                            <label
                              key={opt.value}
                              onClick={() => setEditCompletionType(opt.value)}
                              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                                checked
                                  ? 'bg-white border-[#1B4332] ring-2 ring-[#1B4332]/15'
                                  : 'bg-white/60 border-gray-200 hover:bg-white'
                              }`}
                            >
                              <input
                                type="radio"
                                name="completionType"
                                value={opt.value}
                                checked={checked}
                                onChange={() => setEditCompletionType(opt.value)}
                                className="mt-1 accent-[#1B4332]"
                              />
                              <div className="w-8 h-8 rounded-lg bg-[#1B4332]/10 text-[#1B4332] flex items-center justify-center flex-shrink-0">
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-gray-900">
                                  {opt.title}
                                </p>
                                <p className="text-[11px] text-gray-500 mt-0.5">
                                  {opt.description}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Digital Result File Uploader */}
                    {(editCompletionType === 'digital' ||
                      editCompletionType === 'both') && (
                      <div className="space-y-2 pt-2 border-t border-emerald-200/60">
                        <label className="block text-xs font-bold text-[#1B4332]">
                          Upload Surat Digital Hasil (PDF / Gambar) *
                        </label>
                        <input
                          ref={resultFileInputRef}
                          type="file"
                          accept=".pdf,image/*"
                          onChange={handleUploadResultFile}
                          className="hidden"
                        />

                        {editResultFile ? (
                          <div className="flex items-center gap-3 bg-white border border-emerald-200 rounded-xl p-3">
                            <div className="w-9 h-9 rounded-lg bg-emerald-100 text-[#1B4332] flex items-center justify-center flex-shrink-0">
                              <FileCheck2 className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-gray-900 truncate">
                                {editResultFile.name}
                              </p>
                              <p className="text-[11px] text-gray-400">
                                {editResultFile.fileType}
                                {editResultFile.size
                                  ? ` · ${formatFileSize(editResultFile.size)}`
                                  : ''}
                              </p>
                            </div>
                            <a
                              href={editResultFile.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-[#1B4332] hover:underline inline-flex items-center gap-1 px-2 py-1"
                            >
                              Lihat <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => setEditResultFile(null)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Hapus file"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={uploadingResult}
                            onClick={() => resultFileInputRef.current?.click()}
                            className="w-full border-2 border-dashed border-emerald-300 bg-white hover:bg-emerald-50/40 rounded-xl p-4 text-center transition flex flex-col items-center justify-center gap-1.5"
                          >
                            {uploadingResult ? (
                              <>
                                <Loader2 className="w-5 h-5 text-[#1B4332] animate-spin" />
                                <span className="text-xs font-medium text-[#1B4332]">
                                  Mengunggah file surat...
                                </span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-5 h-5 text-[#1B4332]" />
                                <span className="text-xs font-semibold text-gray-700">
                                  Klik untuk mengunggah file surat bertanda tangan (PDF / Gambar)
                                </span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-200/70">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={deleting || saving}
                    onClick={handleDelete}
                    className="rounded-xl text-xs text-red-600 border-red-200 hover:bg-red-50 h-10"
                  >
                    {deleting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Menghapus...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Hapus Pengajuan
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    disabled={saving || deleting || uploadingResult}
                    onClick={handleSave}
                    className="bg-[#1B4332] hover:bg-[#1B4332]/90 text-white rounded-xl text-xs font-semibold h-10 px-6"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...
                      </>
                    ) : (
                      'Simpan Perubahan'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
