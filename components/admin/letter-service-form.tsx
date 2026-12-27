'use client';

import { useState, useRef } from 'react';
import {
  LetterService,
  LetterCategory,
  LetterFieldType,
  LetterFormField,
  LetterAttachment,
  LetterStep,
} from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  FileText,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Globe,
  FileDown,
  ClipboardList,
  ListOrdered,
  FileSpreadsheet,
  SlidersHorizontal,
} from 'lucide-react';

interface LetterServiceFormProps {
  idToken: string | null;
  initialData?: LetterService;
  onSuccess: (service: LetterService) => void;
  onCancel: () => void;
}

const CATEGORIES: LetterCategory[] = [
  'Kependudukan',
  'Sosial',
  'Usaha',
  'Pertanahan',
  'Nikah & Keluarga',
  'Umum',
  'Lainnya',
];

const FIELD_TYPES: { value: LetterFieldType; label: string }[] = [
  { value: 'text', label: 'Teks Singkat' },
  { value: 'textarea', label: 'Paragraf' },
  { value: 'number', label: 'Angka' },
  { value: 'date', label: 'Tanggal' },
  { value: 'select', label: 'Pilihan Dropdown' },
  { value: 'file', label: 'Upload Berkas Persyaratan' },
];

const FIELD_PRESETS: {
  buttonLabel: string;
  field: Omit<LetterFormField, 'id'>;
}[] = [
  {
    buttonLabel: '+ Foto KTP',
    field: {
      label: 'Foto KTP Pemohon',
      type: 'file',
      required: true,
      helperText: 'Unggah foto KTP asli yang jelas dan tidak terpotong (JPG/PNG/PDF)',
    },
  },
  {
    buttonLabel: '+ Foto KK',
    field: {
      label: 'Foto Kartu Keluarga (KK)',
      type: 'file',
      required: true,
      helperText: 'Unggah foto atau scan Kartu Keluarga terbaru',
    },
  },
  {
    buttonLabel: '+ Surat Pengantar RT/RW',
    field: {
      label: 'Surat Pengantar RT/RW',
      type: 'file',
      required: true,
      helperText: 'Unggah foto surat pengantar yang sudah ditandatangani Ketua RT/RW',
    },
  },
  {
    buttonLabel: '+ Keperluan',
    field: {
      label: 'Keperluan Pembuatan Surat',
      type: 'textarea',
      required: true,
      placeholder: 'Contoh: Persyaratan pendaftaran kerja / beasiswa / bank...',
      helperText: 'Jelaskan secara singkat tujuan penggunaan surat ini',
    },
  },
];

function generateFieldId(label?: string): string {
  const slug = (label || 'field')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 24);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${slug || 'field'}_${rand}`;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function LetterServiceForm({
  idToken,
  initialData,
  onSuccess,
  onCancel,
}: LetterServiceFormProps) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState<LetterCategory>(
    initialData?.category || 'Kependudukan'
  );
  const [description, setDescription] = useState(initialData?.description || '');
  const [estimatedTime, setEstimatedTime] = useState(
    initialData?.estimatedTime || '1-2 Hari Kerja'
  );
  const [fee, setFee] = useState(initialData?.fee || 'Gratis');
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);
  const [allowOnlineRequest, setAllowOnlineRequest] = useState(
    initialData?.allowOnlineRequest ?? true
  );

  const [requirements, setRequirements] = useState<string[]>(
    initialData?.requirements?.length ? initialData.requirements : ['']
  );
  const [steps, setSteps] = useState<LetterStep[]>(
    initialData?.steps?.length
      ? initialData.steps
      : [{ title: '', description: '' }]
  );
  const [templates, setTemplates] = useState<LetterAttachment[]>(
    initialData?.templates || []
  );
  const [formFields, setFormFields] = useState<LetterFormField[]>(
    initialData?.formFields || []
  );
  // Keep raw comma-separated options strings so typing commas feels natural
  const [optionsTextMap, setOptionsTextMap] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    (initialData?.formFields || []).forEach((f) => {
      if (f.options?.length) {
        map[f.id] = f.options.join(', ');
      }
    });
    return map;
  });

  const [uploadingTemplate, setUploadingTemplate] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Requirements helpers ---
  const addRequirement = () => setRequirements((prev) => [...prev, '']);
  const updateRequirement = (idx: number, val: string) =>
    setRequirements((prev) => prev.map((r, i) => (i === idx ? val : r)));
  const removeRequirement = (idx: number) =>
    setRequirements((prev) => prev.filter((_, i) => i !== idx));

  // --- Steps helpers ---
  const addStep = () =>
    setSteps((prev) => [...prev, { title: '', description: '' }]);
  const updateStep = (idx: number, key: keyof LetterStep, val: string) =>
    setSteps((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, [key]: val } : s))
    );
  const removeStep = (idx: number) =>
    setSteps((prev) => prev.filter((_, i) => i !== idx));
  const moveStep = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  // --- Template upload helpers ---
  const handleTemplateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (!idToken) {
      setUploadError('Autentikasi diperlukan untuk mengunggah file');
      return;
    }

    setUploadingTemplate(true);
    setUploadError(null);

    try {
      const uploaded: LetterAttachment[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('purpose', 'template');

        const res = await fetch('/api/upload/document', {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
          body: fd,
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Gagal mengunggah ${file.name}`);
        }

        uploaded.push({
          name: data.name || file.name,
          url: data.url,
          publicId: data.publicId,
          fileType: data.fileType || file.type || 'application/octet-stream',
          size: data.size ?? file.size,
        });
      }

      setTemplates((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal mengunggah dokumen'
      );
    } finally {
      setUploadingTemplate(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeTemplate = (idx: number) =>
    setTemplates((prev) => prev.filter((_, i) => i !== idx));

  // --- Dynamic formFields helpers ---
  const addCustomField = (preset?: Omit<LetterFormField, 'id'>) => {
    const id = generateFieldId(preset?.label);
    const newField: LetterFormField = preset
      ? { id, ...preset }
      : {
          id,
          label: '',
          type: 'text',
          required: true,
          placeholder: '',
          helperText: '',
        };
    setFormFields((prev) => [...prev, newField]);
  };

  const updateField = (idx: number, patch: Partial<LetterFormField>) => {
    setFormFields((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, ...patch } : f))
    );
  };

  const removeField = (idx: number) => {
    const removed = formFields[idx];
    setFormFields((prev) => prev.filter((_, i) => i !== idx));
    if (removed) {
      setOptionsTextMap((prev) => {
        const next = { ...prev };
        delete next[removed.id];
        return next;
      });
    }
  };

  const moveField = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= formFields.length) return;
    setFormFields((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleOptionsTextChange = (fieldId: string, idx: number, raw: string) => {
    setOptionsTextMap((prev) => ({ ...prev, [fieldId]: raw }));
    const parsed = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    updateField(idx, { options: parsed });
  };

  // --- Submit ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) {
      setError('Autentikasi diperlukan');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError('Nama layanan dan deskripsi wajib diisi (*)');
      return;
    }

    const cleanedRequirements = requirements
      .map((r) => r.trim())
      .filter(Boolean);

    const cleanedSteps = steps
      .map((s) => ({ title: s.title.trim(), description: s.description.trim() }))
      .filter((s) => s.title || s.description);

    const cleanedFormFields: LetterFormField[] = [];
    for (const f of formFields) {
      const trimmedLabel = f.label.trim();
      if (!trimmedLabel) {
        setError('Setiap kolom form dinamis harus memiliki Label');
        return;
      }
      if (f.type === 'select' && (!f.options || f.options.length === 0)) {
        setError(`Kolom dropdown "${trimmedLabel}" harus memiliki minimal 1 pilihan opsi`);
        return;
      }
      cleanedFormFields.push({
        id: f.id || generateFieldId(trimmedLabel),
        label: trimmedLabel,
        type: f.type,
        required: !!f.required,
        placeholder: f.placeholder?.trim() || undefined,
        helperText: f.helperText?.trim() || undefined,
        options: f.type === 'select' ? f.options : undefined,
      });
    }

    const payload = {
      title: title.trim(),
      category,
      description: description.trim(),
      estimatedTime: estimatedTime.trim() || '1-2 Hari Kerja',
      fee: fee.trim() || 'Gratis',
      isActive,
      allowOnlineRequest,
      requirements: cleanedRequirements,
      steps: cleanedSteps,
      templates,
      formFields: cleanedFormFields,
    };

    try {
      setLoading(true);
      setError(null);

      const method = initialData ? 'PATCH' : 'POST';
      const url = initialData
        ? `/api/letter-services/${initialData.id}`
        : '/api/letter-services';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan layanan surat');
      }

      setSuccess(true);
      const savedService: LetterService = data.service || {
        ...initialData,
        ...payload,
        id: data.id || initialData?.id || '',
        slug: initialData?.slug || '',
        createdBy: initialData?.createdBy || '',
        createdAt: initialData?.createdAt || Date.now(),
        updatedAt: Date.now(),
      };

      setTimeout(() => {
        onSuccess(savedService);
      }, 600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition bg-white';
  const labelClass = 'block text-sm font-medium text-gray-700 mb-1.5';

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-[#1B4332]/5 via-white to-[#C9A84C]/10 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-base">
            {initialData ? 'Edit Layanan Surat' : 'Tambah Layanan Surat Baru'}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Atur informasi dasar, persyaratan, panduan, template dokumen, dan formulir pengajuan online
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onCancel} className="rounded-xl text-xs">
          Batal
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>Layanan surat berhasil disimpan!</span>
          </div>
        )}

        {/* Section A: Info Dasar */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
            <div className="w-7 h-7 rounded-lg bg-[#1B4332]/10 text-[#1B4332] flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-gray-900">1. Informasi Dasar</h4>
              <p className="text-xs text-gray-400">Nama, kategori, estimasi proses, dan mode layanan</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className={labelClass}>Nama Layanan Surat *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className={inputClass}
                placeholder="Contoh: Surat Keterangan Domisili / Surat Keterangan Usaha (SKU)"
              />
            </div>

            <div>
              <label className={labelClass}>Kategori *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as LetterCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Estimasi Proses</label>
                <input
                  type="text"
                  value={estimatedTime}
                  onChange={(e) => setEstimatedTime(e.target.value)}
                  className={inputClass}
                  placeholder="1-2 Hari Kerja"
                />
              </div>
              <div>
                <label className={labelClass}>Biaya</label>
                <input
                  type="text"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className={inputClass}
                  placeholder="Gratis"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>Deskripsi Layanan *</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={3}
                className={inputClass}
                placeholder="Jelaskan kegunaan surat ini dan siapa saja yang dapat mengajukannya..."
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="grid md:grid-cols-2 gap-3 pt-1">
            <label
              className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                isActive
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((v) => !v)}
                className={`mt-0.5 relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors ${
                  isActive ? 'bg-[#1B4332]' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                    isActive ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
              <div className="min-w-0">
                <span className="text-sm font-semibold text-gray-900 block">
                  Layanan Aktif
                </span>
                <span className="text-xs text-gray-500 leading-relaxed block mt-0.5">
                  {isActive
                    ? 'Layanan tampil di portal publik dan aplikasi warga.'
                    : 'Layanan disembunyikan sementara dari warga.'}
                </span>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                allowOnlineRequest
                  ? 'bg-amber-50/50 border-[#C9A84C]/50'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <button
                type="button"
                role="switch"
                aria-checked={allowOnlineRequest}
                onClick={() => setAllowOnlineRequest((v) => !v)}
                className={`mt-0.5 relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors ${
                  allowOnlineRequest ? 'bg-[#1B4332]' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                    allowOnlineRequest ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-semibold text-gray-900">
                    Terima Pengajuan Online
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                      allowOnlineRequest
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {allowOnlineRequest ? (
                      <>
                        <Globe className="w-3 h-3" /> Online Aktif
                      </>
                    ) : (
                      <>
                        <FileDown className="w-3 h-3" /> Unduh Format & Panduan Saja
                      </>
                    )}
                  </span>
                </div>
                <span className="text-xs text-gray-500 leading-relaxed block mt-0.5">
                  {allowOnlineRequest
                    ? 'Warga dapat mengisi formulir & mengirim berkas pengajuan langsung secara online.'
                    : 'Mode "Unduh Format & Panduan Saja": warga hanya melihat syarat, panduan, dan mengunduh template surat tanpa pengajuan online.'}
                </span>
              </div>
            </label>
          </div>
        </section>

        {/* Section B: Persyaratan Berkas */}
        <section className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-[#C9A84C] flex items-center justify-center">
                <ClipboardList className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900">2. Persyaratan Berkas</h4>
                <p className="text-xs text-gray-400">Daftar dokumen yang perlu disiapkan warga</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addRequirement}
              className="rounded-xl text-xs h-8 border-[#1B4332]/30 text-[#1B4332] hover:bg-[#1B4332]/5"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Tambah Syarat
            </Button>
          </div>

          <div className="space-y-2">
            {requirements.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-2">
                Belum ada persyaratan. Klik &quot;Tambah Syarat&quot; untuk menambahkan.
              </p>
            ) : (
              requirements.map((req, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-500 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={req}
                    onChange={(e) => updateRequirement(idx, e.target.value)}
                    className={inputClass}
                    placeholder="Contoh: Fotokopi KTP dan Kartu Keluarga (KK)"
                  />
                  <button
                    type="button"
                    onClick={() => removeRequirement(idx)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition flex-shrink-0"
                    title="Hapus syarat"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Section C: Langkah-Langkah Panduan */}
        <section className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <ListOrdered className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900">3. Langkah-Langkah Panduan</h4>
                <p className="text-xs text-gray-400">Alur pengurusan surat agar warga mudah mengikuti</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addStep}
              className="rounded-xl text-xs h-8 border-[#1B4332]/30 text-[#1B4332] hover:bg-[#1B4332]/5"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Tambah Langkah
            </Button>
          </div>

          <div className="space-y-3">
            {steps.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-2">
                Belum ada langkah panduan.
              </p>
            ) : (
              steps.map((step, idx) => (
                <div
                  key={idx}
                  className="bg-gray-50/70 border border-gray-200/80 rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332] bg-[#1B4332]/10 px-2.5 py-1 rounded-lg">
                      Langkah {idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveStep(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 text-gray-500 hover:bg-white hover:text-gray-900 rounded-lg disabled:opacity-30 transition"
                        title="Pindah ke atas"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStep(idx, 1)}
                        disabled={idx === steps.length - 1}
                        className="p-1.5 text-gray-500 hover:bg-white hover:text-gray-900 rounded-lg disabled:opacity-30 transition"
                        title="Pindah ke bawah"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStep(idx)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Hapus langkah"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={step.title}
                    onChange={(e) => updateStep(idx, 'title', e.target.value)}
                    className={inputClass}
                    placeholder="Judul langkah (Contoh: Minta Surat Pengantar RT/RW)"
                  />
                  <textarea
                    value={step.description}
                    onChange={(e) => updateStep(idx, 'description', e.target.value)}
                    rows={2}
                    className={inputClass}
                    placeholder="Penjelasan singkat langkah ini..."
                  />
                </div>
              ))
            )}
          </div>
        </section>

        {/* Section D: Format / Template Surat */}
        <section className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900">
                  4. Format / Template Surat (Opsional)
                </h4>
                <p className="text-xs text-gray-400">
                  Unggah file contoh / blangko (.pdf, .doc, .docx, atau gambar) untuk diunduh warga
                </p>
              </div>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,image/*"
                multiple
                onChange={handleTemplateUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadingTemplate}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl text-xs h-8 border-[#1B4332]/30 text-[#1B4332] hover:bg-[#1B4332]/5"
              >
                {uploadingTemplate ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5 mr-1.5" /> Unggah Template
                  </>
                )}
              </Button>
            </div>
          </div>

          {uploadError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {templates.length === 0 ? (
            <div
              onClick={() => !uploadingTemplate && fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-200 hover:border-[#1B4332]/40 hover:bg-gray-50/70 rounded-2xl p-6 text-center cursor-pointer transition"
            >
              <Upload className="w-7 h-7 text-gray-300 mx-auto mb-2" />
              <p className="text-xs font-medium text-gray-600">
                Klik untuk mengunggah template / blangko surat
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Mendukung PDF, Word (.doc, .docx), dan Gambar
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {templates.map((tpl, idx) => (
                <div
                  key={`${tpl.url}-${idx}`}
                  className="flex items-center gap-3 bg-gray-50 border border-gray-200/80 rounded-2xl px-4 py-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#1B4332]/10 text-[#1B4332] flex items-center justify-center flex-shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {tpl.name}
                    </p>
                    <p className="text-xs text-gray-400">
                      {tpl.fileType || 'Dokumen'}
                      {tpl.size ? ` · ${formatFileSize(tpl.size)}` : ''}
                    </p>
                  </div>
                  <a
                    href={tpl.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332] hover:underline px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 transition flex-shrink-0"
                  >
                    Lihat / Unduh <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => removeTemplate(idx)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition flex-shrink-0"
                    title="Hapus template"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section E: Form Pengajuan Dinamis */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#1B4332] flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900">
                  5. Form Pengajuan Dinamis ({formFields.length} Kolom)
                </h4>
                <p className="text-xs text-gray-400">
                  Data identitas pemohon (Nama, NIK, No. WA, Alamat) sudah otomatis tersedia. Tambahkan kolom khusus layanan ini di bawah.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addCustomField()}
              className="rounded-xl text-xs h-8 border-[#1B4332]/30 text-[#1B4332] hover:bg-[#1B4332]/5 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Tambah Kolom
            </Button>
          </div>

          {!allowOnlineRequest && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-800">
              Mode <b>Terima Pengajuan Online</b> sedang NONAKTIF. Kolom form di bawah tetap tersimpan, namun tidak akan ditampilkan ke warga sampai pengajuan online diaktifkan kembali.
            </div>
          )}

          {/* Quick Presets */}
          <div className="bg-gradient-to-r from-[#1B4332]/5 to-[#C9A84C]/10 border border-[#1B4332]/15 rounded-2xl p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] mb-2">
              <Sparkles className="w-3.5 h-3.5 text-[#C9A84C]" />
              Preset Cepat (Klik untuk langsung menambahkan):
            </div>
            <div className="flex flex-wrap gap-2">
              {FIELD_PRESETS.map((preset) => (
                <button
                  key={preset.buttonLabel}
                  type="button"
                  onClick={() => addCustomField(preset.field)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:border-[#1B4332] hover:text-[#1B4332] hover:bg-emerald-50/50 shadow-xs transition"
                >
                  {preset.buttonLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Field Cards */}
          {formFields.length === 0 ? (
            <div className="text-center py-8 bg-gray-50/70 border border-dashed border-gray-200 rounded-2xl">
              <p className="text-xs text-gray-500">
                Belum ada kolom tambahan. Gunakan tombol <b>Preset Cepat</b> di atas atau klik <b>+ Tambah Kolom</b>.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {formFields.map((field, idx) => (
                <div
                  key={field.id}
                  className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[#1B4332] text-white text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-gray-700">
                        {field.label || 'Kolom Baru'}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium">
                        {FIELD_TYPES.find((t) => t.value === field.type)?.label || field.type}
                      </span>
                      {field.required && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-600 font-semibold">
                          Wajib
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 rounded-lg disabled:opacity-30 transition"
                        title="Pindah ke atas"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === formFields.length - 1}
                        className="p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 rounded-lg disabled:opacity-30 transition"
                        title="Pindah ke bawah"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Hapus kolom"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-12 gap-3">
                    <div className="md:col-span-5">
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Label Kolom *
                      </label>
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateField(idx, { label: e.target.value })}
                        className={inputClass}
                        placeholder="Contoh: Nama Usaha / Foto KTP"
                      />
                    </div>

                    <div className="md:col-span-4">
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Tipe Input
                      </label>
                      <select
                        value={field.type}
                        onChange={(e) =>
                          updateField(idx, {
                            type: e.target.value as LetterFieldType,
                          })
                        }
                        className={inputClass}
                      >
                        {FIELD_TYPES.map((ft) => (
                          <option key={ft.value} value={ft.value}>
                            {ft.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-3 flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) =>
                            updateField(idx, { required: e.target.checked })
                          }
                          className="w-4 h-4 rounded border-gray-300 text-[#1B4332] focus:ring-[#1B4332]"
                        />
                        <span className="text-xs font-semibold text-gray-700">
                          Wajib diisi
                        </span>
                      </label>
                    </div>

                    {field.type !== 'file' && (
                      <div className="md:col-span-6">
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Placeholder <span className="text-gray-400">(Opsional)</span>
                        </label>
                        <input
                          type="text"
                          value={field.placeholder || ''}
                          onChange={(e) =>
                            updateField(idx, { placeholder: e.target.value })
                          }
                          className={inputClass}
                          placeholder="Teks contoh di dalam kotak input..."
                        />
                      </div>
                    )}

                    <div className={field.type === 'file' ? 'md:col-span-12' : 'md:col-span-6'}>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Petunjuk / Helper Text <span className="text-gray-400">(Opsional)</span>
                      </label>
                      <input
                        type="text"
                        value={field.helperText || ''}
                        onChange={(e) =>
                          updateField(idx, { helperText: e.target.value })
                        }
                        className={inputClass}
                        placeholder="Keterangan singkat untuk membantu warga mengisi..."
                      />
                    </div>

                    {field.type === 'select' && (
                      <div className="md:col-span-12">
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Daftar Pilihan Dropdown *{' '}
                          <span className="text-gray-400 font-normal">
                            (Pisahkan dengan koma, misal: Belum Kawin, Kawin, Cerai Hidup)
                          </span>
                        </label>
                        <input
                          type="text"
                          value={
                            optionsTextMap[field.id] ??
                            (field.options ? field.options.join(', ') : '')
                          }
                          onChange={(e) =>
                            handleOptionsTextChange(field.id, idx, e.target.value)
                          }
                          className={inputClass}
                          placeholder="Pilihan 1, Pilihan 2, Pilihan 3"
                        />
                        {field.options && field.options.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {field.options.map((opt, oi) => (
                              <span
                                key={oi}
                                className="text-[11px] bg-emerald-50 text-[#1B4332] border border-emerald-200 px-2 py-0.5 rounded-lg font-medium"
                              >
                                {opt}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Submit Actions */}
        <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="rounded-xl px-5"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={loading || success || uploadingTemplate}
            className="bg-[#1B4332] hover:bg-[#1B4332]/90 text-white rounded-xl px-6"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...
              </>
            ) : success ? (
              '✓ Tersimpan!'
            ) : initialData ? (
              'Simpan Perubahan'
            ) : (
              'Tambah Layanan Surat'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
