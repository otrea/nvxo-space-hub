import { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, MessageSquare, FolderOpen, Phone, User } from 'lucide-react';


const tabs = [
  { path: '/', icon: Home, label: 'Lobby' },
  { path: '/messages', icon: MessageSquare, label: 'Messages' },
  { path: '/files', icon: FolderOpen, label: 'Files' },
  { path: '/calls', icon: Phone, label: 'Calls' },
  { path: '/profile', icon: User, label: 'Profile' },
];

interface AppLayoutProps {
  children: ReactNode;
  missedCallsCount?: number;
}

export default function AppLayout({ children, missedCallsCount = 0 }: AppLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const isTabActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex flex-col h-[100dvh] max-w-[430px] mx-auto bg-background relative overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 shrink-0">
        <button onClick={() => navigate('/')} className="text-xl font-bold tracking-tight">
          <span className="text-foreground">NVXO</span>
          <span className="text-nvxo-green ml-1">Spaces</span>
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden">
        {children}
      </main>

      {/* Bottom Nav */}
      <nav className="shrink-0 bg-card border-t border-border px-2 pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-around h-14">
          {tabs.map((tab) => {
            const active = isTabActive(tab.path);
            return (
              <button
                key={tab.path}
                onClick={() => navigate(tab.path)}
                className="flex flex-col items-center gap-0.5 relative px-3 py-1"
              >
                <div className="relative">
                  <tab.icon
                    size={20}
                    className={active ? 'text-secondary' : 'text-muted-foreground'}
                  />
                  {tab.path === '/calls' && missedCallsCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold">
                      {missedCallsCount > 99 ? '99+' : missedCallsCount}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] font-medium ${active ? 'text-secondary' : 'text-muted-foreground'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
