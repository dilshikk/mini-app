type Props = { busy: boolean; submitLabel: string; onSubmit: () => void; cancelLabel?: string; onCancel?: () => void };

/** Кнопки «Сохранить» / «Отмена» под формой в админке. */
export default function FormButtons({ busy, submitLabel, onSubmit, cancelLabel, onCancel }: Props) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={onSubmit}
        className="flex-1 cursor-pointer rounded-2xl bg-cocoa py-3 text-sm font-semibold text-white shadow-pop transition active:scale-[0.98] disabled:opacity-60"
      >
        {submitLabel}
      </button>
      {onCancel && cancelLabel && (
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="cursor-pointer rounded-2xl bg-cocoa-100 px-4 py-3 text-sm font-semibold text-cocoa-700 disabled:opacity-60"
        >
          {cancelLabel}
        </button>
      )}
    </div>
  );
}
