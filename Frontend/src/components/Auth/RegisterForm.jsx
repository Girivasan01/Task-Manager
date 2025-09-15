import { useState } from 'react';
import Button from '../UI/Button.jsx';

export default function RegisterForm({ onRegister }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onRegister(form.name, form.email, form.password);
    } catch (e) {
      alert(e.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        className="w-full border rounded p-2"
        placeholder="Name"
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        required
      />
      <input
        className="w-full border rounded p-2"
        placeholder="Email"
        type="email"
        value={form.email}
        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        required
      />
      <input
        className="w-full border rounded p-2"
        placeholder="Password"
        type="password"
        value={form.password}
        onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        required
      />
      <Button variant="success" disabled={loading}>{loading ? 'Please wait...' : 'Create account'}</Button>
    </form>
  );
}
