import React, { useEffect, useState } from 'react';
import {
  X,
  Search,
  Edit3,
  Copy,
  FileText,
  Printer,
  Trash2,
  RefreshCw,
  Database,
} from 'lucide-react';
import { IncidentReport } from '../types/incident';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { exportReportToDocx } from '../utils/exportDocx';

interface DashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadReport: (report: IncidentReport) => void;
  onDuplicateReport: (report: IncidentReport) => void;
  onExportPdfReport: (report: IncidentReport) => void;
}

export const DashboardModal: React.FC<DashboardModalProps> = ({
  isOpen,
  onClose,
  onLoadReport,
  onDuplicateReport,
  onExportPdfReport,
}) => {
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchReports = async () => {
    if (!supabase || !isSupabaseConfigured) return;
    setLoading(true);
    try {
      let query = supabase
        .from('incident_reports')
        .select('*')
        .order('updated_at', { ascending: false });

      if (severityFilter !== 'ALL') {
        query = query.eq('severity', severityFilter);
      }
      if (dateFrom) {
        query = query.gte('report_delivery_date', dateFrom);
      }
      if (dateTo) {
        query = query.lte('report_delivery_date', dateTo);
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim();
        query = query.or(
          `ticket_number.ilike.%${q}%,incident_description.ilike.%${q}%,rca_owners.ilike.%${q}%`
        );
      }

      const { data, error } = await query.limit(50);
      if (error) throw error;
      setReports((data as IncidentReport[]) || []);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isSupabaseConfigured) {
      fetchReports();
    }
  }, [isOpen, severityFilter, dateFrom, dateTo]);

  if (!isOpen) return null;

  const handleDelete = async (id?: string) => {
    if (!id || !supabase) return;
    if (!confirm('Hapus laporan ini secara permanen dari Supabase?')) return;
    const { error } = await supabase.from('incident_reports').delete().eq('id', id);
    if (!error) {
      setReports((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const severityBadge = (sev: string) => {
    if (sev.startsWith('P1')) return 'bg-rose-100 text-rose-800 border-rose-200';
    if (sev.startsWith('P2')) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (sev.startsWith('P3')) return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const statusBadge = (status: string) => {
    if (status === 'Final') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (status === 'In Review') return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-[#1E3A5F] text-white shrink-0">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <Database className="w-4 h-4" />
            Dashboard Riwayat MOM &amp; Pencarian
          </h2>
          <button onClick={onClose} className="text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 md:grid-cols-5 gap-2.5 shrink-0">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchReports()}
              placeholder="Cari Ticket #, Deskripsi, RCA Owner..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
            />
          </div>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">Semua Severity</option>
            <option value="P1 (Critical)">P1 (Critical)</option>
            <option value="P2 (High)">P2 (High)</option>
            <option value="P3 (Medium)">P3 (Medium)</option>
            <option value="P4 (Low)">P4 (Low)</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            title="Dari Tanggal"
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
          <div className="flex gap-1.5">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="Sampai Tanggal"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <button
              onClick={fetchReports}
              className="px-3 py-2 bg-[#1E3A5F] text-white rounded-lg hover:bg-[#162d4a]"
              title="Refresh / Cari"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="p-4 overflow-y-auto flex-1">
          {!isSupabaseConfigured ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              Supabase belum dikonfigurasi. Tambahkan <code>VITE_SUPABASE_URL</code> dan{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> di <code>.env</code> untuk melihat riwayat tim.
            </div>
          ) : loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">Memuat riwayat MOM...</div>
          ) : reports.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              Belum ada laporan yang sesuai filter.
            </div>
          ) : (
            <div className="space-y-2.5">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-[#1E3A5F]">
                        {rep.ticket_number || 'NO-TICKET'}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${severityBadge(
                          rep.severity
                        )}`}
                      >
                        {rep.severity}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${statusBadge(
                          rep.status
                        )}`}
                      >
                        {rep.status}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {rep.report_delivery_date}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {rep.incident_description || 'Untitled Incident'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      RCA: {rep.rca_owners || '—'} • Updated:{' '}
                      {rep.updated_at ? new Date(rep.updated_at).toLocaleString('id-ID') : '—'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        onLoadReport(rep);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded flex items-center gap-1"
                      title="Edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => {
                        onDuplicateReport(rep);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded flex items-center gap-1"
                      title="Duplicate untuk insiden berulang"
                    >
                      <Copy className="w-3.5 h-3.5" /> Duplicate
                    </button>
                    <button
                      onClick={() => exportReportToDocx(rep)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-blue-50 hover:bg-blue-100 text-blue-700 rounded flex items-center gap-1"
                      title="Export DOCX"
                    >
                      <FileText className="w-3.5 h-3.5" /> DOCX
                    </button>
                    <button
                      onClick={() => {
                        onExportPdfReport(rep);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded flex items-center gap-1"
                      title="Export PDF"
                    >
                      <Printer className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button
                      onClick={() => handleDelete(rep.id)}
                      className="p-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
