import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    // Priority: saved preference -> logged-in user's saved theme -> OS preference
    const stored = localStorage.getItem("lms_theme");
    if (stored) return stored;

    const storedUser = localStorage.getItem("lms_user");
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed?.theme) return parsed.theme;
      } catch {
        // ignore malformed cache
      }
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("lms_theme", theme);
  }, [theme]);

  const toggleTheme = async () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);

    // Best-effort sync to the backend so the preference follows the user
    // across devices; failing silently is fine here (not a critical action)
    try {
      await api.put("/auth/profile", { theme: next });
    } catch {
      // not logged in yet, or request failed - local preference still applies
    }
  };

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
