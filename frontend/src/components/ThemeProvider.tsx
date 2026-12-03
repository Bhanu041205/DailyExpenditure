import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

type Theme = "light" | "dark";
const ThemeContext = createContext<{theme:Theme;toggle:()=>void}>({theme:"light",toggle:()=>{}});
export function ThemeProvider({children}:{children:ReactNode}) {
  const [theme,setTheme]=useState<Theme>(() => (localStorage.getItem("daily-theme") as Theme) || "light");
  useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem("daily-theme",theme);},[theme]);
  const value=useMemo(()=>({theme,toggle:()=>setTheme(v=>v==="light"?"dark":"light")}),[theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export const useTheme=()=>useContext(ThemeContext);
