import { useState } from "react";
import { useAuthContext } from "../hooks/useAuth.jsx";
import CreateTaskView from "./CreateTaskView.jsx";
import Dashboard from "./Dashboard.jsx";

export default function Main() {
  const [tab, setTab] = useState("create");
  const { logout } = useAuthContext();

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 bg-white border-r flex flex-col justify-between">
        <div className="p-4">
          <h2 className="text-2xl font-bold mb-6 text-blue-700">Task Manager</h2>
          <nav className="flex flex-col gap-2">
            <button
              onClick={() => setTab("create")}
              className={`text-left px-3 py-2 rounded ${
                tab === "create"
                  ? "bg-blue-600 text-white"
                  : "hover:bg-gray-100 text-gray-800"
              }`}
            >
              Create Task
            </button>
            <button
              onClick={() => setTab("dashboard")}
              className={`text-left px-3 py-2 rounded ${
                tab === "dashboard"
                  ? "bg-blue-600 text-white"
                  : "hover:bg-gray-100 text-gray-800"
              }`}
            >
              Dashboard
            </button>
          </nav>
        </div>

        <div className="p-4 border-t">
          <button
            onClick={logout}
            className="w-full text-left px-3 py-2 rounded text-red-600 hover:bg-red-50"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 bg-gray-50">
        {tab === "create" ? <CreateTaskView /> : <Dashboard />}
      </main>
    </div>
  );
}
