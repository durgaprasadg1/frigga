import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useEffect,
  useId,
  useRef,
} from "react";
import { X } from "lucide-react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
};

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  // Default to type="button" so a stray button inside a <form> never submits it.
  return <button type={type} className={`button button-${variant} ${className}`} {...props} />;
}

type FieldProps = { label: string; error?: string; id: string };

export function Input({ label, error, id, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </label>
  );
}

export function Textarea({ label, error, id, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <textarea id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </label>
  );
}

export function Select({ label, error, id, children, ...props }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props}>{children}</select>
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </label>
  );
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Keep the latest callback in a ref so the dialog is opened exactly once,
  // even when the parent passes a new function on every render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      className="modal"
      ref={dialogRef}
      aria-labelledby={titleId}
      // The native "cancel" event fires on Escape; let React state own the close.
      onCancel={(event) => {
        event.preventDefault();
        onCloseRef.current();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onCloseRef.current();
      }}
    >
      <header className="modal-header">
        <h2 id={titleId}>{title}</h2>
        <Button type="button" variant="ghost" aria-label="Close dialog" onClick={onClose}><X size={18} /></Button>
      </header>
      {children}
    </dialog>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = "Confirm", onConfirm, onCancel }: {
  title: string; message: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p>{message}</p>
      <div className="button-row">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="button" variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function Badge({ children, tone = "active" }: { children: ReactNode; tone?: "active" | "returned" | "overdue" | "warning" | "clothing" | "gadget" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function Table({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className="table-scroll"><table className={`data-table ${className}`}>{children}</table></div>;
}

export function Pagination({ page, totalPages, onPageChange }: {
  page: number; totalPages: number; onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <Button variant="secondary" type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</Button>
      <span aria-live="polite">Page {page} of {totalPages}</span>
      <Button variant="secondary" type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Next</Button>
    </nav>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><h2>{title}</h2><p>{description}</p>{action}</div>;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <header className="page-header"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</header>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton ${className}`} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 10 }: { rows?: number }) {
  return <div aria-label="Loading table" role="status" className="skeleton-table">
    {Array.from({ length: rows }, (_, index) => <Skeleton className="skeleton-row" key={index} />)}
  </div>;
}

export function StatCardSkeleton() {
  return <Card className="stat-skeleton"><Skeleton className="skeleton-label" /><Skeleton className="skeleton-number" /></Card>;
}

export function FormSkeleton() {
  return <Card className="form-skeleton"><Skeleton className="skeleton-label" /><Skeleton className="skeleton-input" /><Skeleton className="skeleton-label" /><Skeleton className="skeleton-input" /></Card>;
}
