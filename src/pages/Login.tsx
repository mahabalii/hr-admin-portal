import { useContext, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Sun, Moon } from "lucide-react";
import type { AppDispatch } from "../store/store";
import { setUser } from "../store/slices/authSlice";
import { loginUser } from "../services/authService";
import { ThemeContext } from "../context/ThemeContext";
import "../App.css";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordInputRef = useRef<HTMLInputElement>(null);

  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const themeContext = useContext(ThemeContext);
  if (!themeContext) {
    throw new Error("ThemeProvider is missing");
  }
  const { theme, toggleTheme } = themeContext;

  const handleUsernameKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      passwordInputRef.current?.focus();
    }
  };

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!username.trim() || !password) {
      setError("Username and password are required");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const result = await loginUser({ username, password });

      dispatch(
        setUser({
          user: result.user,
          token: result.token,
        })
      );

      navigate("/dashboard");
    } catch {
      setError("Invalid username or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Theme Toggle Button */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={
          theme === "light" ? "Switch to dark mode" : "Switch to light mode"
        }
        title={
          theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"
        }
        style={{
          position: "absolute",
          top: "20px",
          right: "20px",
          zIndex: 10,
          width: "40px",
          height: "40px",
          padding: 0,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--bg-surface)",
          color: theme === "dark" ? "#fbbf24" : "var(--text-secondary)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-md)",
          boxShadow: "var(--shadow-xs)",
          cursor: "pointer",
        }}
      >
        {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
      </button>

      <form className="login-box" onSubmit={handleLogin}>
        <h1>HR Admin Portal</h1>
        <p>Login to your account</p>

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={handleUsernameKeyDown}
          autoFocus
        />

        <div style={{ position: "relative", width: "100%" }}>
          <input
            ref={passwordInputRef}
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError("");
            }}
            style={{ width: "100%", paddingRight: "42px" }}
          />

          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            style={{
              position: "absolute",
              right: "12px",
              top: "50%",
              transform: "translateY(-50%)",
              width: "auto",
              padding: 0,
              margin: 0,
              background: "transparent",
              border: "none",
              boxShadow: "none",
              cursor: "pointer",
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}

export default Login;