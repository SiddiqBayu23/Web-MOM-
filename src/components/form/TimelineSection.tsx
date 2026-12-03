import React, { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  GripVertical,
  ImagePlus,
  ArrowRightLeft,
  ArrowUpDown,
  Code2,
  Loader2,
  X,
} from 'lucide-react';
import { EvidenceImage, SymptomFindingRow, ChronologyEventRow } from '../../types/incident';
import { compareTimestamps, getNowFormatted } from '../../utils/dateUtils';
import { uploadEvidenceImage } from '../../utils/imageUtils';
import { NowButton, SectionTitle, TextArea, TextInput } from './ui';

type TimelineRow = SymptomFindingRow | ChronologyEventRow;

interface TimelineSectionProps {
  title: string;
  subtitle: string;
  rows: TimelineRow[];
  onChange: (rows: TimelineRow[]) => void;
  kind: 'symptoms' | 'chronology';
  onSyncRow: (row: TimelineRow) => void;
}

export const TimelineSection: React.FC<TimelineSectionProps> = ({
  title,
  subtitle,
  rows,
  onChange,
  kind,
  onSyncRow,
}) => {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const createRow = (): TimelineRow => ({
    id: crypto.randomUUID(),
    datetime: getNowFormatted(),
    pic: '',
    description: '',
    isMonospace: false,
    screenshots: [],
  });

  const addRow = () => onChange([...rows, createRow()]);

  const updateRow = (id: string, patch: Partial<TimelineRow>) => {
    onChange(rows.map((r) => (r.id === id ? ({ ...r, ...patch } as TimelineRow) : r)));
  };

  const removeRow = (id: string) => onChange(rows.filter((r) => r.id !== id));

  const sortByTimestamp = () => {
    onChange([...rows].sort((a, b) => compareTimestamps(a.datetime, b.datetime)));
  };

  const handleFiles = async (rowId: string, files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;
    setUploadingId(rowId);
    try {
      const uploaded: EvidenceImage[] = [];
      for (const file of imageFiles) {
        uploaded.push(await uploadEvidenceImage(file));
      }
      onChange(
        rows.map((r) =>
          r.id === rowId ? { ...r, screenshots: [...r.screenshots, ...uploaded] } : r
        )
      );
    } catch (err) {
      console.error('Upload failed:', err);
      alert('Gagal mengunggah gambar. Silakan coba lagi.');
    } finally {
      setUploadingId(null);
    }
  };

  const handlePaste = async (
    e: React.ClipboardEvent<HTMLTextAreaElement>,
    rowId: string
  ) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      await handleFiles(rowId, files);
    }
  };

  const removeScreenshot = (rowId: string, imageId: string) => {
    onChange(
      rows.map((r) =>
        r.id === rowId
          ? { ...r, screenshots: r.screenshots.filter((img) => img.id !== imageId) }
          : r
      )
    );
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

  const isChronology = kind === 'chronology';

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
            title="Urutkan otomatis berdasarkan timestamp"
          >
            <ArrowUpDown className="w-3.5 h-3.5" /> Sort by Timestamp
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
        <div className="space-y-3">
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
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <span
                    draggable
                    onDragStart={() => setDragIndex(index)}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setOverIndex(null);
                    }}
                    className="cursor-grab active:cursor-grabbing text-slate-400"
                    title="Drag untuk mengurutkan"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    #{index + 1}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSyncRow(row)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded hover:bg-indigo-100"
                    title={isChronology ? 'Salin ke Symptoms/Finding' : 'Salin ke Chronology'}
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                    {isChronology ? 'Sync to Symptoms' : 'Sync to Chronology'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                    title="Hapus baris"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Date/Time (DD-MM-YYYY HH:mm)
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
                    PIC (opsional)
                  </label>
                  <TextInput
                    value={row.pic}
                    onChange={(e) => updateRow(row.id, { pic: e.target.value })}
                    placeholder="Pak Daus (BSS team)"
                    className="text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Description / Log Snippet
                  </label>
                  <button
                    type="button"
                    onClick={() => updateRow(row.id, { isMonospace: !row.isMonospace })}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded border ${
                      row.isMonospace
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                    title="Toggle format monospace untuk log/JSON"
                  >
                    <Code2 className="w-3 h-3" /> Monospace
                  </button>
                </div>
                <TextArea
                  rows={3}
                  value={row.description}
                  onChange={(e) => updateRow(row.id, { description: e.target.value })}
                  onPaste={(e) => handlePaste(e, row.id)}
                  placeholder="Tempel screenshot dengan Ctrl+V di sini, atau ketik temuan/log..."
                  className={`text-xs ${row.isMonospace ? 'font-mono bg-slate-50' : ''}`}
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Tip: klik area teks lalu tekan Ctrl+V untuk menempel screenshot dari clipboard.
                </p>
              </div>

              {/* Screenshots */}
              <div className="mt-2">
                <div className="flex flex-wrap gap-2">
                  {row.screenshots.map((img) => (
                    <div
                      key={img.id}
                      className="relative group w-24 h-20 rounded border border-slate-200 overflow-hidden bg-slate-50"
                    >
                      <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeScreenshot(row.id, img.id)}
                        className="absolute top-1 right-1 p-0.5 bg-black/60 text-white rounded-full opacity-0 group-hover:opacity-100 transition"
                        title="Hapus gambar"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => fileInputRefs.current[row.id]?.click()}
                    disabled={uploadingId === row.id}
                    className="w-24 h-20 rounded border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-500 hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition disabled:opacity-50"
                  >
                    {uploadingId === row.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <ImagePlus className="w-4 h-4" />
                        <span className="text-[10px] mt-1">Upload</span>
                      </>
                    )}
                  </button>
                  <input
                    ref={(el) => {
                      fileInputRefs.current[row.id] = el;
                    }}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) handleFiles(row.id, e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
