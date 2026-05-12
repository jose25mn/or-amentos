"use client";

export function Dialog({
  open,
  title,
  description,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-lg rounded-2xl border bg-[var(--card)] p-6 shadow-xl">
        <div className="mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          {description ? <p className="text-sm text-[var(--muted-foreground)]">{description}</p> : null}
        </div>
        {children}
        <button className="sr-only" type="button" onClick={onClose}>
          Fechar
        </button>
      </div>
    </div>
  );
}
