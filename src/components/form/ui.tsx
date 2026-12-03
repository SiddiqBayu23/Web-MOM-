import React from 'react';
import { Clock } from 'lucide-react';
import { getNowFormatted } from '../../utils/dateUtils';

interface FieldProps {
  label: string;
  children: React.ReactNode;
  hint?: string;
  required?: boolean;
}

export const Field: React.FC<FieldProps> = ({ label, children, hint, required }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
      {label}
      {required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
    {children}
    {hint && <p className="text-[11px] text-slate-500 mt-1">{hint}</p>}
  </div>
);

const inputClass =
  'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/60 focus:border-[#1E3A5F] transition';

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const TextInput: React.FC<TextInputProps> = ({ className = '', ...props }) => (
  <input {...props} className={`${inputClass} ${className}`} />
);

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const TextArea: React.FC<TextAreaProps> = ({ className = '', ...props }) => (
  <textarea {...props} className={`${inputClass} ${className}`} />
);

interface NowButtonProps {
  onSet: (value: string) => void;
  title?: string;
}

export const NowButton: React.FC<NowButtonProps> = ({ onSet, title = 'Isi waktu sekarang' }) => (
  <button
    type="button"
    onClick={() => onSet(getNowFormatted())}
    title={title}
    className="shrink-0 inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold text-[#1E3A5F] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition"
  >
    <Clock className="w-3.5 h-3.5" />
    Now
  </button>
);

export const SectionTitle: React.FC<{ title: string; subtitle?: string }> = ({
  title,
  subtitle,
}) => (
  <div className="mb-4">
    <h2 className="text-base font-bold text-slate-900">{title}</h2>
    {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
  </div>
);
