import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../hooks/useAuth.jsx";
import LoginForm from "../components/Auth/LoginForm.jsx";
import RegisterForm from "../components/Auth/RegisterForm.jsx";

export default function LoginPage() {
  const { login, register } = useAuthContext();
  const [mode, setMode] = useState("login");
  const nav = useNavigate();

  const onLogin = async (email, password) => {
    await login(email, password);
    nav("/main");
    setTimeout(() => window.location.reload(), 5000);
  };

  const onRegister = async (name, email, password) => {
    await register(name, email, password);
    nav("/main");
    setTimeout(() => window.location.reload(), 5000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
      <div className="bg-white text-gray-800 rounded-xl shadow-xl w-full max-w-md p-8 animate-fade-in">
        <h1 className="text-3xl font-bold mb-6 text-center">
          {mode === "login" ? "Welcome Back 👋" : "Create Your Account"}
        </h1>

        {mode === "login" ? (
          <LoginForm onLogin={onLogin} />
        ) : (
          <RegisterForm onRegister={onRegister} />
        )}

        <div className="mt-6 text-sm text-center">
          {mode === "login" ? (
            <span>
              New here?{" "}
              <button
                className="text-blue-600 hover:underline font-medium"
                onClick={() => setMode("register")}
              >
                Sign up
              </button>
            </span>
          ) : (
            <span>
              Already have an account?{" "}
              <button
                className="text-blue-600 hover:underline font-medium"
                onClick={() => setMode("login")}
              >
                Log in
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
