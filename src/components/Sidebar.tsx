/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LayoutDashboard, Merge, Scissors, Shrink, Image, FileImage, ShieldCheck, CreditCard, LogOut, LogIn, Sparkles } from 'lucide-react';

interface SidebarProps {
  currentView: string;
  setView: (view: string) => void;
  user: any;
  onLogout: () => void;
  onLoginClick: () => void;
  stats: any;
}

export default function Sidebar({ currentView, setView, user, onLogout, onLoginClick, stats }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'merge', name: 'Merge PDF', icon: Merge },
    { id: 'split', name: 'Split PDF', icon: Scissors },
    { id: 'compress', name: 'Compress PDF', icon: Shrink },
    { id: 'pdf-to-image', name: 'PDF to Image', icon: Image },
    { id: 'image-to-pdf', name: 'Image to PDF', icon: FileImage },
    { id: 'pricing', name: 'Pricing & Plans', icon: CreditCard },
  ];

  const adminItem = { id: 'admin', name: 'Admin Insights', icon: ShieldCheck };

  const currentUsage = stats ? stats.usageToday : (user ? user.usageToday : 0);
  const usageLimit = stats ? stats.dailyUsageLimit : (user ? user.dailyUsageLimit : 5);
  const usagePct = Math.min(100, (currentUsage / usageLimit) * 100);

  return (
    <aside className="w-64 bg-[#f5f2ed] border-r border-[#e8e4dc] flex flex-col text-[#2d2d2a] select-none">
      {/* Brand Logo */}
      <div className="p-6 border-b border-[#e8e4dc] flex items-center space-x-2.5">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#5a5a40] font-bold text-white text-lg tracking-wider">
          X
        </div>
        <div>
          <span className="text-xl font-serif font-bold tracking-tight text-[#2d2d2a] flex items-center">
            doc<span className="text-[#5a5a40]">X</span>
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <div className="px-3 mb-2 text-[10px] font-bold text-[#8c887d] uppercase tracking-wider">Core Tools</div>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-white text-[#5a5a40] shadow-sm font-bold border border-[#e8e4dc] border-l-2 border-l-[#5a5a40] pl-2.5'
                  : 'hover:bg-[#ede9e1]/60 text-[#6b6658] hover:text-[#2d2d2a]'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#5a5a40]' : 'text-[#8c887d]'}`} />
              <span>{item.name}</span>
            </button>
          );
        })}

        {/* Admin Menu section */}
        {user?.isAdmin && (
          <div className="mt-6 pt-4 border-t border-[#e8e4dc]">
            <div className="px-3 mb-2 text-[10px] font-bold text-[#8c887d] uppercase tracking-wider">Administration</div>
            <button
              onClick={() => setView('admin')}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                currentView === 'admin'
                  ? 'bg-white text-[#5a5a40] shadow-sm font-bold border border-[#e8e4dc] border-l-2 border-l-[#5a5a40] pl-2.5'
                  : 'hover:bg-[#ede9e1]/60 text-[#6b6658] hover:text-[#2d2d2a]'
              }`}
            >
              <adminItem.icon className={`w-4 h-4 ${currentView === 'admin' ? 'text-[#5a5a40]' : 'text-[#8c887d]'}`} />
              <span>{adminItem.name}</span>
            </button>
          </div>
        )}
      </nav>

      {/* Usage Quota Indicator & Auth block */}
      <div className="p-4 border-t border-[#e8e4dc] bg-[#ede9e1]/20 space-y-4">
        {user ? (
          <>
            {/* Quota Progress */}
            <div className="p-4 bg-[#e8e4dc] border border-[#dcd8cf] rounded-2xl space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold uppercase text-[#5a5a40] flex items-center">
                  <Sparkles className="w-3.5 h-3.5 text-[#5a5a40] mr-1 animate-pulse" /> Usage
                </span>
                <span className="font-serif italic text-[#2d2d2a]">
                  {currentUsage} / {usageLimit} left
                </span>
              </div>
              <div className="w-full bg-white rounded-full h-1.5 overflow-hidden">
                <div 
                  className="h-full bg-[#5a5a40] rounded-full transition-all duration-500" 
                  style={{ width: `${usagePct}%` }}
                />
              </div>
              {user.plan === 'free' ? (
                <button
                  onClick={() => setView('pricing')}
                  className="w-full mt-2 py-1.5 bg-[#5a5a40] hover:bg-[#5a5a40]/90 text-white text-xs font-bold rounded-lg transition-all focus:outline-none shadow-sm"
                >
                  Upgrade to Pro
                </button>
              ) : (
                <p className="text-[10px] text-[#5a5a40] text-center font-bold tracking-wider uppercase pt-1">
                  PRO Plan Status
                </p>
              )}
            </div>

            {/* Profile & Log out */}
            <div className="flex items-center justify-between px-1">
              <div className="min-w-0 flex-1 pr-2">
                <p className="text-xs font-bold text-[#2d2d2a] truncate">{user.email}</p>
                <span className={`inline-flex items-center px-2 py-0.5 mt-0.5 rounded text-[9px] font-bold uppercase font-mono ${
                  user.plan === 'pro' 
                    ? 'bg-[#5a5a40]/10 text-[#5a5a40] border border-[#5a5a40]/20' 
                    : 'bg-[#ede9e1] text-[#6b6658] border border-[#e8e4dc]'
                }`}>
                  {user.plan}
                </span>
              </div>
              <button
                onClick={onLogout}
                title="Log Out"
                className="p-1.5 text-[#6b6658] hover:text-red-600 hover:bg-red-500/10 rounded-lg transition-colors focus:outline-none"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-2">
            <p className="text-xs text-[#6b6658] mb-3 font-medium">Sign in to track limits & logs</p>
            <button
              onClick={onLoginClick}
              className="w-full flex items-center justify-center space-x-2 py-2 px-4 bg-[#5a5a40] hover:bg-[#5a5a40]/90 text-white font-bold rounded-lg text-xs transition-colors shadow-md shadow-[#5a5a40]/10"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In / Sign Up</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
