import { useEffect, useMemo, useState } from 'react';
import { createTask, deleteTask, getTasks, undoDelete, updateTask } from '../services/api';
import TaskForm from '../components/Tasks/TaskForm.jsx';
import TaskList from '../components/Tasks/TaskList.jsx';

function UndoToast({ visible, message, onUndo, onClose, remainingMs }) {
  if (!visible) return null;
  const seconds = Math.max(0, Math.round(remainingMs / 1000));
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-gray-900 text-white rounded shadow px-4 py-3 flex items-center gap-4">
      <span>{message} • {seconds}s</span>
      <button onClick={onUndo} className="bg-white text-gray-900 rounded px-3 py-1">Undo</button>
      <button onClick={onClose} className="text-gray-300 hover:text-white">Dismiss</button>
    </div>
  );
}

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [toast, setToast] = useState({ visible: false, taskId: null, deadline: null, message: '' });
  const [loading, setLoading] = useState(true);

  const remainingMs = useMemo(() => {
    if (!toast.visible || !toast.deadline) return 0;
    return Math.max(0, new Date(toast.deadline).getTime() - Date.now());
  }, [toast]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getTasks();
        setTasks(res.data.tasks);
      } catch (e) {
        alert(e.response?.data?.error || 'Failed to load tasks');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!toast.visible) return;
    const id = setInterval(() => setToast((t) => ({ ...t })), 500);
    return () => clearInterval(id);
  }, [toast.visible]);

  const handleCreate = async (data) => {
    const res = await createTask(data);
    setTasks((prev) => [res.data.task, ...prev]);
  };

  const handleToggleStatus = async (task) => {
    const next =
      task.status === 'todo' ? 'in_progress' :
      task.status === 'in_progress' ? 'done' : 'todo';
    const res = await updateTask(task._id, { status: next });
    setTasks((prev) => prev.map((t) => (t._id === task._id ? res.data.task : t)));
  };

  const handleDelete = async (task) => {
    setTasks((prev) =>
      prev.map((t) => (t._id === task._id ? { ...t, isDeleted: true, deletedAt: new Date().toISOString() } : t))
    );
    try {
      const res = await deleteTask(task._id);
      setToast({
        visible: true,
        taskId: task._id,
        deadline: res.data.undoUntil,
        message: `Task "${task.title}" deleted`,
      });
    } catch (e) {
      setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, isDeleted: false, deletedAt: null } : t)));
      alert(e.response?.data?.error || 'Delete failed');
    }
  };

  const handleUndo = async (task) => {
    try {
      const res = await undoDelete(task._id);
      setTasks((prev) => prev.map((t) => (t._id === task._id ? res.data.task : t)));
      setToast({ visible: false, taskId: null, deadline: null, message: '' });
    } catch (e) {
      alert(e.response?.data?.error || 'Undo failed');
    }
  };

  const handleToastUndo = async () => {
    const task = tasks.find((t) => t._id === toast.taskId);
    if (!task) return setToast({ visible: false, taskId: null, deadline: null, message: '' });
    await handleUndo(task);
  };

  const handleToastClose = () => setToast({ visible: false, taskId: null, deadline: null, message: '' });

  useEffect(() => {
    if (!toast.visible) return;
    const deadlineMs = new Date(toast.deadline).getTime();
    const now = Date.now();
    const timeout = Math.max(0, deadlineMs - now);
    const id = setTimeout(() => setToast({ visible: false, taskId: null, deadline: null, message: '' }), timeout);
    return () => clearTimeout(id);
  }, [toast]);

  const visibleTasks = tasks.filter((t) => !t.isDeleted);

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xl font-semibold mb-3">Your tasks</h2>
        {loading ? (
          <div>Loading...</div>
        ) : (
          <TaskList tasks={visibleTasks} onDelete={handleDelete} onUndo={handleUndo} onToggleStatus={handleToggleStatus} />
        )}
      </section>
      <UndoToast
        visible={toast.visible}
        message={toast.message}
        remainingMs={remainingMs}
        onUndo={handleToastUndo}
        onClose={handleToastClose}
      />
    </div>
  );
}
