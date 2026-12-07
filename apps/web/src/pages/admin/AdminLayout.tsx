import React from 'react';
import { ShieldCheck, BarChart3, Flag, Users, FileText, Activity, ArrowLeft } from 'lucide-react';

export interface AdminLayoutProps {
  currentTab: 'OVERVIEW' | 'REPORTS' | 'USERS' | 'AUDIT' | 'SYSTEM';
  onTabChange: (tab: 'OVERVIEW' | 'REPORTS' | 'USERS' | 'AUDIT' | 'SYSTEM') => void;
  onNavigateMarketplace: () => void;
  children: React.ReactNode;
}

export function AdminLayout({ currentTab, onTabChange, onNavigateMarketplace, children }: AdminLayoutProps) {
  const navItems = [
    { id: 'OVERVIEW', label: 'Overview Stats', icon: BarChart3 },
    { id: 'REPORTS', label: 'Moderation Queue', icon: Flag },
    { id: 'USERS', label: 'User Management', icon: Users },
    { id: 'AUDIT', label: 'Audit Logs', icon: FileText },
    { id: 'SYSTEM', label: 'System & Feature Flags', icon: Activity }
  ] as const;

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col font-sans">
      {/* Top Header */}
      <header className="h-16 bg-[#14161C] border-b border-[#262934] px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onNavigateMarketplace} className="p-2 rounded-lg text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#1C1E26]">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-extrabold text-[#FAFAF9] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#D4FF00]" /> Admin Moderation Console
            </h1>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full bg-[#1C1E26] text-[#D4FF00] text-xs font-display font-bold border border-[#D4FF00]/30">
          ADMIN PRIVILEGED
        </span>
      </header>

      {/* Main Container */}
      <div className="flex flex-col md:flex-row flex-1 max-w-7xl w-full mx-auto p-6 gap-8">
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 surface-panel rounded-xl p-4 space-y-2 flex-shrink-0 h-fit">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-display font-bold transition-all ${
                  isActive
                    ? 'bg-[#D4FF00] text-[#0C0D10]'
                    : 'text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#1C1E26]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Content Area */}
        <main className="flex-1 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
