import { useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setErrorMsg("Username dan password wajib diisi.");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("api/auth/login", {
        username: cleanUsername,
        password,
      });

      localStorage.setItem("token", res.data.token);
      const userRole = String(res.data.user?.role || "").trim();
      localStorage.setItem("role", userRole);
      if (res.data.user?.username) {
        localStorage.setItem("username", String(res.data.user.username).trim());
      }

      if (userRole.toLowerCase() === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error(err);
      if (!err.response) {
        setErrorMsg(
          "Tidak dapat terhubung ke server backend (port 3000). Pastikan server backend berjalan."
        );
      } else {
        setErrorMsg(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Login gagal. Periksa kembali username dan password."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200/80 w-full max-w-md">
        <h1 className="text-3xl font-bold text-center text-slate-900 mb-1">
          Metro Cashier
        </h1>

        <p className="text-center text-slate-500 text-sm mb-6">
          by Rea&apos;s Space Station
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="text"
            name="username"
            placeholder="Username"
            value={username}
            onChange={(e) => {
              setErrorMsg("");
              setUsername(e.target.value);
            }}
            autoComplete="username"
            className="w-full border border-slate-300 px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={password}
            onChange={(e) => {
              setErrorMsg("");
              setPassword(e.target.value);
            }}
            autoComplete="current-password"
            className="w-full border border-slate-300 px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white font-semibold py-3 rounded-xl hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
          >
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
