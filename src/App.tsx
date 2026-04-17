import { useEffect, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RootLayout } from "./components/layout/RootLayout";
import { useSettingsStore } from "./store/settings";
import { useTranslation } from "react-i18next";

// Lazy load page components
const Chat = lazy(() => import("./pages/Chat").then(module => ({ default: module.Chat })));

// Static import components to prevent flashing during modal rendering
import { Settings } from "./pages/Settings";

function App() {
  const { theme, language } = useSettingsStore();
  const { i18n } = useTranslation();

  useEffect(() => {
    if (language) {
      i18n.changeLanguage(language);
    }
  }, [language, i18n]);

  useEffect(() => {
    const root = window.document.documentElement;

    const updateTheme = () => {
      root.classList.remove("light", "dark");
      if (theme === "system") {
        const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
        root.classList.add(systemTheme);
      } else {
        root.classList.add(theme);
      }
    };

    updateTheme();

    if (theme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handleChange = () => updateTheme();
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, [theme]);

  useEffect(() => {
    // Hide the loading animation after the first paint
    const hideLoading = () => {
      const rootLoading = document.getElementById("root-loading");
      if (rootLoading) {
        rootLoading.style.transition = "opacity 0.3s ease-out";
        rootLoading.style.opacity = "0";
        setTimeout(() => {
          rootLoading.style.display = "none";
        }, 300);
      }
    };

    // Ensure it's hidden after React has finished its initial render and paint
    requestAnimationFrame(() => {
      requestAnimationFrame(hideLoading);
    });
  }, []);

  // Handle config import via hash link
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;

    try {
      const params = new URLSearchParams(hash);
      const configStr = params.get('config');
      
      if (configStr) {
        let parsedConfig: Record<string, unknown> | null = null;
        try {
          // Base64 decode JSON
          parsedConfig = JSON.parse(atob(configStr)) as Record<string, unknown>;
        } catch (e) {
          console.error('Failed to parse base64 config', e);
        }

        if (parsedConfig && typeof parsedConfig === 'object' && Object.keys(parsedConfig).length > 0) {
          useSettingsStore.getState().setSettings(parsedConfig);
          // Clear hash after import to prevent re-triggering on reload, while keeping URL clean
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          
          // Prompt import success
          setTimeout(() => {
            alert(i18n.t('settings.config_imported'));
          }, 100);
        }
      }
    } catch (error) {
      console.error('Config import failed:', error);
    }
  }, [i18n]);

  return (
    <BrowserRouter>
      <RootLayout>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Chat />} />
          </Routes>
        </Suspense>
        <Settings />
      </RootLayout>
    </BrowserRouter>
  );
}

export default App;
