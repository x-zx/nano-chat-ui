import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSettingsStore } from "@/store/settings";
import { useChatStore } from "@/store/chat";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RotateCcw, Trash2, ChevronLeft } from "lucide-react";
import { Switch } from "@/components/ui/switch";

export function Settings() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { 
    api_key, base_url, models, task_model, system_prompt, 
    auto_generate_title,
    image_generation_model,
    stt_method, stt_base_url, stt_api_key, stt_model_name,
    theme, language, model_params,
    setSettings, resetSettings
  } = useSettingsStore();

  const { clearAllSessions } = useChatStore();

  const handleResetSettings = () => {
    if (window.confirm(t('settings.reset_settings_confirm'))) {
      resetSettings();
    }
  };

  const handleClearData = () => {
    if (window.confirm(t('settings.clear_data_confirm'))) {
      clearAllSessions();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
      <header className="flex items-center gap-2 px-2 md:px-6 h-14 border-b border-border shrink-0">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => navigate(-1)}
          className="shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-lg font-semibold px-2 md:px-0">{t('settings.title')}</h1>
      </header>
      
      <ScrollArea className="flex-1 min-h-0">
        <div className="max-w-2xl mx-auto p-6 space-y-8">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">{t('settings.configuration')}</h2>
            <p className="text-muted-foreground">
              {t('settings.config_desc')}
            </p>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="api_key" className="text-sm font-medium">
                {t('settings.api_key')}
              </label>
              <Input 
                id="api_key" 
                type="password" 
                placeholder="sk-..." 
                value={api_key}
                onChange={(e) => setSettings({ api_key: e.target.value })}
                className="max-w-xl h-10"
              />
              <p className="text-xs text-muted-foreground">{t('settings.api_key_desc')}</p>
            </div>
            
            <div className="space-y-2">
              <label htmlFor="base_url" className="text-sm font-medium">{t('settings.base_url')}</label>
              <Input 
                id="base_url" 
                placeholder="https://api.openai.com/v1" 
                value={base_url}
                onChange={(e) => setSettings({ base_url: e.target.value })}
                className="max-w-xl h-10"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="models" className="text-sm font-medium">{t('settings.models')}</label>
              <Input 
                id="models" 
                placeholder="gpt-3.5-turbo,gpt-4" 
                value={models}
                onChange={(e) => setSettings({ models: e.target.value })}
                className="max-w-xl h-10"
              />
              <p className="text-xs text-muted-foreground">{t('settings.models_desc')}</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="task_model" className="text-sm font-medium">{t('settings.task_model', '任务模型 (Task Model)')}</label>
              <Input 
                id="task_model" 
                placeholder={t('settings.task_model_placeholder', '留空使用当前模型')} 
                value={task_model}
                onChange={(e) => setSettings({ task_model: e.target.value })}
                className="max-w-xl h-10"
              />
              <p className="text-xs text-muted-foreground">{t('settings.task_model_desc', '用于标题生成和内容摘要等任务。')}</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="system_prompt" className="text-sm font-medium">{t('settings.system_prompt')}</label>
              <Textarea 
                id="system_prompt" 
                rows={6} 
                placeholder={t('settings.system_prompt_placeholder', 'You are a helpful assistant...')}
                value={system_prompt}
                onChange={(e) => setSettings({ system_prompt: e.target.value })}
                className="resize-none max-w-xl"
              />
              <p className="text-xs text-muted-foreground">
                {t('settings.system_prompt_desc')}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="model_params" className="text-sm font-medium">{t('settings.model_params', '模型参数 (Model Parameters)')}</label>
              <Textarea 
                id="model_params" 
                rows={4} 
                placeholder='{"temperature": 0.7, "max_tokens": 2000}'
                value={model_params}
                onChange={(e) => setSettings({ model_params: e.target.value })}
                className="resize-none max-w-xl font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">
                {t('settings.model_params_desc', '可选。以 JSON 格式提供额外的模型参数（如 temperature, top_p）。')}
              </p>
            </div>

            <div className="pt-6 pb-2">
              <h3 className="text-xl font-semibold tracking-tight">{t('settings.features', '功能')}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t('settings.features_desc', '管理应用内各个功能开关。')}</p>
            </div>

            <div className="flex items-center justify-between max-w-xl">
              <div className="space-y-0.5">
                <label htmlFor="auto_generate_title" className="text-sm font-medium">{t('settings.auto_generate_title', '自动生成标题')}</label>
                <p className="text-xs text-muted-foreground">{t('settings.auto_generate_title_desc', '发送首条消息时自动使用模型生成标题')}</p>
              </div>
              <div className="flex items-center justify-center min-w-[40px]">
                <Switch 
                  id="auto_generate_title" 
                  checked={auto_generate_title}
                  onCheckedChange={(checked) => setSettings({ auto_generate_title: checked })}
                />
              </div>
            </div>

            <div className="pt-6 pb-2">
              <h3 className="text-xl font-semibold tracking-tight">{t('settings.image_generation', '图片生成 (Image Generation)')}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t('settings.image_generation_desc', '配置生图工具相关选项。')}</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="image_generation_model" className="text-sm font-medium">{t('settings.image_generation_model', '生图模型 (Image Model)')}</label>
              <Input 
                id="image_generation_model" 
                placeholder="dall-e-3" 
                value={image_generation_model}
                onChange={(e) => setSettings({ image_generation_model: e.target.value })}
                className="max-w-xl h-10"
              />
            </div>

            <div className="pt-6 pb-2">
              <h3 className="text-xl font-semibold tracking-tight">{t('settings.appearance')}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t('settings.appearance_desc')}</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="language" className="text-sm font-medium">{t('settings.language')}</label>
              <Select
                value={language}
                onValueChange={(value) => setSettings({ language: value })}
              >
                <SelectTrigger className="w-full max-w-xl h-10 data-[size=default]:h-10">
                  <SelectValue placeholder={t('settings.language')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">{t('settings.language_en')}</SelectItem>
                  <SelectItem value="zh">{t('settings.language_zh')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label htmlFor="theme" className="text-sm font-medium">{t('settings.theme')}</label>
              <Select
                value={theme}
                onValueChange={(value) => setSettings({ theme: value as 'light' | 'dark' | 'system' })}
              >
                <SelectTrigger className="w-full max-w-xl h-10 data-[size=default]:h-10">
                  <SelectValue placeholder={t('settings.theme')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">{t('settings.theme_light')}</SelectItem>
                  <SelectItem value="dark">{t('settings.theme_dark')}</SelectItem>
                  <SelectItem value="system">{t('settings.theme_system')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="pt-6 pb-2">
              <h3 className="text-xl font-semibold tracking-tight">{t('settings.stt')}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t('settings.stt_desc')}</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="stt_method" className="text-sm font-medium">{t('settings.stt_method')}</label>
              <Select
                value={stt_method}
                onValueChange={(value) => setSettings({ stt_method: value as 'browser' | 'api' })}
              >
                <SelectTrigger className="w-full max-w-xl h-10 data-[size=default]:h-10">
                  <SelectValue placeholder={t('settings.stt_method')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="browser">{t('settings.stt_method_browser')}</SelectItem>
                  <SelectItem value="api">{t('settings.stt_method_api')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {stt_method === 'api' && (
              <>
                <div className="space-y-2">
                  <label htmlFor="stt_api_key" className="text-sm font-medium">{t('settings.stt_api_key')}</label>
                  <Input 
                    id="stt_api_key" 
                    type="password" 
                    placeholder={t('settings.stt_api_key_desc')} 
                    value={stt_api_key}
                    onChange={(e) => setSettings({ stt_api_key: e.target.value })}
                    className="max-w-xl h-10"
                  />
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="stt_base_url" className="text-sm font-medium">{t('settings.stt_base_url')}</label>
                  <Input 
                    id="stt_base_url" 
                    placeholder="https://api.openai.com/v1" 
                    value={stt_base_url}
                    onChange={(e) => setSettings({ stt_base_url: e.target.value })}
                    className="max-w-xl h-10"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="stt_model_name" className="text-sm font-medium">{t('settings.stt_model_name')}</label>
                  <Input 
                    id="stt_model_name" 
                    placeholder="whisper-1" 
                    value={stt_model_name}
                    onChange={(e) => setSettings({ stt_model_name: e.target.value })}
                    className="max-w-xl h-10"
                  />
                </div>
              </>
            )}

            <div className="pt-10 pb-2">
              <h3 className="text-xl font-semibold tracking-tight text-destructive">{t('settings.danger_zone')}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t('settings.danger_zone_desc')}</p>
            </div>

            <div className="space-y-4 pt-2 max-w-xl">
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Button 
                  variant="outline" 
                  onClick={handleResetSettings}
                  className="w-full sm:flex-1 h-11 sm:h-10 px-4 text-base sm:text-sm transition-all active:scale-[0.98]"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  {t('settings.reset_settings')}
                </Button>
                
                <Button 
                  variant="destructive" 
                  onClick={handleClearData}
                  className="w-full sm:flex-1 h-11 sm:h-10 px-4 text-base sm:text-sm transition-all active:scale-[0.98]"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {t('settings.clear_data')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
