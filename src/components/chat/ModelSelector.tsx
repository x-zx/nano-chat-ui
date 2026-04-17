import { useSettingsStore } from "@/store/settings";
import { fetchOpenAIModels } from "@/lib/openai";
import { useEffect, useState, useMemo } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";

const PREDEFINED_MODELS = [
  { id: "gpt-4o", name: "ChatGPT" },
];

const CACHE_KEY = 'chat-ui-api-models-cache';

export function ModelSelector() {
  const { model, models: settingsModels, setSettings } = useSettingsStore();
  const [apiModels, setApiModels] = useState<{ id: string; name?: string }[]>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      console.error("Failed to parse cached models:", e);
    }
    return [];
  });

  useEffect(() => {
    let isMounted = true;
    fetchOpenAIModels()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setApiModels(data);
          localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        }
      })
      .catch((err) => {
        console.error("Failed to fetch models:", err);
      });
    return () => {
      isMounted = false;
    };
  }, [settingsModels]); // refetch when settings change, or maybe just once? Actually just once or when api key changes. 
  // We can just rely on the fact that if api config changes, the user probably refreshed or something. Let's just fetch once on mount.
  // We could add `useSettingsStore(s => s.api_key)` to deps but for simplicity let's just fetch on mount.
  
  const displayModels = useMemo(() => {
    // 1. If models are configured in settings
    if (settingsModels && settingsModels.trim()) {
      const definedIds = settingsModels.split(',').map(s => s.trim()).filter(Boolean);
      
      // If apiModels were successfully fetched, filter those that exist
      if (apiModels.length > 0) {
        const filtered = definedIds.map(id => {
          const found = apiModels.find(m => m.id === id);
          return found ? { id: found.id, name: found.name || found.id } : { id, name: id };
        });
        return filtered;
      } else {
        // Fallback: Show models from settings if API fetch failed
        return definedIds.map(id => ({ id, name: id }));
      }
    } else {
      // 2. If models are not configured, show all models from API
      if (apiModels.length > 0) {
        return apiModels.map(m => ({ id: m.id, name: m.name || m.id }));
      } else {
        // Fallback: Show predefined models if nothing is configured or fetched
        return PREDEFINED_MODELS;
      }
    }
  }, [settingsModels, apiModels]);

  const handleSelect = (modelId: string) => {
    setSettings({ model: modelId });
  };

  // Find a matching model for the current selection
  const currentModelDisplay = displayModels.find(m => m.id === model)?.name || model;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className="text-base font-semibold h-9 px-3 gap-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-xl transition-all min-w-[120px] max-w-[260px] sm:max-w-[400px] justify-between"
        >
          <span className="text-foreground/80 group-hover:text-foreground transition-colors truncate">
            {currentModelDisplay}
          </span>
          <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72 p-2 rounded-xl shadow-lg border-border/40 max-h-[60vh] overflow-y-auto">
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground mb-1">
          Model
        </div>
        {displayModels.map((modelItem) => (
          <DropdownMenuItem
            key={modelItem.id}
            onClick={() => handleSelect(modelItem.id)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
              model === modelItem.id ? "bg-primary/10 text-primary focus:bg-primary/15" : "focus:bg-muted"
            }`}
          >
            <div className="flex flex-col">
              <span className="font-medium">{modelItem.name}</span>
              <span className="text-xs opacity-60 truncate max-w-[240px]">{modelItem.id}</span>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
