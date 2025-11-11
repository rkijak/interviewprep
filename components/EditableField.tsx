
import React from 'react';

interface EditableFieldProps {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  placeholder?: string;
  isTextarea?: boolean;
  rows?: number;
  labelClassName?: string;
}

const EditableField: React.FC<EditableFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = '',
  isTextarea = false,
  rows = 3,
  labelClassName = ''
}) => {
  const commonProps = {
    value,
    onChange,
    placeholder,
    className: `w-full bg-slate-700/50 border border-slate-600 rounded-md p-2 text-slate-200 placeholder-slate-400 focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition duration-200`,
  };

  return (
    <div className="mb-4">
      <label className={`block text-sm font-medium text-slate-300 mb-1 ${labelClassName}`}>
        {label}
      </label>
      {isTextarea ? (
        <textarea {...commonProps} rows={rows} />
      ) : (
        <input type="text" {...commonProps} />
      )}
    </div>
  );
};

export default EditableField;
