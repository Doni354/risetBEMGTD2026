'use client';

import { useState, useEffect, useCallback } from 'react';
import { LetterService, LetterRequest } from '@/lib/types';
import { Button } from '@/components/ui/button';
import LetterServiceForm from './letter-service-form';
import LetterRequestList from './letter-request-list';
import {
  Plus,
  FileText,
  Inbox,
  Edit2,
  Trash2,
  Loader2,
  Globe,
  FileDown,
  Clock,
  Wallet,
  Paperclip,
  SlidersHorizontal,
  RefreshCw,
  Power,
} from 'lucide-react';

interface LetterManagementProps {
  idToken: string | null;
}

export default function LetterManagement({ idToken }: LetterManagementProps) {
  const [services, setServices] = useState<LetterService[]>([]);
  const [requests, setRequests] = useState<LetterRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'requests' | 'services'>('requests');

  const [showForm, setShowForm] = useState(false);
  const [editingService, setEditingService] = useState<LetterService | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingServiceId, setDeletingServiceId] = useState<string | null>(null);
  const [serviceFeedback, setServiceFeedback] = useState<{
    id: string;
    type: 'success' | 'error';
    msg: string;
  } | null>(null);

  const fetchAll = useCallback(
    async (isRefresh = false) => {
      if (!idToken) return;
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const [svcRes, reqRes] = await Promise.all([
          fetch('/api/letter-services', {
            headers: { Authorization: `Bearer ${idToken}` },
          }),
          fetch('/api/letter-requests', {
            headers: { Authorization: `Bearer ${idToken}` },
          }),
        ]);

        if (svcRes.ok) {
          const svcData = await svcRes.json();
          setServices(svcData.services || []);
        }
        if (reqRes.ok) {
          const reqData = await reqRes.json();
          setRequests(reqData.requests || []);
        }
      } catch (err) {
        console.error('Failed to load letter management data:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [idToken]
  );

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  const showFeedback = (id: string, type: 'success' | 'error', msg: string) => {
    setServiceFeedback({ id, type, msg });
    setTimeout(() => setServiceFeedback(null), 3000);
  };

  const handleServiceSaved = (svc: LetterService) => {
    setServices((prev) =>
      editingService
        ? prev.map((s) => (s.id === svc.id ? svc : s))
        : [svc, ...prev]
    );
    setShowForm(false);
    setEditingService(null);
  };

  const handleToggleActive = async (service: LetterService) => {
    if (!idToken) return;
    try {
      setTogglingId(service.id);
      const nextActive = !service.isActive;
      const res = await fetch(`/api/letter-services/${service.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ isActive: nextActive }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Gagal memperbarui status');
      }

      const data = await res.json();
      const updated: LetterService = data.service || {
        ...service,
        isActive: nextActive,
        updatedAt: Date.now(),
      };
      setServices((prev) => prev.map((s) => (s.id === service.id ? updated : s)));
      showFeedback(
        service.id,
        'success',
        nextActive ? 'Layanan diaktifkan' : 'Layanan dinonaktifkan'
      );
    } catch (err) {
      showFeedback(
        service.id,
        'error',
        err instanceof Error ? err.message : 'Gagal mengubah status'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteService = async (service: LetterService) => {
    if (
      !confirm(
        `Hapus layanan surat "${service.title}"? Pengajuan yang sudah masuk tidak ikut terhapus.`
      )
    ) {
      return;
    }
    if (!idToken) return;

    try {
      setDeletingServiceId(service.id);
      const res = await fetch(`/api/letter-services/${service.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Gagal menghapus layanan');
      }

      setServices((prev) => prev.filter((s) => s.id !== service.id));
    } catch (err) {
      showFeedback(
        service.id,
        'error',
        err instanceof Error ? err.message : 'Terjadi kesalahan'
      );
    } finally {
      setDeletingServiceId(null);
    }
  };

  const handleRequestUpdated = (updated: LetterRequest) => {
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleRequestDeleted = (id: string) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const activeServicesCount = services.filter((s) => s.isActive).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Layanan Surat Desa</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Kelola pengajuan surat warga serta jenis layanan, template, dan formulir surat
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={refreshing || loading}
            onClick={() => fetchAll(true)}
            className="rounded-xl text-xs h-9"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 mr-1.5 ${refreshing ? 'animate-spin' : ''}`}
            />
            Muat Ulang
          </Button>
          {activeTab === 'services' && !showForm && (
            <Button
              type="button"
              onClick={() => {
                setEditingService(null);
                setShowForm(true);
              }}
              className="bg-[#1B4332] hover:bg-[#1B4332]/90 text-white rounded-xl text-xs h-9"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Tambah Layanan Surat
            </Button>
          )}
        </div>
      </div>

      {/* Mini Summary Pills */}
      {!loading && (
        <div className="flex flex-wrap gap-3">
          <div className="bg-amber-50 border border-amber-100 rounded-2xl px-4 py-2.5 flex items-center gap-2">
            <Inbox className="w-4 h-4 text-amber-600" />
            <span className="text-sm font-bold text-amber-800">{pendingCount}</span>
            <span className="text-xs text-amber-600">Menunggu Diproses</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-2.5 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#1B4332]" />
            <span className="text-sm font-bold text-[#1B4332]">
              {activeServicesCount} / {services.length}
            </span>
            <span className="text-xs text-emerald-700">Layanan Aktif</span>
          </div>
        </div>
      )}

      {/* 2 Top Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-2 ${
              activeTab === 'requests'
                ? 'bg-white shadow-sm text-[#1B4332]'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Inbox className="w-4 h-4" />
            <span>Pengajuan Masuk</span>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-amber-500 text-white">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('services')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-2 ${
              activeTab === 'services'
                ? 'bg-white shadow-sm text-[#1B4332]'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Jenis Layanan Surat</span>
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-gray-200/80 text-gray-700">
              {services.length}
            </span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-2xl" />
          ))}
        </div>
      ) : activeTab === 'requests' ? (
        <LetterRequestList
          requests={requests}
          services={services}
          idToken={idToken}
          onUpdated={handleRequestUpdated}
          onDeleted={handleRequestDeleted}
        />
      ) : (
        <div className="space-y-5">
          {showForm && (
            <LetterServiceForm
              idToken={idToken}
              initialData={editingService || undefined}
              onSuccess={handleServiceSaved}
              onCancel={() => {
                setShowForm(false);
                setEditingService(null);
              }}
            />
          )}

          {!showForm && services.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#1B4332]/10 text-[#1B4332] flex items-center justify-center mx-auto">
                <FileText className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Belum Ada Jenis Layanan Surat
                </h3>
                <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                  Tambahkan layanan surat desa seperti Surat Keterangan Domisili, SKU, atau Surat Pengantar lengkap dengan syarat, template, dan form pengajuan online.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => {
                  setEditingService(null);
                  setShowForm(true);
                }}
                className="bg-[#1B4332] hover:bg-[#1B4332]/90 text-white rounded-xl text-xs"
              >
                <Plus className="w-4 h-4 mr-1.5" /> Tambah Layanan Surat Pertama
              </Button>
            </div>
          ) : (
            <div className="grid gap-4">
              {services.map((service) => {
                const fb =
                  serviceFeedback?.id === service.id ? serviceFeedback : null;
                const templateCount = service.templates?.length || 0;
                const fieldCount = service.formFields?.length || 0;

                return (
                  <div
                    key={service.id}
                    className={`bg-white border rounded-2xl p-5 shadow-xs hover:shadow-md transition-all ${
                      service.isActive
                        ? 'border-gray-100'
                        : 'border-gray-200/80 opacity-80 bg-gray-50/40'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start gap-4">
                      {/* Icon */}
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                          service.isActive
                            ? 'bg-[#1B4332]/10 text-[#1B4332]'
                            : 'bg-gray-200/70 text-gray-400'
                        }`}
                      >
                        <FileText className="w-6 h-6" />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-gray-900 text-base">
                            {service.title}
                          </h3>
                          <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full font-medium">
                            {service.category}
                          </span>
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                              service.isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-gray-100 text-gray-500 border border-gray-200'
                            }`}
                          >
                            {service.isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-semibold inline-flex items-center gap-1 ${
                              service.allowOnlineRequest
                                ? 'bg-[#C9A84C]/15 text-[#8A6D1B] border border-[#C9A84C]/35'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {service.allowOnlineRequest ? (
                              <>
                                <Globe className="w-3 h-3" /> Pengajuan Online
                              </>
                            ) : (
                              <>
                                <FileDown className="w-3 h-3" /> Unduh & Panduan Saja
                              </>
                            )}
                          </span>
                        </div>

                        <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                          {service.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-gray-500">
                          <span className="inline-flex items-center gap-1 bg-gray-50 border border-gray-100 px-2.5 py-1 rounded-xl">
                            <Clock className="w-3.5 h-3.5 text-gray-400" />
                            {service.estimatedTime || '1-2 Hari Kerja'}
                          </span>
                          <span className="inline-flex items-center gap-1 bg-gray-50 border border-gray-100 px-2.5 py-1 rounded-xl">
                            <Wallet className="w-3.5 h-3.5 text-gray-400" />
                            {service.fee || 'Gratis'}
                          </span>
                          <span className="inline-flex items-center gap-1 bg-purple-50/70 text-purple-700 border border-purple-100 px-2.5 py-1 rounded-xl font-medium">
                            <Paperclip className="w-3.5 h-3.5" />
                            {templateCount} Template
                          </span>
                          <span className="inline-flex items-center gap-1 bg-emerald-50/70 text-[#1B4332] border border-emerald-100 px-2.5 py-1 rounded-xl font-medium">
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            {fieldCount} Kolom Form
                          </span>
                        </div>

                        {fb && (
                          <div
                            className={`text-xs px-3 py-1.5 rounded-xl w-fit font-medium ${
                              fb.type === 'success'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-600'
                            }`}
                          >
                            {fb.msg}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-row md:flex-col gap-2 flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={togglingId === service.id}
                          onClick={() => handleToggleActive(service)}
                          className={`rounded-xl text-xs h-8 ${
                            service.isActive
                              ? 'text-amber-700 border-amber-200 hover:bg-amber-50'
                              : 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                          }`}
                        >
                          {togglingId === service.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Power className="w-3.5 h-3.5 mr-1" />
                          )}
                          {service.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingService(service);
                            setShowForm(true);
                          }}
                          className="rounded-xl text-xs h-8"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={deletingServiceId === service.id}
                          onClick={() => handleDeleteService(service)}
                          className="rounded-xl text-xs h-8 text-red-600 border-red-200 hover:bg-red-50"
                        >
                          {deletingServiceId === service.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5 mr-1" />
                          )}
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
