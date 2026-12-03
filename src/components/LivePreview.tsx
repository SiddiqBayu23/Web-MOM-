import React from 'react';
import { IncidentReport } from '../types/incident';
import { calculateDuration } from '../utils/dateUtils';

interface LivePreviewProps {
  report: IncidentReport;
}

export const LivePreview: React.FC<LivePreviewProps> = ({ report }) => {
  const duration = calculateDuration(report.start_datetime, report.resolve_datetime);

  const renderMultiline = (text: string, monospace = false) => {
    const content = text?.trim() ? text : '—';
    return (
      <div
        className={`whitespace-pre-wrap break-words text-[12px] leading-relaxed ${
          monospace ? 'font-mono bg-slate-50 p-2 rounded border border-slate-200 text-[11px]' : ''
        }`}
      >
        {content}
      </div>
    );
  };

  return (
    <div className="print-only-container bg-white text-slate-900 shadow-md border border-slate-300 rounded-md p-6 md:p-8 max-w-[900px] mx-auto font-sans">
      {/* Document Title */}
      <h1 className="text-center text-xl font-bold tracking-wide text-[#1E3A5F] mb-5 uppercase">
        INCIDENT REPORT
      </h1>

      {/* A. Executive Summary (4 Columns) */}
      <table className="w-full border-collapse border border-slate-600 mb-4 text-left">
        <thead>
          <tr>
            <th
              colSpan={4}
              className="bg-[#1E3A5F] text-white font-bold text-xs uppercase tracking-wider px-3 py-2 border border-slate-600"
            >
              Executive Summary
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="w-[22%] bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300 align-top">
              Ticket #
            </td>
            <td colSpan={3} className="w-[78%] px-3 py-2 border border-slate-300 text-xs font-medium">
              {report.ticket_number || '—'}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300 align-top">
              Incident Description
            </td>
            <td colSpan={3} className="px-3 py-2 border border-slate-300 text-xs font-medium">
              {report.incident_description || '—'}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300 align-top">
              Key actions
            </td>
            <td colSpan={3} className="px-3 py-2 border border-slate-300">
              {renderMultiline(report.key_actions)}
            </td>
          </tr>
          <tr>
            <td className="w-[22%] bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              RCA Owner(s)
            </td>
            <td className="w-[28%] px-3 py-2 border border-slate-300 text-xs">
              {report.rca_owners || '—'}
            </td>
            <td className="w-[22%] bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              Severity
            </td>
            <td className="w-[28%] px-3 py-2 border border-slate-300 text-xs font-semibold">
              {report.severity || '—'}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              Email
            </td>
            <td className="px-3 py-2 border border-slate-300 text-xs break-all">
              {report.email_subject || '—'}
            </td>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              Report Delivery Date
            </td>
            <td className="px-3 py-2 border border-slate-300 text-xs">
              {report.report_delivery_date || '—'}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              Room
            </td>
            <td className="px-3 py-2 border border-slate-300 text-xs">
              {report.room || '—'}
            </td>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              DOX / NON DOX
            </td>
            <td className="px-3 py-2 border border-slate-300 text-xs">
              {report.dox_type || '—'}
            </td>
          </tr>
        </tbody>
      </table>

      {/* B. Description (4 Columns) */}
      <table className="w-full border-collapse border border-slate-600 mb-4 text-left">
        <thead>
          <tr>
            <th
              colSpan={4}
              className="bg-[#1E3A5F] text-white font-bold text-xs uppercase tracking-wider px-3 py-2 border border-slate-600"
            >
              Description
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="w-[22%] bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              Start Date/Time
            </td>
            <td className="w-[28%] px-3 py-2 border border-slate-300 text-xs">
              {report.start_datetime || '—'}
            </td>
            <td className="w-[22%] bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              Resolve Date/Time
            </td>
            <td className="w-[28%] px-3 py-2 border border-slate-300 text-xs">
              {report.resolve_datetime || '—'}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300">
              Incident Duration
            </td>
            <td colSpan={3} className="px-3 py-2 border border-slate-300 text-xs font-medium">
              {duration}
            </td>
          </tr>
        </tbody>
      </table>

      {/* C. Impact Analysis (2 Columns) */}
      <table className="w-full border-collapse border border-slate-600 mb-4 text-left">
        <thead>
          <tr>
            <th
              colSpan={2}
              className="bg-[#1E3A5F] text-white font-bold text-xs uppercase tracking-wider px-3 py-2 border border-slate-600"
            >
              Impact Analysis
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="w-[25%] bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300 align-top">
              Business Impact
            </td>
            <td className="w-[75%] px-3 py-2 border border-slate-300">
              {renderMultiline(report.business_impact)}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300 align-top">
              Operational Impact
            </td>
            <td className="px-3 py-2 border border-slate-300">
              {renderMultiline(report.operational_impact)}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300 align-top">
              Ticket Impacted
            </td>
            <td className="px-3 py-2 border border-slate-300 text-xs">
              {report.tickets_impacted.length > 0 ? report.tickets_impacted.join(', ') : '—'}
            </td>
          </tr>
        </tbody>
      </table>

      {/* D. Symptoms/Finding (2 Columns: 25% / 75%) */}
      <table className="w-full border-collapse border border-slate-600 mb-4 text-left">
        <thead>
          <tr>
            <th
              colSpan={2}
              className="bg-[#1E3A5F] text-white font-bold text-xs uppercase tracking-wider px-3 py-2 border border-slate-600"
            >
              Symptoms/Finding
            </th>
          </tr>
        </thead>
        <tbody>
          {report.symptoms_findings.length === 0 ? (
            <tr>
              <td className="w-[25%] bg-slate-100 text-xs px-3 py-2 border border-slate-300">—</td>
              <td className="w-[75%] text-xs px-3 py-2 border border-slate-300 text-slate-400">
                No symptoms recorded.
              </td>
            </tr>
          ) : (
            report.symptoms_findings.map((row) => (
              <tr key={row.id}>
                <td className="w-[25%] bg-slate-100 px-3 py-2 border border-slate-300 align-top text-xs">
                  <div className="font-bold text-slate-900">{row.datetime || '—'}</div>
                  {row.pic && <div className="text-slate-600 mt-1">PIC: {row.pic}</div>}
                </td>
                <td className="w-[75%] px-3 py-2 border border-slate-300 align-top">
                  {renderMultiline(row.description, row.isMonospace)}
                  {row.screenshots?.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {row.screenshots.map((img) => (
                        <img
                          key={img.id}
                          src={img.url}
                          alt={img.name}
                          className="max-w-full h-auto rounded border border-slate-200"
                        />
                      ))}
                    </div>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* E. Chronology OF Events (2 Columns: 25% / 75%) */}
      <table className="w-full border-collapse border border-slate-600 mb-4 text-left">
        <thead>
          <tr>
            <th
              colSpan={2}
              className="bg-[#1E3A5F] text-white font-bold text-xs uppercase tracking-wider px-3 py-2 border border-slate-600"
            >
              Chronology OF Events
            </th>
          </tr>
        </thead>
        <tbody>
          {report.chronology_events.length === 0 ? (
            <tr>
              <td className="w-[25%] bg-slate-100 text-xs px-3 py-2 border border-slate-300">—</td>
              <td className="w-[75%] text-xs px-3 py-2 border border-slate-300 text-slate-400">
                No chronology events recorded.
              </td>
            </tr>
          ) : (
            report.chronology_events.map((row) => (
              <tr key={row.id}>
                <td className="w-[25%] bg-slate-100 px-3 py-2 border border-slate-300 align-top text-xs">
                  <div className="font-bold text-slate-900">{row.datetime || '—'}</div>
                  {row.pic && <div className="text-slate-600 mt-1">PIC: {row.pic}</div>}
                </td>
                <td className="w-[75%] px-3 py-2 border border-slate-300 align-top">
                  {renderMultiline(row.description, row.isMonospace)}
                  {row.screenshots?.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {row.screenshots.map((img) => (
                        <img
                          key={img.id}
                          src={img.url}
                          alt={img.name}
                          className="max-w-full h-auto rounded border border-slate-200"
                        />
                      ))}
                    </div>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* F. Action (2 Columns: 25% / 75%) */}
      <table className="w-full border-collapse border border-slate-600 mb-4 text-left">
        <thead>
          <tr>
            <th
              colSpan={2}
              className="bg-[#1E3A5F] text-white font-bold text-xs uppercase tracking-wider px-3 py-2 border border-slate-600"
            >
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {report.actions.length === 0 ? (
            <tr>
              <td className="w-[25%] bg-slate-100 text-xs px-3 py-2 border border-slate-300">—</td>
              <td className="w-[75%] text-xs px-3 py-2 border border-slate-300 text-slate-400">
                No actions recorded.
              </td>
            </tr>
          ) : (
            report.actions.map((row) => (
              <tr key={row.id}>
                <td className="w-[25%] bg-slate-100 px-3 py-2 border border-slate-300 align-top text-xs">
                  <div className="font-bold text-slate-900">{row.datetime || '—'}</div>
                  {row.pic && <div className="text-slate-600 mt-1">PIC: {row.pic}</div>}
                  <div
                    className={`mt-1 font-semibold ${
                      row.status === 'Done'
                        ? 'text-emerald-700'
                        : row.status === 'In Progress'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    Status: {row.status}
                  </div>
                </td>
                <td className="w-[75%] px-3 py-2 border border-slate-300 align-top">
                  {renderMultiline(row.description)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* G. Next Actions (2 Columns: 25% / 75%) */}
      <table className="w-full border-collapse border border-slate-600 mb-4 text-left">
        <thead>
          <tr>
            <th
              colSpan={2}
              className="bg-[#1E3A5F] text-white font-bold text-xs uppercase tracking-wider px-3 py-2 border border-slate-600"
            >
              Next Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {report.next_actions.length === 0 ? (
            <tr>
              <td className="w-[25%] bg-slate-100 text-xs px-3 py-2 border border-slate-300">—</td>
              <td className="w-[75%] text-xs px-3 py-2 border border-slate-300 text-slate-400">
                No next actions recorded.
              </td>
            </tr>
          ) : (
            report.next_actions.map((row) => (
              <tr key={row.id}>
                <td className="w-[25%] bg-slate-100 px-3 py-2 border border-slate-300 align-top text-xs">
                  <div className="font-bold text-slate-900">{row.datetime || '—'}</div>
                  {row.pic && <div className="text-slate-600 mt-1">PIC: {row.pic}</div>}
                  <div
                    className={`mt-1 font-semibold ${
                      row.status === 'Done'
                        ? 'text-emerald-700'
                        : row.status === 'In Progress'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    Status: {row.status}
                  </div>
                </td>
                <td className="w-[75%] px-3 py-2 border border-slate-300 align-top">
                  {renderMultiline(row.description)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* H. Root Cause & Related Incidents */}
      <table className="w-full border-collapse border border-slate-600 text-left">
        <thead>
          <tr>
            <th
              colSpan={2}
              className="bg-[#1E3A5F] text-white font-bold text-xs uppercase tracking-wider px-3 py-2 border border-slate-600"
            >
              Root Cause &amp; Related Incidents
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="w-[25%] bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300 align-top">
              Root Cause
            </td>
            <td className="w-[75%] px-3 py-2 border border-slate-300">
              {renderMultiline(report.root_cause)}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-semibold text-xs px-3 py-2 border border-slate-300 align-top">
              Related Incidents
            </td>
            <td className="px-3 py-2 border border-slate-300">
              {renderMultiline(report.related_incidents || '—')}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};
