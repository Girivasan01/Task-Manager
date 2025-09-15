import { useEffect, useState } from "react";
import { createTask, getTasks, updateTask } from "../services/api";
import TaskForm from "../components/Tasks/TaskForm.jsx";
import TaskItem from "../components/Tasks/TaskItem.jsx";

export default function CreateTaskView() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await getTasks();
        setTasks(res.data.tasks.filter((t) => !t.isDeleted));
      } catch (e) {
        alert("Failed to load tasks");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleCreate = async (data) => {
    const res = await createTask(data);
    setTasks((prev) => [res.data.task, ...prev]);
  };

  const handleToggleStatus = async (task) => {
    const next =
      task.status === "todo"
        ? "in_progress"
        : task.status === "in_progress"
        ? "done"
        : "todo";
    const res = await updateTask(task._id, { status: next });
    setTasks((prev) => prev.map((t) => (t._id === task._id ? res.data.task : t)));
  };

  return (
    <div className="space-y-6">
      <TaskForm onCreate={handleCreate} />
      <section>
        <h2 className="text-xl font-semibold mb-3">Your tasks</h2>
        {loading ? (
          <div>Loading...</div>
        ) : tasks.length === 0 ? (
          <div className="text-gray-600">No tasks yet. Create one!</div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
             <TaskItem
  key={task._id}
  task={task}
  readOnly={true}
/>

            ))}
          </div>
        )}
      </section>
    </div>
  );
}
