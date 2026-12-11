export function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  return (
    <div className={`toast toast--${toast.type || 'info'}`} role="status">
      <span>{toast.message}</span>
      <button
        type="button"
        className="btn btn--ghost btn--icon"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        ✕
      </button>
    </div>
  );
}
