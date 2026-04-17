import { useEffect, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RootLayout } from "./components/layout/RootLayout";
import { useSettingsStore } from "./store/settings";
import { useTranslation } from "react-i18next";

// 懒加载页面组件
const Chat = lazy(() => import("./pages/Chat").then(module => ({ default: module.Chat })));

// 静态导入，避免打开弹窗时的闪烁
import { Settings } from "./pages/Settings";

// 隐藏 index.html 中的初始加载动画
// 只有在真正可以渲染 UI（懒加载页面完成）时才调用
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

// 在懒加载的 Chat 页面真正挂载完成后再隐藏初始 loading
// 这样可以避免"loading 消失 → 白屏 → 内容才出现"的中间白屏
function LoadingHider() {
  useEffect(() => {
    // 等两帧保证首屏 DOM 已经绘制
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
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Chat />} />
          </Routes>
          {/* 懒加载 chunk 真正完成、Suspense 解锁后才会渲染这个组件
              从而避免"loading 动画消失但页面还没到"的中间白屏 */}
          <LoadingHider />
        </Suspense>
        <Settings />
      </RootLayout>
    </BrowserRouter>
  );
}

export default App;
