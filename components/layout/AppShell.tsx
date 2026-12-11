import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />
        <div className="flex-1 bg-[#EFEDF6] dark:bg-[#1E1E2A]">{children}</div>
      </div>
    </div>
  );
}

// E9EDF2
// EFEDF6