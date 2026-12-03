import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FilePlus2,
  LayoutDashboard,
  MessageSquare,
  Sparkles,
  Copy,
  Mail,
  FileText,
  Printer,
  Download,
  Upload,
  Settings,
  LogIn,
  LogOut,
  Save,
  Cloud,
  CloudOff,
  PanelRight,
  PanelLeft,
  Columns2,
  ChevronDown,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { IncidentReport, FormSection, ParsedChatMessage } from './types/incident';
import { createEmptyReport, SAMPLE_INCIDENT_REPORT } from './utils/sampleData';
import { calculateDuration, getShortSeverity, getTodayISO } from './utils/dateUtils';
import { exportReportToDocx } from './utils/exportDocx';
import { generateAISummaryWithGemini } from './utils/chatParser';
import { IncidentForm } from './components/IncidentForm';
import { LivePreview } from './components/LivePreview';
import { DashboardModal } from './components/DashboardModal';
import { ChatParserModal } from './components/ChatParserModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';

type ViewMode = 'split' | 'form' | 'preview';

const DRAFT_KEY = 'incident-mom-draft-v1';
const GEMINI_KEY = 'incident-mom-gemini-key';

function readDraft(): IncidentReport | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return { ...createEmptyReport(), ...parsed };
  } catch {
    return null;
  }
}

export default function App() {
  const [report, setReport] = useState<IncidentReport>(() => readDraft() || createEmptyReport());
  const [activeSection, setActiveSection] = useState<FormSection>('executive');
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [online, setOnline] = useState(navigator.onLine);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err' | 'info'; msg: string } | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const [showDashboard, setShowDashboard] = useState(false);
  const [showChatParser, setShowChatParser] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [geminiKey, setGeminiKey] = useState<string>(
    () => localStorage.getItem(GEMINI_KEY) || ''
  );
  const [pendingSync, setPendingSync] = useState<boolean>(
    () => localStorage.getItem('incident-mom-pending-sync') === '1'
  );
  const syncingRef = useRef(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const importJsonRef = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const notify = (type: 'ok' | 'err' | 'info', msg: string) => {
    setToast({ type, msg });
    window.setTimeout(() => setToast(null), 4000);
  };

  const updateReport = useCallback((patch: Partial<IncidentReport>) => {
    setReport((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  }, []);

  // Supabase session
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user?.email ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Online status
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // Autosave draft to localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(report));
        setLastSavedAt(new Date().toLocaleTimeString('id-ID'));
      } catch (err) {
        console.warn('Autosave failed:', err);
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [report]);

  const handleAuthSuccess = async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    setUserEmail(data.session?.user?.email ?? null);
    notify('ok', 'Berhasil login. Cloud sync aktif.');
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    notify('info', 'Logout. Draft tetap tersimpan lokal.');
  };

  const saveToSupabase = async (options?: { silent?: boolean }) => {
    if (!supabase || !isSupabaseConfigured) {
      notify('err', 'Supabase belum dikonfigurasi. Data hanya tersimpan di localStorage.');
      return;
    }
    if (!userEmail) {
      if (!options?.silent) {
        notify('err', 'Silakan login terlebih dahulu agar laporan tercatat di Supabase.');
        setShowAuth(true);
      }
      return;
    }
    if (!online) {
      setPendingSync(true);
      localStorage.setItem('incident-mom-pending-sync', '1');
      notify('err', 'Offline. Draft tersimpan lokal dan akan disinkronkan saat online.');
      return;
    }
    setSaving(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id ?? null;
      const email = authData.user?.email ?? '';

      const payload: Record<string, unknown> = {
        ...report,
        updated_by: userId,
        updated_by_email: email,
        related_incidents: report.related_incidents?.trim() ? report.related_incidents : '—',
      };
      delete payload.id;
      delete payload.created_at;
      delete payload.updated_at;
      delete payload.created_by_email;

      if (report.id) {
        const { data, error } = await supabase
          .from('incident_reports')
          .update(payload)
          .eq('id', report.id)
          .select()
          .single();
        if (error) throw error;
        setReport((prev) => ({ ...prev, ...(data as IncidentReport) }));
      } else {
        const { data, error } = await supabase
          .from('incident_reports')
          .insert({ ...payload, created_by: userId, created_by_email: email })
          .select()
          .single();
        if (error) throw error;
        setReport((prev) => ({ ...prev, ...(data as IncidentReport) }));
      }
      setDirty(false);
      setPendingSync(false);
      localStorage.removeItem('incident-mom-pending-sync');
      if (!options?.silent) {
        notify('ok', 'Laporan berhasil disimpan ke Supabase.');
      }
    } catch (err: any) {
      console.error(err);
      setPendingSync(true);
      localStorage.setItem('incident-mom-pending-sync', '1');
      notify('err', `Gagal menyimpan: ${err?.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  // Auto-sync draft to Supabase when connection returns
  useEffect(() => {
    if (!online || !userEmail || !pendingSync || syncingRef.current) return;
    syncingRef.current = true;
    const timer = window.setTimeout(async () => {
      await saveToSupabase({ silent: true });
      syncingRef.current = false;
      notify('info', 'Koneksi kembali online — draft disinkronkan ke Supabase.');
    }, 1200);
    return () => {
      window.clearTimeout(timer);
      syncingRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, userEmail, pendingSync]);

  const handleNew = () => {
    if (dirty && !confirm('Buat laporan baru? Perubahan yang belum disimpan ke cloud akan hilang.')) {
      return;
    }
    setReport(createEmptyReport());
    setActiveSection('executive');
    setDirty(false);
    notify('info', 'Form baru siap diisi.');
  };

  const handleLoadSample = () => {
    if (
      dirty &&
      !confirm('Load sample data akan menimpa form saat ini. Lanjutkan?')
    ) {
      return;
    }
    setReport({
      ...SAMPLE_INCIDENT_REPORT,
      symptoms_findings: SAMPLE_INCIDENT_REPORT.symptoms_findings.map((r) => ({ ...r })),
      chronology_events: SAMPLE_INCIDENT_REPORT.chronology_events.map((r) => ({ ...r })),
      actions: SAMPLE_INCIDENT_REPORT.actions.map((r) => ({ ...r })),
      next_actions: SAMPLE_INCIDENT_REPORT.next_actions.map((r) => ({ ...r })),
      tickets_impacted: [...SAMPLE_INCIDENT_REPORT.tickets_impacted],
    });
    setActiveSection('executive');
    setDirty(true);
    notify('ok', 'Sample data dimuat. Silakan cek Live Preview & export.');
  };

  const handleDuplicate = (source: IncidentReport) => {
    const { id, created_at, updated_at, created_by, updated_by, created_by_email, updated_by_email, ...rest } = source;
    void id;
    void created_at;
    void updated_at;
    void created_by;
    void updated_by;
    void created_by_email;
    void updated_by_email;
    setReport({
      ...rest,
      status: 'Draft',
      report_delivery_date: getTodayISO(),
      symptoms_findings: source.symptoms_findings.map((r) => ({ ...r, id: crypto.randomUUID() })),
      chronology_events: source.chronology_events.map((r) => ({ ...r, id: crypto.randomUUID() })),
      actions: source.actions.map((r) => ({ ...r, id: crypto.randomUUID() })),
      next_actions: source.next_actions.map((r) => ({ ...r, id: crypto.randomUUID() })),
      tickets_impacted: [...source.tickets_impacted],
    });
    setDirty(true);
    notify('ok', 'Laporan diduplikasi sebagai Draft baru.');
  };

  const handleChatImport = (items: ParsedChatMessage[]) => {
    const symptoms = items
      .filter((i) => i.target === 'symptoms')
      .map((i) => ({
        id: crypto.randomUUID(),
        datetime: i.datetime,
        pic: i.pic,
        description: i.message,
        isMonospace: /exception|error|timeout|traceback/i.test(i.message),
        screenshots: [],
      }));
    const chronology = items
      .filter((i) => i.target === 'chronology')
      .map((i) => ({
        id: crypto.randomUUID(),
        datetime: i.datetime,
        pic: i.pic,
        description: i.message,
        isMonospace: false,
        screenshots: [],
      }));
    const actions = items
      .filter((i) => i.target === 'actions')
      .map((i) => ({
        id: crypto.randomUUID(),
        datetime: i.datetime,
        pic: i.pic,
        status: 'Done' as const,
        description: i.message,
      }));

    updateReport({
      symptoms_findings: [...report.symptoms_findings, ...symptoms],
      chronology_events: [...report.chronology_events, ...chronology],
      actions: [...report.actions, ...actions],
    });
    notify(
      'ok',
      `Import chat berhasil: ${symptoms.length} symptoms, ${chronology.length} chronology, ${actions.length} action.`
    );
  };

  const handleGenerateAISummary = async () => {
    if (!geminiKey) {
      notify('err', 'Atur Gemini API Key di Pengaturan terlebih dahulu.');
      setShowSettings(true);
      return;
    }
    setAiLoading(true);
    try {
      const result = await generateAISummaryWithGemini(report, geminiKey);
      updateReport({
        root_cause: result.root_cause || report.root_cause,
        key_actions: result.key_actions || report.key_actions,
        business_impact: result.business_impact || report.business_impact,
        operational_impact: result.operational_impact || report.operational_impact,
      });
      notify('ok', 'AI Summary berhasil di-generate dan mengisi form.');
    } catch (err: any) {
      console.error(err);
      notify('err', `AI Summary gagal: ${err?.message || 'Unknown error'}`);
    } finally {
      setAiLoading(false);
    }
  };

  const buildWaUpdate = (): string => {
    const sev = getShortSeverity(report.severity);
    const lastChrono = [...report.chronology_events]
      .filter((c) => c.datetime)
      .sort((a, b) => {
        const [ad, at] = a.datetime.split(' ');
        const [bd, bt] = b.datetime.split(' ');
        return `${ad} ${at}`.localeCompare(`${bd} ${bt}`);
      })
      .slice(-1)[0];
    const lastAction = [...report.actions].filter((a) => a.description).slice(-1)[0];
    const duration = calculateDuration(report.start_datetime, report.resolve_datetime);

    return [
      `*[${sev}] INCIDENT UPDATE*`,
      `Ticket #: ${report.ticket_number || '—'}`,
      `Severity: ${report.severity || '—'}`,
      `Incident: ${report.incident_description || '—'}`,
      `Status: ${report.status || '—'}`,
      `Duration: ${duration}`,
      `Impact: ${(report.business_impact || report.operational_impact || '—')
        .split('\n')
        .filter(Boolean)
        .slice(0, 2)
        .join(' ')}`,
      `Last Update: ${lastChrono ? `${lastChrono.datetime} - ${lastChrono.description}` : '—'}`,
      `Action: ${lastAction ? `${lastAction.pic || 'Tim'} - ${lastAction.description}` : '—'}`,
      '',
      '— Incident Bridge Update',
    ].join('\n');
  };

  const buildEmailBody = (): string => {
    const duration = calculateDuration(report.start_datetime, report.resolve_datetime);
    return [
      `Hi Team,`,
      '',
      `Berikut ringkasan Incident Report untuk ${report.ticket_number || '(Ticket #)'} - ${
        report.incident_description || '(Incident Description)'
      }.`,
      '',
      `Severity        : ${report.severity}`,
      `Start Date/Time : ${report.start_datetime || '—'}`,
      `Resolve Date/Time: ${report.resolve_datetime || '—'}`,
      `Duration        : ${duration}`,
      `RCA Owner(s)    : ${report.rca_owners || '—'}`,
      `Room            : ${report.room || '—'}`,
      '',
      `Business Impact:`,
      report.business_impact || '—',
      '',
      `Operational Impact:`,
      report.operational_impact || '—',
      '',
      `Root Cause:`,
      report.root_cause || '—',
      '',
      `Key Actions:`,
      report.key_actions || '—',
      '',
      'Detail lengkap terlampir pada dokumen Incident Report.',
      '',
      'Regards,',
      userEmail || 'Incident Bridge Team',
    ].join('\n');
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify('ok', `${label} berhasil dicopy.`);
    } catch {
      notify('err', 'Gagal copy ke clipboard. Browser memblokir akses clipboard.');
    }
    setShowShareMenu(false);
  };

  const exportPdf = () => {
    const prev = viewMode;
    setViewMode('preview');
    window.setTimeout(() => {
      window.print();
      setViewMode(prev);
    }, 400);
  };

  const exportPdfFromDashboard = (rep: IncidentReport) => {
    setReport(rep);
    setViewMode('preview');
    window.setTimeout(() => window.print(), 500);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const sev = getShortSeverity(report.severity);
    a.href = url;
    a.download = `MOM [${sev}] [${report.ticket_number || 'draft'}].json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') throw new Error('Format JSON tidak valid');
      setReport({ ...createEmptyReport(), ...parsed });
      setDirty(true);
      notify('ok', 'Draft JSON berhasil di-import.');
    } catch (err: any) {
      notify('err', `Import JSON gagal: ${err?.message || 'Unknown error'}`);
    }
  };

  const statusColor = useMemo(() => {
    if (report.status === 'Final') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (report.status === 'In Review') return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }, [report.status]);

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="no-print sticky top-0 z-30 bg-[#1E3A5F] text-white shadow-lg">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold leading-tight truncate">
                Incident Report &amp; MOM Generator
              </h1>
              <p className="text-[11px] text-slate-300 truncate">
                War Room quick-input • Live Preview • Export DOCX/PDF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium ${
                online ? 'bg-emerald-500/15 text-emerald-200' : 'bg-rose-500/15 text-rose-200'
              }`}
              title={online ? 'Online' : 'Offline - draft disimpan lokal'}
            >
              {online ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              {online ? 'Online' : 'Offline'}
            </div>

            {userEmail ? (
              <button
                onClick={handleLogout}
                className="hidden md:flex items-center gap-1 px-2 py-1.5 text-[11px] text-slate-200 hover:text-white"
                title={userEmail}
              >
                <LogOut className="w-3.5 h-3.5" /> {userEmail.split('@')[0]}
              </button>
            ) : (
              <button
                onClick={() => setShowAuth(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-white/10 hover:bg-white/20 rounded-lg"
              >
                <LogIn className="w-3.5 h-3.5" /> Login
              </button>
            )}

            <button
              onClick={() => setShowSettings(true)}
              className="p-2 hover:bg-white/10 rounded-lg"
              title="Pengaturan AI"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={() => saveToSupabase()}
              disabled={saving}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-emerald-500 hover:bg-emerald-600 rounded-lg disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Simpan
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="border-t border-white/10 bg-[#18304f]">
          <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-1.5 flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={handleNew}
              className="toolbar-btn"
              title="Laporan baru"
            >
              <FilePlus2 className="w-3.5 h-3.5" /> Baru
            </button>
            <button onClick={() => setShowDashboard(true)} className="toolbar-btn">
              <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
            </button>
            <button onClick={() => setShowChatParser(true)} className="toolbar-btn">
              <MessageSquare className="w-3.5 h-3.5" /> Import Chat
            </button>
            <button
              onClick={handleGenerateAISummary}
              disabled={aiLoading}
              className="toolbar-btn"
            >
              {aiLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              AI Summary
            </button>

            <span className="w-px h-5 bg-white/15 mx-1 shrink-0" />

            <div className="relative">
              <button onClick={() => setShowShareMenu((v) => !v)} className="toolbar-btn">
                <Copy className="w-3.5 h-3.5" /> Copy Update
                <ChevronDown className="w-3 h-3" />
              </button>
              {showShareMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowShareMenu(false)}
                  />
                  <div className="absolute left-0 top-full mt-1 z-50 w-60 bg-white rounded-lg shadow-xl border border-slate-200 py-1 text-slate-800">
                    <button
                      onClick={() => copyText(buildWaUpdate(), 'Update WA/Teams')}
                      className="w-full px-3 py-2 text-xs text-left hover:bg-slate-50 flex items-center gap-2"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      Copy WA/Teams Update
                    </button>
                    <button
                      onClick={() =>
                        copyText(
                          `Subject: ${report.email_subject}\n\n${buildEmailBody()}`,
                          'Email Subject & Body'
                        )
                      }
                      className="w-full px-3 py-2 text-xs text-left hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Mail className="w-3.5 h-3.5 text-blue-600" />
                      Copy Email Subject &amp; Body
                    </button>
                  </div>
                </>
              )}
            </div>

            <span className="w-px h-5 bg-white/15 mx-1 shrink-0" />

            <button
              onClick={() => exportReportToDocx(report)}
              className="toolbar-btn"
              title="Export Microsoft Word (.docx)"
            >
              <FileText className="w-3.5 h-3.5" /> DOCX
            </button>
            <button onClick={exportPdf} className="toolbar-btn" title="Export PDF via print">
              <Printer className="w-3.5 h-3.5" /> PDF
            </button>
            <button onClick={exportJson} className="toolbar-btn" title="Export JSON backup">
              <Download className="w-3.5 h-3.5" /> JSON
            </button>
            <button
              onClick={() => importJsonRef.current?.click()}
              className="toolbar-btn"
              title="Import JSON draft"
            >
              <Upload className="w-3.5 h-3.5" /> Import
            </button>
            <input
              ref={importJsonRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = '';
              }}
            />

            <span className="w-px h-5 bg-white/15 mx-1 shrink-0" />

            <button onClick={handleLoadSample} className="toolbar-btn text-amber-200">
              <Sparkles className="w-3.5 h-3.5" /> Load Sample Data
            </button>

            <div className="ml-auto flex items-center gap-1.5 shrink-0 pl-2">
              {lastSavedAt && (
                <span className="hidden lg:inline text-[10px] text-slate-400">
                  Draft autosaved {lastSavedAt}
                </span>
              )}
              <div className="flex bg-white/10 rounded-lg p-0.5">
                <button
                  onClick={() => setViewMode('form')}
                  className={`p-1.5 rounded ${viewMode === 'form' ? 'bg-white text-[#1E3A5F]' : 'text-slate-300'}`}
                  title="Fokus form"
                >
                  <PanelLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('split')}
                  className={`p-1.5 rounded ${viewMode === 'split' ? 'bg-white text-[#1E3A5F]' : 'text-slate-300'}`}
                  title="Split screen"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('preview')}
                  className={`p-1.5 rounded ${viewMode === 'preview' ? 'bg-white text-[#1E3A5F]' : 'text-slate-300'}`}
                  title="Fokus preview"
                >
                  <PanelRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Meta bar */}
      <div className="no-print bg-white border-b border-slate-200">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono font-bold text-[#1E3A5F]">
            {report.ticket_number || 'NO-TICKET'}
          </span>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
              report.severity.startsWith('P1')
                ? 'bg-rose-100 text-rose-800 border-rose-200'
                : report.severity.startsWith('P2')
                ? 'bg-orange-100 text-orange-800 border-orange-200'
                : 'bg-amber-100 text-amber-800 border-amber-200'
            }`}
          >
            {report.severity}
          </span>
          <select
            value={report.status}
            onChange={(e) => updateReport({ status: e.target.value as IncidentReport['status'] })}
            className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${statusColor}`}
            title="Ubah status laporan"
          >
            <option value="Draft">Draft</option>
            <option value="In Review">In Review</option>
            <option value="Final">Final</option>
          </select>
          <span className="text-slate-500 hidden sm:inline">
            {report.incident_description || 'Belum ada deskripsi'}
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            {dirty ? (
              <span className="text-amber-600 font-medium flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Unsaved changes
              </span>
            ) : (
              <span className="text-emerald-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Tersimpan
              </span>
            )}
            {report.updated_at && (
              <span className="text-slate-400 hidden md:inline">
                • Updated {new Date(report.updated_at).toLocaleString('id-ID')}
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Main */}
      <main className="max-w-[1600px] mx-auto px-3 sm:px-5 py-4">
        {viewMode === 'split' ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
            <div className="no-print">{renderForm()}</div>
            <div className="xl:sticky xl:top-[112px]">
              <div className="no-print text-[11px] font-semibold text-slate-500 mb-1.5 flex items-center gap-1.5">
                <PanelRight className="w-3.5 h-3.5" /> LIVE PREVIEW — Word Layout
              </div>
              <div
                ref={previewRef}
                className="preview-scroll max-h-[calc(100vh-160px)] overflow-y-auto rounded-xl bg-slate-200/60 p-2 sm:p-3"
              >
                <LivePreview report={report} />
              </div>
            </div>
          </div>
        ) : viewMode === 'form' ? (
          renderForm()
        ) : (
          <div ref={previewRef}>
            <div className="no-print max-w-[900px] mx-auto mb-2 flex justify-end gap-2">
              <button
                onClick={exportPdf}
                className="px-3 py-1.5 text-xs font-semibold bg-[#1E3A5F] text-white rounded-lg"
              >
                <Printer className="w-3.5 h-3.5 inline mr-1" /> Print / Save PDF
              </button>
            </div>
            <LivePreview report={report} />
          </div>
        )}
      </main>

      <footer className="no-print max-w-[1600px] mx-auto px-5 py-6 text-center text-[11px] text-slate-400">
        Incident Report &amp; MOM Generator • React + TypeScript + Tailwind + Supabase •{' '}
        {isSupabaseConfigured ? 'Cloud mode' : 'Offline/Demo mode'}
      </footer>

      {/* Toast */}
      {toast && (
        <div
          className={`no-print fixed bottom-4 right-4 z-[60] max-w-sm px-4 py-3 rounded-lg shadow-xl text-sm font-medium border ${
            toast.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : toast.type === 'err'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-white text-slate-800 border-slate-200'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Modals */}
      <DashboardModal
        isOpen={showDashboard}
        onClose={() => setShowDashboard(false)}
        onLoadReport={(rep) => {
          setReport(rep);
          setDirty(false);
          notify('info', 'Laporan dimuat dari dashboard.');
        }}
        onDuplicateReport={handleDuplicate}
        onExportPdfReport={exportPdfFromDashboard}
      />
      <ChatParserModal
        isOpen={showChatParser}
        onClose={() => setShowChatParser(false)}
        onImport={handleChatImport}
      />
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        geminiKey={geminiKey}
        onSaveGeminiKey={(key) => {
          setGeminiKey(key);
          localStorage.setItem(GEMINI_KEY, key);
          notify('ok', 'Gemini API key disimpan lokal.');
        }}
      />
      <AuthModal
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );

  function renderForm() {
    return (
      <IncidentForm
        report={report}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        onChange={updateReport}
      />
    );
  }
}
