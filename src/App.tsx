import { useEffect, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RootLayout } from "./components/layout/RootLayout";
import { useSettingsStore } from "./store/settings";
import { useTranslation } from "react-i18next";

// Lazy load page components
const Chat = lazy(() => import("./pages/Chat").then(module => ({ default: module.Chat })));

// Static import to avoid flickering when opening modals
import { Settings } from "./pages/Settings";

// Hide initial loading animation in index.html
// Only called when UI can actually be rendered (lazy-loaded page complete)
function hideRootLoading() {
  const rootLoading = document.getElementById("root-loading");
  if (!rootLoading || rootLoading.dataset.hidden === "true") return;
  rootLoading.dataset.hidden = "true";
  rootLoading.style.transition = "opacity 0.3s ease-out";
  rootLoading.style.opacity = "0";
  setTimeout(() => {
    rootLoading.style.display = "none";
  }, 300);
}

// Hide initial loading only after the lazy-loaded Chat page is actually mounted
// This prevents the intermediate white screen: "loading disappears → white screen → content appears"
function LoadingHider() {
  useEffect(() => {
    // Wait two frames to ensure the first paint is done
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(hideRootLoading);
    });
    return () => cancelAnimationFrame(raf1);
  }, []);
  return null;
}

function App() {
  const { theme, language } = useSettingsStore();
  const { i18n } = useTranslation();

  useEffect(() => {
    const appName = import.meta.env.APP_NAME || 'NanoChatUI';
    document.title = appName;
  }, []);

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

  // Handle importing config via hash link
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
          {/* Render this component only after the lazy-loaded chunk is complete and Suspense is unlocked
              This prevents the intermediate white screen */}
          <LoadingHider />
        </Suspense>
        <Settings />
      </RootLayout>
    </BrowserRouter>
  );
}

export default App;
