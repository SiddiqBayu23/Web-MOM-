import React, { useState } from 'react';
import { X, Key, Save } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  geminiKey: string;
  onSaveGeminiKey: (key: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  geminiKey,
  onSaveGeminiKey,
}) => {
  const [keyInput, setKeyInput] = useState(geminiKey);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveGeminiKey(keyInput.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-[#1E3A5F] text-white">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <Key className="w-4 h-4" />
            Pengaturan AI &amp; Integrasi
          </h2>
          <button onClick={onClose} className="text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Gemini API Key (Opsional)
            </label>
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
            />
            <p className="text-[11px] text-slate-500 mt-1.5">
              Disimpan secara lokal di browser Anda (<code>localStorage</code>) untuk fitur{' '}
              <strong>Generate AI Summary</strong>.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 text-xs font-medium bg-[#1E3A5F] text-white rounded-lg hover:bg-[#162d4a] flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
