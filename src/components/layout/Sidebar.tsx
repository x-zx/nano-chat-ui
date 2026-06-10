import { Menu, Settings, MessageSquare, Trash2, MoreHorizontal, Pencil, PanelLeftClose, SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useChatStore, Session } from "@/store/chat";
import { useSettingsStore } from "@/store/settings";
import { useNavigate, useLocation } from "react-router-dom";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

function SessionItem({ session, isActive, isChatPage }: { session: Session, isActive: boolean, isChatPage: boolean }) {
  const { setActiveSession, deleteSession, updateSessionTitle } = useChatStore();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(session.title);

  const handleSave = (e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.stopPropagation();
    if (editTitle.trim()) {
      updateSessionTitle(session.session_id, editTitle.trim());
    } else {
      setEditTitle(session.title);
    }
    setIsEditing(false);
  };

  const handleCancel = (e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.stopPropagation();
    setEditTitle(session.title);
    setIsEditing(false);
  };

  return (
    <div
      data-active={isActive && isChatPage}
      className={`group relative flex items-center min-w-0 w-full rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${isActive && isChatPage ? 'bg-black/5 dark:bg-white/5' : ''}`}
    >
      {isEditing ? (
        <div className="flex items-center w-full min-w-0 h-9 px-2 border border-primary/50 rounded-md bg-background overflow-hidden">
          <MessageSquare className="w-3 h-3 mr-2 shrink-0 opacity-50" />
          <input
            autoFocus
            className="flex-1 min-w-0 bg-transparent text-sm outline-none"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave(e);
              if (e.key === 'Escape') handleCancel(e);
            }}
            onBlur={() => handleSave()}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : (
        <>
          <Button 
            variant="ghost" 
            onClick={() => {
              setActiveSession(session.session_id);
              if (!isChatPage) {
                navigate("/");
              }
            }}
            className="w-full min-w-0 justify-start h-9 px-2 pr-8 text-sm font-normal hover:bg-transparent bg-transparent overflow-hidden"
          >
            <MessageSquare className="w-3 h-3 mr-2 shrink-0 opacity-50" />
            <div className="min-w-0 flex-1 truncate text-left">
              {session.title}
            </div>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="absolute right-1 top-1/2 z-10 h-7 w-7 -translate-y-1/2 text-muted-foreground transition-opacity hover:bg-black/10 dark:hover:bg-white/10 opacity-100 md:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 data-[state=open]:opacity-100 bg-transparent"
              >
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-32">
              <DropdownMenuItem onClick={(e) => {
                e.stopPropagation();
                setEditTitle(session.title);
                setIsEditing(true);
              }}>
                <Pencil className="w-4 h-4 mr-2" />
                {t('sidebar.rename', 'Rename')}
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="text-destructive focus:text-destructive focus:bg-destructive/10 dark:text-red-400 dark:focus:text-red-400 dark:focus:bg-red-400/10"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteSession(session.session_id);
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {t('sidebar.delete', 'Delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </div>
  );
}

export function Sidebar({ className, isMobile, onClose }: { className?: string, isMobile?: boolean, onClose?: () => void }) {
  const { t } = useTranslation();
  const { sessions, active_session_id, createSession } = useChatStore();
  const { setSettings } = useSettingsStore();
  const navigate = useNavigate();
  const location = useLocation();
  const is_chat_page = location.pathname === "/";

  // Group sessions by modification time
  const { todaySessions, previous7DaysSessions, olderSessions } = useMemo(() => {
    const now = new Date().getTime();
    const oneDay = 24 * 60 * 60 * 1000;
    
    return {
      todaySessions: sessions.filter(s => now - s.updated_at < oneDay),
      previous7DaysSessions: sessions.filter(s => now - s.updated_at >= oneDay && now - s.updated_at < 7 * oneDay),
      olderSessions: sessions.filter(s => now - s.updated_at >= 7 * oneDay)
    };
  }, [sessions]);

  return (
    <div className={`flex flex-col h-full bg-[#f9f9f9] dark:bg-[#171717] border-r border-border dark:border-white/[0.08] ${className || ''}`}>
      {/* Header */}
      <div className="p-3 flex flex-col gap-2">
        <div className="flex justify-between items-center px-1">
          <span className="ml-2 text-lg font-extrabold tracking-tight text-foreground/90 font-sans" style={{ fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
            {import.meta.env.APP_NAME || 'NanoChatUI'}
          </span>
          <Button 
            variant="ghost" 
            size="icon"
            className="h-10 w-10 hover:bg-black/5 dark:hover:bg-white/5"
            onClick={() => {
              if (isMobile && onClose) {
                onClose();
              } else {
                setSettings({ sidebar_collapsed: true });
              }
            }}
            title={t('sidebar.collapse', 'Collapse sidebar')}
          >
            <PanelLeftClose className="w-5 h-5 text-muted-foreground" />
          </Button>
        </div>
        
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-2 h-10 px-3 hover:bg-black/5 dark:hover:bg-white/5"
          onClick={() => {
            createSession();
            if (isMobile && onClose) {
              onClose();
            }
            if (location.pathname !== "/") {
              navigate("/");
            }
          }}
        >
          <SquarePen className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-normal">{t('sidebar.new_chat')}</span>
        </Button>
      </div>

      {/* History List */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="space-y-6 pb-4 px-3 pt-2">
          {todaySessions.length > 0 && (
            <div className="space-y-1">
              <h4 className="px-2 text-xs font-medium text-muted-foreground mb-2">{t('sidebar.today')}</h4>
              {todaySessions.map((session) => (
                <SessionItem 
                  key={session.session_id} 
                  session={session} 
                  isActive={active_session_id === session.session_id} 
                  isChatPage={is_chat_page} 
                />
              ))}
            </div>
          )}

          {previous7DaysSessions.length > 0 && (
            <div className="space-y-1">
              <h4 className="px-2 text-xs font-medium text-muted-foreground mb-2">{t('sidebar.previous_7_days')}</h4>
              {previous7DaysSessions.map((session) => (
                <SessionItem 
                  key={session.session_id} 
                  session={session} 
                  isActive={active_session_id === session.session_id} 
                  isChatPage={is_chat_page} 
                />
              ))}
            </div>
          )}

          {olderSessions.length > 0 && (
            <div className="space-y-1">
              <h4 className="px-2 text-xs font-medium text-muted-foreground mb-2">{t('sidebar.older')}</h4>
              {olderSessions.map((session) => (
                <SessionItem 
                  key={session.session_id} 
                  session={session} 
                  isActive={active_session_id === session.session_id} 
                  isChatPage={is_chat_page} 
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-3 border-t border-border dark:border-white/[0.08] flex items-center gap-1">
        <Button 
          variant="ghost" 
          onClick={() => setSettings({ is_settings_open: true })}
          className="flex-1 justify-start gap-2 h-10 px-2 font-normal hover:bg-black/5 dark:hover:bg-white/5"
        >
          <Settings className="w-4 h-4" />
          <span className="text-sm">{t('sidebar.settings')}</span>
        </Button>
        <Button 
          variant="ghost" 
          size="icon"
          asChild
          className="h-10 w-10 shrink-0 hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground"
          title="GitHub Repository"
        >
          <a href="https://github.com/x-zx/nano-chat-ui" target="_blank" rel="noopener noreferrer">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
            >
              <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
              <path d="M9 18c-4.51 2-5-2-7-2" />
            </svg>
          </a>
        </Button>
      </div>
    </div>
  );
}

export function MobileSidebar() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="w-5 h-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-64 border-none" showCloseButton={false}>
        <Sidebar isMobile onClose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
