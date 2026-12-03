import React, { useState } from 'react';
import { X, MessageSquare, Sparkles, CheckSquare, ArrowRight } from 'lucide-react';
import { ParsedChatMessage } from '../types/incident';
import { parseBridgeChat } from '../utils/chatParser';

interface ChatParserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (items: ParsedChatMessage[]) => void;
}

const SAMPLE_CHAT = `[05/11/2026, 14:18] Pak Daus (BSS team): Grafana alert triggered: Axisnet Purchase SR dropped below 70%. High latency (>15s) on downstream BSS charging API.
[05/11/2026, 14:22] Incident Commander: War room bridge opened in Room HC2. Paged Amdocs Cloud team.
[05/11/2026, 14:25] Rizky (Cloud Ops): ERROR [axisnet-payment-svc] RedisConnectionException: Unable to acquire connection from pool (max=500)
[05/11/2026, 14:50] Rizky (Cloud Ops): Executed rolling restart of axisnet-payment-service pods and scaled replicas from 6 to 12.`;

export const ChatParserModal: React.FC<ChatParserModalProps> = ({
  isOpen,
  onClose,
  onImport,
}) => {
  const [rawChat, setRawChat] = useState('');
  const [parsed, setParsed] = useState<ParsedChatMessage[]>([]);

  if (!isOpen) return null;

  const handleParse = () => {
    const items = parseBridgeChat(rawChat);
    setParsed(items);
  };

  const toggleSelect = (id: string) => {
    setParsed((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const changeTarget = (id: string, target: 'symptoms' | 'chronology' | 'actions') => {
    setParsed((prev) =>
      prev.map((item) => (item.id === id ? { ...item, target } : item))
    );
  };

  const handleImportSelected = () => {
    const selected = parsed.filter((p) => p.selected);
    if (selected.length === 0) return;
    onImport(selected);
    setRawChat('');
    setParsed([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-[#1E3A5F] text-white shrink-0">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            Import dari Chat Bridge (WhatsApp / MS Teams)
          </h2>
          <button onClick={onClose} className="text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Paste Log Obrolan Mentah (WhatsApp / MS Teams)
              </label>
              <button
                type="button"
                onClick={() => setRawChat(SAMPLE_CHAT)}
                className="text-xs text-[#1E3A5F] hover:underline font-medium"
              >
                Isi Contoh Chat
              </button>
            </div>
            <textarea
              rows={5}
              value={rawChat}
              onChange={(e) => setRawChat(e.target.value)}
              placeholder="[05/11/2026, 14:18] Pak Daus (BSS team): Grafana alert triggered..."
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={handleParse}
                disabled={!rawChat.trim()}
                className="px-4 py-2 bg-[#1E3A5F] text-white text-xs font-medium rounded-lg hover:bg-[#162d4a] disabled:opacity-50 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Parse Chat Log
              </button>
            </div>
          </div>

          {parsed.length > 0 && (
            <div className="border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                  Hasil Ekstraksi ({parsed.filter((p) => p.selected).length}/{parsed.length} dipilih)
                </h3>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {parsed.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-lg border text-xs flex items-start gap-3 ${
                      item.selected
                        ? 'bg-slate-50 border-slate-300'
                        : 'bg-white border-slate-200 opacity-60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() => toggleSelect(item.id)}
                      className="mt-1 rounded border-slate-300 text-[#1E3A5F]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-bold text-slate-800">{item.datetime}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-medium">
                          {item.pic}
                        </span>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap break-words">{item.message}</p>
                    </div>
                    <select
                      value={item.target}
                      onChange={(e) =>
                        changeTarget(
                          item.id,
                          e.target.value as 'symptoms' | 'chronology' | 'actions'
                        )
                      }
                      className="px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium"
                    >
                      <option value="symptoms">→ Symptoms/Finding</option>
                      <option value="chronology">→ Chronology</option>
                      <option value="actions">→ Action</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg"
          >
            Tutup
          </button>
          <button
            onClick={handleImportSelected}
            disabled={parsed.filter((p) => p.selected).length === 0}
            className="px-4 py-2 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5"
          >
            Import Terpilih
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
