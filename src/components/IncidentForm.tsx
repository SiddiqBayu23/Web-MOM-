import React from 'react';
import {
  FileText,
  Clock3,
  TrendingDown,
  Bug,
  ListOrdered,
  Wrench,
  CalendarCheck,
  Search,
  Check,
} from 'lucide-react';
import { FormSection, IncidentReport } from '../types/incident';
import {
  DescriptionSection,
  ExecutiveSection,
  ImpactSection,
  RootCauseSection,
} from './form/BasicSections';
import { TimelineSection } from './form/TimelineSection';
import { SimpleRowsSection } from './form/SimpleRowsSection';

interface IncidentFormProps {
  report: IncidentReport;
  activeSection: FormSection;
  onSectionChange: (section: FormSection) => void;
  onChange: (patch: Partial<IncidentReport>) => void;
}

interface NavItem {
  id: FormSection;
  label: string;
  icon: React.ReactNode;
  count?: number;
}

export const IncidentForm: React.FC<IncidentFormProps> = ({
  report,
  activeSection,
  onSectionChange,
  onChange,
}) => {
  const navItems: NavItem[] = [
    { id: 'executive', label: 'Executive Summary', icon: <FileText className="w-4 h-4" /> },
    { id: 'description', label: 'Description', icon: <Clock3 className="w-4 h-4" /> },
    { id: 'impact', label: 'Impact Analysis', icon: <TrendingDown className="w-4 h-4" /> },
    {
      id: 'symptoms',
      label: 'Symptoms/Finding',
      icon: <Bug className="w-4 h-4" />,
      count: report.symptoms_findings.length,
    },
    {
      id: 'chronology',
      label: 'Chronology OF Events',
      icon: <ListOrdered className="w-4 h-4" />,
      count: report.chronology_events.length,
    },
    {
      id: 'actions',
      label: 'Action',
      icon: <Wrench className="w-4 h-4" />,
      count: report.actions.length,
    },
    {
      id: 'next_actions',
      label: 'Next Actions',
      icon: <CalendarCheck className="w-4 h-4" />,
      count: report.next_actions.length,
    },
    { id: 'root_cause', label: 'Root Cause', icon: <Search className="w-4 h-4" /> },
  ];

  const currentIndex = navItems.findIndex((n) => n.id === activeSection);

  const renderSection = () => {
    switch (activeSection) {
      case 'executive':
        return <ExecutiveSection report={report} onChange={onChange} />;
      case 'description':
        return <DescriptionSection report={report} onChange={onChange} />;
      case 'impact':
        return <ImpactSection report={report} onChange={onChange} />;
      case 'symptoms':
        return (
          <TimelineSection
            title="D. Symptoms/Finding"
            subtitle="Temuan / gejala insiden. Bisa drag-drop urutan, paste screenshot, dan sync ke Chronology."
            kind="symptoms"
            rows={report.symptoms_findings}
            onChange={(rows) =>
              onChange({ symptoms_findings: rows as IncidentReport['symptoms_findings'] })
            }
            onSyncRow={(row) =>
              onChange({
                chronology_events: [
                  ...report.chronology_events,
                  { ...row, id: crypto.randomUUID() },
                ],
              })
            }
          />
        );
      case 'chronology':
        return (
          <TimelineSection
            title="E. Chronology OF Events"
            subtitle="Urutan kejadian selama bridge. Drag-drop, paste screenshot, dan sync ke Symptoms."
            kind="chronology"
            rows={report.chronology_events}
            onChange={(rows) =>
              onChange({ chronology_events: rows as IncidentReport['chronology_events'] })
            }
            onSyncRow={(row) =>
              onChange({
                symptoms_findings: [
                  ...report.symptoms_findings,
                  { ...row, id: crypto.randomUUID() },
                ],
              })
            }
          />
        );
      case 'actions':
        return (
          <SimpleRowsSection
            title="F. Action"
            subtitle="Tindakan yang dilakukan selama penanganan insiden."
            rows={report.actions}
            onChange={(rows) => onChange({ actions: rows as IncidentReport['actions'] })}
            statuses={['Done', 'In Progress', 'Pending']}
            placeholder="Contoh: Restarted pod axisnet-payment-service..."
          />
        );
      case 'next_actions':
        return (
          <SimpleRowsSection
            title="G. Next Actions"
            subtitle="Rencana tindak lanjut (contoh: nomor PBI)."
            rows={report.next_actions}
            onChange={(rows) => onChange({ next_actions: rows as IncidentReport['next_actions'] })}
            statuses={['Done', 'Open', 'In Progress']}
            placeholder="Contoh: PBI-2026-8841 Implement circuit breaker..."
          />
        );
      case 'root_cause':
        return <RootCauseSection report={report} onChange={onChange} />;
      default:
        return null;
    }
  };

  const goNext = () => {
    if (currentIndex >= 0 && currentIndex < navItems.length - 1) {
      onSectionChange(navItems[currentIndex + 1].id);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4">
      {/* Sidebar */}
      <aside className="lg:w-56 shrink-0">
        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
          {navItems.map((item, idx) => {
            const isActive = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionChange(item.id)}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition text-left ${
                  isActive
                    ? 'bg-[#1E3A5F] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className={isActive ? 'text-white' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span className="flex-1">{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                {idx < currentIndex && !isActive && (
                  <Check className="w-3 h-3 text-emerald-500 lg:hidden" />
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Form panel */}
      <div className="flex-1 min-w-0 bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
        {renderSection()}
        <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            disabled={currentIndex <= 0}
            onClick={() => currentIndex > 0 && onSectionChange(navItems[currentIndex - 1].id)}
            className="px-3 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
          >
            ← Sebelumnya
          </button>
          <span className="text-[11px] text-slate-400">
            Bagian {currentIndex + 1} dari {navItems.length}
          </span>
          <button
            type="button"
            disabled={currentIndex >= navItems.length - 1}
            onClick={goNext}
            className="px-3 py-2 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#162d4a] disabled:opacity-40"
          >
            Selanjutnya →
          </button>
        </div>
      </div>
    </div>
  );
};
