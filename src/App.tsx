import { useEffect, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RootLayout } from "./components/layout/RootLayout";
import { useSettingsStore } from "./store/settings";
import { useTranslation } from "react-i18next";

// 懒加载页面组件
const Chat = lazy(() => import("./pages/Chat").then(module => ({ default: module.Chat })));
const Settings = lazy(() => import("./pages/Settings").then(module => ({ default: module.Settings })));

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

  // 处理通过链接 hash 导入配置
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;

    try {
      const params = new URLSearchParams(hash);
      const configStr = params.get('config');
      
      if (configStr) {
        let parsedConfig: Record<string, unknown> | null = null;
        try {
          // Base64 解码 JSON
          parsedConfig = JSON.parse(atob(configStr)) as Record<string, unknown>;
        } catch (e) {
          console.error('Failed to parse base64 config', e);
        }

        if (parsedConfig && typeof parsedConfig === 'object' && Object.keys(parsedConfig).length > 0) {
          useSettingsStore.getState().setSettings(parsedConfig);
          // 导入完成后清除 hash，避免页面刷新再次触发，同时保持 URL 整洁
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          
          // 提示导入成功
          setTimeout(() => {
            alert(i18n.t('settings.config_imported'));
          }, 100);
        }
      }
    } catch (error) {
      console.error('配置导入失败:', error);
    }
  }, [i18n]);

  return (
    <BrowserRouter>
      <RootLayout>
        <Suspense fallback={
          <div className="flex-1 flex flex-col items-center justify-center bg-background">
            <div 
              className="w-7 h-7 rounded-full border-[1.5px] border-transparent border-t-foreground border-r-foreground animate-spin" 
              style={{ animationTimingFunction: 'cubic-bezier(0.6, 0.2, 0.4, 0.8)', animationDuration: '0.8s' }} 
            />
          </div>
        }>
          <Routes>
            <Route path="/" element={<Chat />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Suspense>
      </RootLayout>
    </BrowserRouter>
  );
}

export default App;
