import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist/index.css'
import './index.css'
import './i18n'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// 移除入口文件的加载动画
const rootLoading = document.getElementById('root-loading');
if (rootLoading) {
  rootLoading.style.display = 'none';
}
