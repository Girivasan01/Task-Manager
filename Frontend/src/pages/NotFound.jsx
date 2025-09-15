import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold mb-2">Page not found</h1>
      <Link to="/" className="text-blue-600 hover:underline">Go home</Link>
    </div>
  );
}
