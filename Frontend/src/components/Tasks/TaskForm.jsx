import { useState } from 'react';
import Button from '../UI/Button.jsx';

export default function TaskForm({ onCreate }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    await onCreate({ title: t, description });
    setTitle('');
    setDescription('');
  };

  return (
    <form onSubmit={submit} className="bg-white p-4 border rounded flex flex-col gap-2">
      <h2 className="font-semibold text-lg">Create task</h2>
      <input
        className="border rounded p-2"
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <textarea
        className="border rounded p-2"
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <Button variant="success" className="self-start">Add</Button>
    </form>
  );
}
