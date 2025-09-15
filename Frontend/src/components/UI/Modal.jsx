export default function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded shadow max-w-lg w-full mx-4">
        <div className="border-b px-4 py-3 font-semibold">{title}</div>
        <div className="p-4">{children}</div>
        {footer && <div className="border-t px-4 py-3 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}
