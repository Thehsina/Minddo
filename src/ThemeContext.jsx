import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext();

const FONT_SIZE_KEY = "minddo.fontSize";
const HAPTICS_KEY = "minddo.hapticsEnabled";

const VALID_FONT_SIZES = ["small", "medium", "large"];

export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem("darkMode");
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const [fontSize, setFontSizeState] = useState(() => {
    try {
      const saved = localStorage.getItem(FONT_SIZE_KEY);
      return VALID_FONT_SIZES.includes(saved) ? saved : "medium";
    } catch {
      return "medium";
    }
  });

  const [hapticsEnabled, setHapticsEnabledState] = useState(() => {
    try {
      const saved = localStorage.getItem(HAPTICS_KEY);
      return saved === null ? true : JSON.parse(saved);
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("darkMode", JSON.stringify(darkMode));
    } catch {
      // ignore storage errors
    }
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    // Update theme-color meta for mobile status bar / TWA
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", darkMode ? "#121218" : "#703ceb");
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(FONT_SIZE_KEY, fontSize);
    } catch {
      // ignore storage errors
    }
    const scaleMap = { small: "0.92", medium: "1", large: "1.12" };
    const scale = scaleMap[fontSize] || "1";
    document.documentElement.setAttribute("data-font-size", fontSize);
    document.documentElement.style.setProperty("--font-scale", scale);
    document.documentElement.style.fontSize = `${Math.round(16 * Number(scale) * 100) / 100}px`;
  }, [fontSize]);

  useEffect(() => {
    try {
      localStorage.setItem(HAPTICS_KEY, JSON.stringify(hapticsEnabled));
    } catch {
      // ignore storage errors
    }
  }, [hapticsEnabled]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const setFontSize = (next) => {
    if (VALID_FONT_SIZES.includes(next)) {
      setFontSizeState(next);
    }
  };

  const setHapticsEnabled = (next) => setHapticsEnabledState(Boolean(next));

  return (
    <ThemeContext.Provider
      value={{
        darkMode,
        setDarkMode,
        toggleDarkMode,
        fontSize,
        setFontSize,
        hapticsEnabled,
        setHapticsEnabled,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
