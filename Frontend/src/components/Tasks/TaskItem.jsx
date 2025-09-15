export default function TaskItem({ task, onDelete, onUndo, onToggleStatus, readOnly = false }) {
  const isSoftDeleted = task.isDeleted;
  const badge =
    task.status === "done"
      ? "bg-emerald-100 text-emerald-700"
      : task.status === "in_progress"
      ? "bg-amber-100 text-amber-700"
      : "bg-gray-100 text-gray-700";

  return (
    <div className={`bg-white p-4 border rounded flex items-start justify-between gap-4 ${isSoftDeleted ? 'opacity-60' : ''}`}>
      <div>
        <h3 className="font-semibold">{task.title}</h3>
        {task.description && <p className="text-sm text-gray-600 mt-1">{task.description}</p>}
        <div className="mt-2">
          <span className={`text-xs px-2 py-1 rounded ${badge}`}>{task.status}</span>
        </div>
      </div>

      {!readOnly && (
        <div className="flex items-center gap-2">
          {!isSoftDeleted ? (
            <>
              <button onClick={() => onToggleStatus(task)} className="text-blue-600 hover:underline">Toggle</button>
              <button onClick={() => onDelete(task)} className="text-red-600 hover:underline">Delete</button>
            </>
          ) : (
            <button onClick={() => onUndo(task)} className="text-green-700 hover:underline">Undo</button>
          )}
        </div>
      )}
    </div>
  );
}
