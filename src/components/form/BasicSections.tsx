import React, { useEffect, useRef } from 'react';
import { Plus, Trash2, Sparkles, Clock } from 'lucide-react';
import { IncidentReport, SeverityLevel } from '../../types/incident';
import { calculateDuration, getShortSeverity, getTodayISO } from '../../utils/dateUtils';
import { Field, NowButton, SectionTitle, TextArea, TextInput } from './ui';

const SEVERITIES: SeverityLevel[] = [
  'P1 (Critical)',
  'P2 (High)',
  'P3 (Medium)',
  'P4 (Low)',
];

interface SectionProps {
  report: IncidentReport;
  onChange: (patch: Partial<IncidentReport>) => void;
}

export const ExecutiveSection: React.FC<SectionProps> = ({ report, onChange }) => {
  const emailTouched = useRef(false);
  const lastAuto = useRef('');

  const autoEmail = `[${getShortSeverity(report.severity)}] ${report.ticket_number || 'INCM-...'} ${
    report.incident_description || 'Incident Description'
  }`;

  useEffect(() => {
    if (emailTouched.current) return;
    if (!report.ticket_number.trim() && !report.incident_description.trim()) return;
    if (report.email_subject && report.email_subject !== lastAuto.current) {
      // Existing email loaded from DB / JSON: treat as manual value
      emailTouched.current = true;
      return;
    }
    if (autoEmail !== report.email_subject) {
      lastAuto.current = autoEmail;
      onChange({ email_subject: autoEmail });
    }
  }, [report.ticket_number, report.incident_description, report.severity]);

  return (
    <div>
      <SectionTitle
        title="A. Executive Summary"
        subtitle="Metadata utama laporan insiden. Email subject ter-generate otomatis dan tetap bisa diedit manual."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Field label="Ticket #" required hint="Contoh: INCM-20261105-00021288">
            <TextInput
              value={report.ticket_number}
              onChange={(e) => onChange({ ticket_number: e.target.value })}
              placeholder="INCM-20261105-00021288"
              className="font-mono"
            />
          </Field>
        </div>

        <div className="md:col-span-2">
          <Field label="Incident Description" required hint="Contoh: Decreasing SR Axisnet">
            <TextInput
              value={report.incident_description}
              onChange={(e) => onChange({ incident_description: e.target.value })}
              placeholder="Decreasing SR Axisnet"
            />
          </Field>
        </div>

        <div className="md:col-span-2">
          <Field label="Key actions" hint="Gunakan baris baru untuk numbered list (1. ... 2. ...)">
            <TextArea
              rows={4}
              value={report.key_actions}
              onChange={(e) => onChange({ key_actions: e.target.value })}
              placeholder={'1. Restarted stuck pod...\n2. Cleared Redis pool...'}
            />
          </Field>
        </div>

        <Field label="RCA Owner(s)" hint="Contoh: Amdocs Cloud team">
          <TextInput
            value={report.rca_owners}
            onChange={(e) => onChange({ rca_owners: e.target.value })}
            placeholder="Amdocs Cloud team"
          />
        </Field>

        <Field label="Severity" required>
          <select
            value={report.severity}
            onChange={(e) => onChange({ severity: e.target.value as SeverityLevel })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/60"
          >
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>

        <div className="md:col-span-2">
          <Field
            label="Email"
            hint="Auto-generate format [P1] INCM-... Incident Description. Bisa diedit manual."
          >
            <div className="flex gap-1.5">
              <TextInput
                value={report.email_subject}
                onChange={(e) => {
                  emailTouched.current = true;
                  onChange({ email_subject: e.target.value });
                }}
                placeholder="[P1] INCM-... Incident Description"
                className="text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  emailTouched.current = false;
                  lastAuto.current = '';
                  onChange({ email_subject: autoEmail });
                }}
                title="Generate ulang dari Ticket, Description, Severity"
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-[#1E3A5F] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" /> Auto
              </button>
            </div>
          </Field>
        </div>

        <Field label="Report Delivery Date">
          <div className="flex gap-1.5">
            <TextInput
              type="date"
              value={report.report_delivery_date}
              onChange={(e) => onChange({ report_delivery_date: e.target.value })}
            />
            <button
              type="button"
              onClick={() => onChange({ report_delivery_date: getTodayISO() })}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-[#1E3A5F] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg"
              title="Isi tanggal hari ini"
            >
              <Clock className="w-3.5 h-3.5" /> Now
            </button>
          </div>
        </Field>

        <Field label="Room" hint="Contoh: HC2">
          <TextInput
            value={report.room}
            onChange={(e) => onChange({ room: e.target.value })}
            placeholder="HC2"
          />
        </Field>

        <Field label="DOX / NON DOX" hint="Contoh: MSIT">
          <TextInput
            value={report.dox_type}
            onChange={(e) => onChange({ dox_type: e.target.value })}
            placeholder="MSIT"
          />
        </Field>
      </div>
    </div>
  );
};

export const DescriptionSection: React.FC<SectionProps> = ({ report, onChange }) => {
  const duration = calculateDuration(report.start_datetime, report.resolve_datetime);
  return (
    <div>
      <SectionTitle
        title="B. Description"
        subtitle="Waktu mulai dan selesai insiden. Durasi dihitung otomatis."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Start Date/Time" hint="Format DD-MM-YYYY HH:mm">
          <div className="flex gap-1.5">
            <TextInput
              value={report.start_datetime}
              onChange={(e) => onChange({ start_datetime: e.target.value })}
              placeholder="05-11-2026 14:15"
              className="font-mono"
            />
            <NowButton onSet={(v) => onChange({ start_datetime: v })} />
          </div>
        </Field>
        <Field label="Resolve Date/Time" hint="Format DD-MM-YYYY HH:mm">
          <div className="flex gap-1.5">
            <TextInput
              value={report.resolve_datetime}
              onChange={(e) => onChange({ resolve_datetime: e.target.value })}
              placeholder="05-11-2026 15:40"
              className="font-mono"
            />
            <NowButton onSet={(v) => onChange({ resolve_datetime: v })} />
          </div>
        </Field>
        <div className="sm:col-span-2 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600">Incident Duration</span>
          <span className="text-sm font-bold text-[#1E3A5F] font-mono">{duration}</span>
        </div>
      </div>
    </div>
  );
};

export const ImpactSection: React.FC<SectionProps> = ({ report, onChange }) => {
  const addTicket = () => onChange({ tickets_impacted: [...report.tickets_impacted, ''] });
  const updateTicket = (idx: number, value: string) => {
    const next = [...report.tickets_impacted];
    next[idx] = value;
    onChange({ tickets_impacted: next });
  };
  const removeTicket = (idx: number) =>
    onChange({ tickets_impacted: report.tickets_impacted.filter((_, i) => i !== idx) });

  return (
    <div>
      <SectionTitle
        title="C. Impact Analysis"
        subtitle="Dampak bisnis & operasional. Mendukung numbered list / bullet."
      />
      <div className="space-y-4">
        <Field label="Business Impact" hint="Gunakan baris baru untuk numbered list (1. ... 2. ...)">
          <TextArea
            rows={4}
            value={report.business_impact}
            onChange={(e) => onChange({ business_impact: e.target.value })}
            placeholder={'1. Pengguna mengalami gagal transaksi...\n2. Estimasi ~12.400 transaksi gagal...'}
          />
        </Field>

        <Field label="Operational Impact" hint="Mendukung list penurunan metrik / SR">
          <TextArea
            rows={4}
            value={report.operational_impact}
            onChange={(e) => onChange({ operational_impact: e.target.value })}
            placeholder={'- SR Axisnet turun dari 99.4% ke 61.8%\n- Spike 504 Gateway Timeout'}
          />
        </Field>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700">Ticket Impacted</label>
            <button
              type="button"
              onClick={addTicket}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#1E3A5F] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded"
            >
              <Plus className="w-3 h-3" /> Tambah Tiket
            </button>
          </div>
          {report.tickets_impacted.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Belum ada tiket terkait.</p>
          ) : (
            <div className="space-y-1.5">
              {report.tickets_impacted.map((ticket, idx) => (
                <div key={idx} className="flex gap-1.5">
                  <TextInput
                    value={ticket}
                    onChange={(e) => updateTicket(idx, e.target.value)}
                    placeholder="INCM-20261105-00021288"
                    className="font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeTicket(idx)}
                    className="px-2 text-rose-500 hover:bg-rose-50 rounded border border-slate-300"
                    title="Hapus tiket"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const RootCauseSection: React.FC<SectionProps> = ({ report, onChange }) => {
  return (
    <div>
      <SectionTitle
        title="H. Root Cause & Related Incidents"
        subtitle="Akar masalah utama dan insiden terkait (opsional)."
      />
      <div className="space-y-4">
        <Field label="Root Cause">
          <TextArea
            rows={5}
            value={report.root_cause}
            onChange={(e) => onChange({ root_cause: e.target.value })}
            placeholder="Traffic spike caused Redis connection pool exhaustion..."
          />
        </Field>
        <Field label="Related Incidents (optional)" hint="Default '—' jika kosong">
          <TextArea
            rows={2}
            value={report.related_incidents}
            onChange={(e) => onChange({ related_incidents: e.target.value })}
            placeholder="—"
          />
        </Field>
      </div>
    </div>
  );
};
