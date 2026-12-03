import React, { useState } from 'react';
import { Plus, Trash2, GripVertical, ArrowUpDown } from 'lucide-react';
import { ActionRow, NextActionRow } from '../../types/incident';
import { compareTimestamps, getNowFormatted } from '../../utils/dateUtils';
import { NowButton, SectionTitle, TextArea, TextInput } from './ui';

type SimpleRow = ActionRow | NextActionRow;
type StatusValue = ActionRow['status'] | NextActionRow['status'];

interface SimpleRowsSectionProps {
  title: string;
  subtitle: string;
  rows: SimpleRow[];
  onChange: (rows: SimpleRow[]) => void;
  statuses: StatusValue[];
  placeholder?: string;
}

export const SimpleRowsSection: React.FC<SimpleRowsSectionProps> = ({
  title,
  subtitle,
  rows,
  onChange,
  statuses,
  placeholder,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const addRow = () =>
    onChange([
      ...rows,
      {
        id: crypto.randomUUID(),
        datetime: getNowFormatted(),
        pic: '',
        status: statuses[0],
        description: '',
      } as SimpleRow,
    ]);

  const updateRow = (id: string, patch: Partial<SimpleRow>) => {
    onChange(rows.map((r) => (r.id === id ? ({ ...r, ...patch } as SimpleRow) : r)));
  };

  const removeRow = (id: string) => onChange(rows.filter((r) => r.id !== id));

  const sortByTimestamp = () => {
    onChange([...rows].sort((a, b) => compareTimestamps(a.datetime, b.datetime)));
  };

  const onDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }
    const next = [...rows];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, moved);
    onChange(next);
    setDragIndex(null);
    setOverIndex(null);
  };

  const statusStyle = (status: string) => {
    if (status === 'Done') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'In Progress') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <SectionTitle title={title} subtitle={subtitle} />
        <div className="flex gap-1.5 shrink-0">
          <button
            type="button"
            onClick={sortByTimestamp}
            disabled={rows.length < 2}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
          >
            <ArrowUpDown className="w-3.5 h-3.5" /> Sort
          </button>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] rounded-lg hover:bg-[#162d4a]"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Baris
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="border-2 border-dashed border-slate-300 rounded-xl py-10 text-center">
          <p className="text-sm text-slate-500">Belum ada data {title.toLowerCase()}.</p>
          <button
            type="button"
            onClick={addRow}
            className="mt-2 text-xs font-semibold text-[#1E3A5F] hover:underline"
          >
            + Tambah baris pertama
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row, index) => (
            <div
              key={row.id}
              onDragOver={(e) => {
                e.preventDefault();
                setOverIndex(index);
              }}
              onDrop={() => onDrop(index)}
              className={`rounded-xl border bg-white p-3 transition ${
                overIndex === index && dragIndex !== null
                  ? 'border-[#1E3A5F] ring-2 ring-[#1E3A5F]/20'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <span
                    draggable
                    onDragStart={() => setDragIndex(index)}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setOverIndex(null);
                    }}
                    className="cursor-grab active:cursor-grabbing text-slate-400"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    #{index + 1}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeRow(row.id)}
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                  title="Hapus baris"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Date/Time
                  </label>
                  <div className="flex gap-1.5">
                    <TextInput
                      value={row.datetime}
                      onChange={(e) => updateRow(row.id, { datetime: e.target.value })}
                      placeholder="05-11-2026 14:15"
                      className="font-mono text-xs"
                    />
                    <NowButton onSet={(v) => updateRow(row.id, { datetime: v })} />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    PIC
                  </label>
                  <TextInput
                    value={row.pic}
                    onChange={(e) => updateRow(row.id, { pic: e.target.value })}
                    placeholder="Rizky (Cloud Ops)"
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    value={row.status}
                    onChange={(e) => updateRow(row.id, { status: e.target.value as StatusValue })}
                    className={`w-full px-3 py-2 text-xs font-semibold border rounded-lg ${statusStyle(
                      row.status
                    )}`}
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Action Description
                </label>
                <TextArea
                  rows={2}
                  value={row.description}
                  onChange={(e) => updateRow(row.id, { description: e.target.value })}
                  placeholder={placeholder || 'Deskripsi tindakan...'}
                  className="text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
