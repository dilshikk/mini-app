type Props = { label: string; checked: boolean; onChange: (checked: boolean) => void };

/** Флажок «Скрыть» в формах товара и категории (задача #6). */
export default function CatalogCheckbox({ label, checked, onChange }: Props) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-cocoa-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 cursor-pointer accent-cocoa"
      />
      {label}
    </label>
  );
}
