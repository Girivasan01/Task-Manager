import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, onDelete, onUndo, onToggleStatus }) {
  if (!tasks.length) {
    return <div className="text-gray-600">No tasks yet. Create one!</div>;
  }
  return (
    <div className="space-y-3">
      {tasks.map((task) => (
        <TaskItem
          key={task._id}
          task={task}
          onDelete={onDelete}
          onUndo={onUndo}
          onToggleStatus={onToggleStatus}
        />
      ))}
    </div>
  );
}
