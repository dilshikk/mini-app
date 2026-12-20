type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  hint?: string;
  multiline?: boolean;
  numeric?: boolean;
  maxLength?: number;
};

/** Поле формы товара или категории в админке (задача #6). */
export default function CatalogField({ label, value, onChange, invalid = false, hint, multiline, numeric, maxLength }: Props) {
  const cls = `mt-1 w-full rounded-2xl border bg-cocoa-50 px-4 py-2.5 text-[15px] outline-none focus:border-cocoa ${
    invalid ? 'border-rust' : 'border-transparent'
  }`;
  return (
    <label className="block">
      <span className="text-[12px] font-semibold text-cocoa-500">{label}</span>
      {multiline ? (
        <textarea
          rows={3}
          value={value}
          maxLength={maxLength}
          aria-invalid={invalid}
          onChange={(e) => onChange(e.target.value)}
          className={`${cls} resize-y`}
        />
      ) : (
        <input
          type="text"
          inputMode={numeric ? 'numeric' : undefined}
          value={value}
          maxLength={maxLength}
          aria-invalid={invalid}
          onChange={(e) => onChange(e.target.value)}
          className={`${cls} font-semibold`}
        />
      )}
      {hint && <span className="block pt-1 text-[12px] text-cocoa-500">{hint}</span>}
    </label>
  );
}
