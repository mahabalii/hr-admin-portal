import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Theme } from "./ThemeContext";
import { ThemeContext } from "./ThemeContext";

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) =>
      current === "light" ? "dark" : "light"
    );
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div className="app-theme-root" data-theme={theme}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}