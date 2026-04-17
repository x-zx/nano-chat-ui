import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RootLayout } from "./components/layout/RootLayout";
import { useSettingsStore } from "./store/settings";
import { useTranslation } from "react-i18next";
// Chat 是首屏唯一页面，静态导入避免额外 chunk 往返
// 其重型依赖（mermaid / pdfjs-dist / mammoth）已在 vite.config + 对应组件内做了动态 import 拆分
import { Chat } from "./pages/Chat";
// 静态导入 Settings 弹窗组件，避免打开时闪烁
import { Settings } from "./pages/Settings";

// 隐藏 index.html 中的初始加载动画
function hideRootLoading() {
  const rootLoading = document.getElementById("root-loading");
  if (!rootLoading || rootLoading.dataset.hidden === "true") return;
  rootLoading.dataset.hidden = "true";
  rootLoading.style.transition = "opacity 0.25s ease-out";
  rootLoading.style.opacity = "0";
  setTimeout(() => {
    rootLoading.style.display = "none";
  }, 250);
}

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

  // Chat 现已静态导入，App 首次挂载后即可认为首屏可见，直接隐藏初始 loading
  // 等两帧确保首屏完成一次真实绘制，避免闪烁
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(hideRootLoading);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // 处理通过 hash link 导入配置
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
        <Routes>
          <Route path="/" element={<Chat />} />
        </Routes>
        <Settings />
      </RootLayout>
    </BrowserRouter>
  );
}

export default App;
