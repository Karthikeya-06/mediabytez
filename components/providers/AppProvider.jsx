"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";

const AppContext = createContext(null);

const FAV_KEY = "mediabytez:favorites";
const RECENT_KEY = "mediabytez:recents";
const THEME_KEY = "mediabytez:theme";

export function AppProvider({ children }) {
  const [favorites, setFavorites] = useState([]);
  const [recents, setRecents] = useState([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState("light");
  const [ready, setReady] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      setFavorites(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
      setRecents(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"));
      // the inline no-flash script already set data-theme; mirror it into state
      const current = document.documentElement.getAttribute("data-theme") || "light";
      setTheme(current);
    } catch {}
    setReady(true);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const persist = (key, val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  };

  const toggleFavorite = useCallback((slug) => {
    setFavorites((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev];
      persist(FAV_KEY, next);
      return next;
    });
  }, []);

  const pushRecent = useCallback((slug) => {
    setRecents((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 12);
      persist(RECENT_KEY, next);
      return next;
    });
  }, []);

  // Global ⌘K / Ctrl+K
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <AppContext.Provider
      value={{
        favorites,
        recents,
        ready,
        toggleFavorite,
        isFavorite: (slug) => favorites.includes(slug),
        pushRecent,
        paletteOpen,
        setPaletteOpen,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
