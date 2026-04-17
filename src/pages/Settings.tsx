import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSettingsStore } from "@/store/settings";
import { useChatStore } from "@/store/chat";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RotateCcw, Trash2, Database, Palette, Settings as SettingsIcon, Mic, Globe, X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useState } from "react";
import { cn } from "@/lib/utils";

type TabValue = 'general' | 'appearance' | 'stt' | 'search' | 'data';

export function Settings() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabValue>('general');
  const { 
    api_key, base_url, models, task_model, system_prompt, 
    auto_generate_title,
    image_generation_model,
    stt_method, stt_base_url, stt_api_key, stt_model_name,
    search_service, tavily_api_key,
    theme, language, model_params,
    is_settings_open,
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
    <Dialog open={is_settings_open} onOpenChange={(open) => setSettings({ is_settings_open: open })}>
      <DialogContent 
        showCloseButton={false}
        className="max-w-none w-screen h-[100dvh] sm:max-w-[800px] sm:w-[90vw] sm:h-[80vh] p-0 gap-0 overflow-hidden bg-background sm:max-h-[800px] flex flex-col md:flex-row border-0 sm:border rounded-none sm:rounded-xl"
      >
        <DialogTitle className="sr-only">{t('settings.title')}</DialogTitle>
        <DialogDescription className="sr-only">Manage your settings</DialogDescription>
        
        {/* Mobile Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0 md:hidden bg-muted/10">
          <h2 className="text-lg font-semibold">{t('settings.title')}</h2>
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 rounded-full text-muted-foreground hover:text-foreground"
            onClick={() => setSettings({ is_settings_open: false })}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Left Sidebar */}
        <div className="relative w-full md:w-[240px] shrink-0 bg-muted/30 border-b md:border-b-0 md:border-r border-border flex flex-col">
          <div className="flex md:flex-col p-3 gap-1 md:space-y-1 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto no-scrollbar">
            <div className="hidden md:block px-3 py-2 text-lg font-semibold mb-2 shrink-0">
              {t('settings.title')}
            </div>
            
            <Button
            variant="ghost"
            className={cn(
              "whitespace-nowrap shrink-0 md:w-full justify-start gap-3 h-10 px-3",
              activeTab === 'general' ? "bg-secondary" : "hover:bg-secondary/50"
            )}
            onClick={() => setActiveTab('general')}
          >
            <SettingsIcon className="w-4 h-4" />
            {t('settings.configuration')}
          </Button>

          <Button
            variant="ghost"
            className={cn(
              "whitespace-nowrap shrink-0 md:w-full justify-start gap-3 h-10 px-3",
              activeTab === 'appearance' ? "bg-secondary" : "hover:bg-secondary/50"
            )}
            onClick={() => setActiveTab('appearance')}
          >
            <Palette className="w-4 h-4" />
            {t('settings.appearance')}
          </Button>

          <Button
            variant="ghost"
            className={cn(
              "whitespace-nowrap shrink-0 md:w-full justify-start gap-3 h-10 px-3",
              activeTab === 'stt' ? "bg-secondary" : "hover:bg-secondary/50"
            )}
            onClick={() => setActiveTab('stt')}
          >
            <Mic className="w-4 h-4" />
            {t('settings.stt')}
          </Button>

          <Button
            variant="ghost"
            className={cn(
              "whitespace-nowrap shrink-0 md:w-full justify-start gap-3 h-10 px-3",
              activeTab === 'search' ? "bg-secondary" : "hover:bg-secondary/50"
            )}
            onClick={() => setActiveTab('search')}
          >
            <Globe className="w-4 h-4" />
            {t('settings.search')}
          </Button>

          <Button
            variant="ghost"
            className={cn(
              "whitespace-nowrap shrink-0 md:w-full justify-start gap-3 h-10 px-3",
              activeTab === 'data' ? "bg-secondary" : "hover:bg-secondary/50"
            )}
            onClick={() => setActiveTab('data')}
          >
            <Database className="w-4 h-4" />
            {t('settings.data_management')}
          </Button>
          </div>
        </div>

        {/* Right Content */}
        <div className="flex-1 flex flex-col relative bg-background overflow-hidden min-w-0">
          {/* Desktop Close Button */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-4 top-4 hidden md:flex z-10 text-muted-foreground hover:text-foreground rounded-full w-8 h-8"
            onClick={() => setSettings({ is_settings_open: false })}
          >
            <X className="w-4 h-4" />
          </Button>

          <ScrollArea className="h-full w-full">
            <div className="p-8 max-w-2xl">
              {activeTab === 'general' && (
                <div className="space-y-8 animate-in fade-in-50 duration-300">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-semibold tracking-tight">{t('settings.configuration')}</h2>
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
                      <label htmlFor="task_model" className="text-sm font-medium">{t('settings.task_model')}</label>
                      <Input 
                        id="task_model" 
                        placeholder={t('settings.task_model_placeholder')} 
                        value={task_model}
                        onChange={(e) => setSettings({ task_model: e.target.value })}
                        className="max-w-xl h-10"
                      />
                      <p className="text-xs text-muted-foreground">{t('settings.task_model_desc')}</p>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="system_prompt" className="text-sm font-medium">{t('settings.system_prompt')}</label>
                      <Textarea 
                        id="system_prompt" 
                        rows={3} 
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
                      <label htmlFor="model_params" className="text-sm font-medium">{t('settings.model_params')}</label>
                      <Textarea 
                        id="model_params" 
                        rows={3} 
                        placeholder='{"temperature": 0.7, "max_tokens": 2000}'
                        value={model_params}
                        onChange={(e) => setSettings({ model_params: e.target.value })}
                        className="resize-none max-w-xl font-mono text-sm"
                      />
                      <p className="text-xs text-muted-foreground">
                        {t('settings.model_params_desc')}
                      </p>
                    </div>

                    <div className="pt-4 pb-2">
                      <h3 className="text-lg font-semibold tracking-tight">{t('settings.features')}</h3>
                    </div>

                    <div className="flex items-center justify-between py-4 border-b border-border">
                      <div className="space-y-0.5">
                        <label htmlFor="auto_generate_title" className="text-sm font-medium">{t('settings.auto_generate_title')}</label>
                        <p className="text-xs text-muted-foreground">{t('settings.auto_generate_title_desc')}</p>
                      </div>
                      <Switch 
                        id="auto_generate_title" 
                        checked={auto_generate_title}
                        onCheckedChange={(checked) => setSettings({ auto_generate_title: checked })}
                      />
                    </div>

                    <div className="pt-4 pb-2">
                      <h3 className="text-lg font-semibold tracking-tight">{t('settings.image_generation')}</h3>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="image_generation_model" className="text-sm font-medium">{t('settings.image_generation_model')}</label>
                      <Input 
                        id="image_generation_model" 
                        placeholder="dall-e-3" 
                        value={image_generation_model}
                        onChange={(e) => setSettings({ image_generation_model: e.target.value })}
                        className="max-w-xl h-10"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'appearance' && (
                <div className="space-y-8 animate-in fade-in-50 duration-300">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-semibold tracking-tight">{t('settings.appearance')}</h2>
                    <p className="text-sm text-muted-foreground">{t('settings.appearance_desc')}</p>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between py-4 border-b border-border">
                      <label htmlFor="language" className="text-sm font-medium">{t('settings.language')}</label>
                      <Select
                        value={language}
                        onValueChange={(value) => setSettings({ language: value })}
                      >
                        <SelectTrigger className="w-[180px] h-9 data-[size=default]:h-9 border-none bg-transparent hover:bg-muted/50 justify-end gap-2 text-right">
                          <Globe className="w-4 h-4 text-muted-foreground" />
                          <SelectValue placeholder={t('settings.language')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="en">{t('settings.language_en')}</SelectItem>
                          <SelectItem value="zh">{t('settings.language_zh')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between py-4 border-b border-border">
                      <label htmlFor="theme" className="text-sm font-medium">{t('settings.theme')}</label>
                      <Select
                        value={theme}
                        onValueChange={(value) => setSettings({ theme: value as 'light' | 'dark' | 'system' })}
                      >
                        <SelectTrigger className="w-[180px] h-9 data-[size=default]:h-9 border-none bg-transparent hover:bg-muted/50 justify-end gap-2 text-right">
                          <Palette className="w-4 h-4 text-muted-foreground" />
                          <SelectValue placeholder={t('settings.theme')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="light">{t('settings.theme_light')}</SelectItem>
                          <SelectItem value="dark">{t('settings.theme_dark')}</SelectItem>
                          <SelectItem value="system">{t('settings.theme_system')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'stt' && (
                <div className="space-y-8 animate-in fade-in-50 duration-300">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-semibold tracking-tight">{t('settings.stt')}</h2>
                    <p className="text-sm text-muted-foreground">{t('settings.stt_desc')}</p>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between py-4 border-b border-border">
                      <label htmlFor="stt_method" className="text-sm font-medium">{t('settings.stt_method')}</label>
                      <Select
                        value={stt_method}
                        onValueChange={(value) => setSettings({ stt_method: value as 'browser' | 'api' })}
                      >
                        <SelectTrigger className="w-[180px] h-9 data-[size=default]:h-9 border-none bg-transparent hover:bg-muted/50 justify-end gap-2 text-right">
                          <Mic className="w-4 h-4 text-muted-foreground" />
                          <SelectValue placeholder={t('settings.stt_method')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="browser">{t('settings.stt_method_browser')}</SelectItem>
                          <SelectItem value="api">{t('settings.stt_method_api')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {stt_method === 'api' && (
                      <div className="space-y-6 pt-4 animate-in fade-in slide-in-from-top-2 duration-200">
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
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'search' && (
                <div className="space-y-8 animate-in fade-in-50 duration-300">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-semibold tracking-tight">{t('settings.search')}</h2>
                    <p className="text-sm text-muted-foreground">{t('settings.search_desc')}</p>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between py-4 border-b border-border">
                      <label htmlFor="search_service" className="text-sm font-medium">{t('settings.search_service')}</label>
                      <Select 
                        value={search_service} 
                        onValueChange={(value: 'tavily' | 'none') => setSettings({ search_service: value })}
                      >
                        <SelectTrigger className="w-[180px] h-9 data-[size=default]:h-9 border-none bg-transparent hover:bg-muted/50 justify-end gap-2 text-right">
                          <Globe className="w-4 h-4 text-muted-foreground" />
                          <SelectValue placeholder={t('settings.search_service')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{t('settings.search_service_none')}</SelectItem>
                          <SelectItem value="tavily">{t('settings.search_service_tavily')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {search_service === 'tavily' && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                        <label htmlFor="tavily_api_key" className="text-sm font-medium">
                          {t('settings.tavily_api_key')}
                        </label>
                        <Input 
                          id="tavily_api_key" 
                          type="password" 
                          placeholder="tvly-..." 
                          value={tavily_api_key}
                          onChange={(e) => setSettings({ tavily_api_key: e.target.value })}
                          className="max-w-xl h-10"
                        />
                        <p className="text-xs text-muted-foreground">{t('settings.tavily_api_key_desc')}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'data' && (
                <div className="space-y-8 animate-in fade-in-50 duration-300">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-semibold tracking-tight">{t('settings.data_management')}</h2>
                    <p className="text-sm text-muted-foreground">{t('settings.data_management_desc')}</p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between py-4 border-b border-border gap-4">
                      <div className="space-y-1 w-full sm:w-auto text-left">
                        <p className="text-sm font-medium">{t('settings.reset_settings')}</p>
                        <p className="text-xs text-muted-foreground">{t('settings.reset_settings_desc', 'Restore all settings to their default values.')}</p>
                      </div>
                      <Button 
                        variant="outline" 
                        onClick={handleResetSettings}
                        className="w-full sm:w-auto h-10 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0"
                      >
                        <RotateCcw className="w-4 h-4 mr-2" />
                        {t('settings.reset_settings')}
                      </Button>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row items-center justify-between py-4 border-b border-border gap-4">
                      <div className="space-y-1 w-full sm:w-auto text-left">
                        <p className="text-sm font-medium">{t('settings.clear_data')}</p>
                        <p className="text-xs text-muted-foreground">{t('settings.clear_data_desc', 'Permanently delete all your chat history and sessions.')}</p>
                      </div>
                      <Button 
                        variant="destructive" 
                        onClick={handleClearData}
                        className="w-full sm:w-auto h-10 shrink-0"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        {t('settings.clear_data')}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
