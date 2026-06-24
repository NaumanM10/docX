/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar.tsx';
import Dashboard from './components/Dashboard.tsx';
import Pricing from './components/Pricing.tsx';
import PdfTools from './components/PdfTools.tsx';
import AdminPanel from './components/AdminPanel.tsx';
import AuthModal from './components/AuthModal.tsx';
import { Sparkles, Info, ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function App() {
  const [currentView, setView] = useState('dashboard');
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [notif, setNotif] = useState<{ type: 'info' | 'success' | 'warn'; msg: string } | null>(null);

  // Load local session on mount
  useEffect(() => {
    const cachedToken = localStorage.getItem('docx_token');
    const cachedUser = localStorage.getItem('docx_user');

    if (cachedToken && cachedUser) {
      setUser(JSON.parse(cachedUser));
      // Verify token and fetch live quota stats
      fetchStats(cachedToken);
    }
  }, []);

  const fetchStats = async (token: string) => {
    try {
      const response = await fetch('/api/usage/stats', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (response.ok) {
        setStats(data);
        // Sync user state plan
        const updatedUser = { ...user, plan: data.plan, usageToday: data.usageToday, dailyUsageLimit: data.dailyUsageLimit };
        setUser(updatedUser);
        localStorage.setItem('docx_user', JSON.stringify(updatedUser));
      } else {
        // Token expired/invalid
        handleLogout();
      }
    } catch (e) {
      console.error('Failed to sync telemetry stats', e);
    }
  };

  const handleAuthSuccess = (token: string, loggedUser: any) => {
    setUser(loggedUser);
    setIsAuthOpen(false);
    fetchStats(token);
    showNotification('success', 'Logged in successfully! Telemetry synchronized.');
  };

  const handleLogout = () => {
    localStorage.removeItem('docx_token');
    localStorage.removeItem('docx_user');
    setUser(null);
    setStats(null);
    setView('dashboard');
    showNotification('info', 'Logged out successfully.');
  };

  const handlePlanUpdate = (updatedUser: any) => {
    setUser(updatedUser);
    localStorage.setItem('docx_user', JSON.stringify(updatedUser));
    const token = localStorage.getItem('docx_token');
    if (token) fetchStats(token);
    showNotification('success', `Subscription status updated to: ${updatedUser.plan.toUpperCase()}`);
  };

  const triggerStatsSync = () => {
    const token = localStorage.getItem('docx_token');
    if (token) fetchStats(token);
  };

  const showNotification = (type: 'info' | 'success' | 'warn', msg: string) => {
    setNotif({ type, msg });
    setTimeout(() => setNotif(null), 4000);
  };

  return (
    <div className="flex h-screen w-screen bg-[#fdfbf7] text-[#2d2d2a] font-sans overflow-hidden select-none">
      {/* Sidebar Navigation Panel */}
      <Sidebar 
        currentView={currentView} 
        setView={setView} 
        user={user} 
        onLogout={handleLogout} 
        onLoginClick={() => setIsAuthOpen(true)}
        stats={stats}
      />

      {/* Main Panel Content Stage */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#fdfbf7] overflow-hidden relative">
        {/* Floating notifications */}
        {notif && (
          <div className="absolute top-4 right-4 z-50 flex items-center space-x-2 py-3 px-4 rounded-xl border bg-white border-[#e8e4dc] shadow-md animate-fade-in text-xs font-semibold backdrop-blur-md">
            {notif.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            {notif.type === 'info' && <Info className="w-4 h-4 text-[#5a5a40]" />}
            {notif.type === 'warn' && <ShieldAlert className="w-4 h-4 text-red-600" />}
            <span className="text-[#2d2d2a]">{notif.msg}</span>
          </div>
        )}

        {/* Global Premium Upgrade Banner for free tier accounts */}
        {user && user.plan === 'free' && currentView !== 'pricing' && (
          <div className="bg-[#ede9e1] border-b border-[#e8e4dc] py-2.5 px-6 flex items-center justify-between text-xs text-[#5a5a40]">
            <span className="flex items-center font-medium">
              <Sparkles className="w-3.5 h-3.5 mr-2 text-[#5a5a40]" />
              You are currently using docX Free Tier with a limit of {user.dailyUsageLimit} conversions/day.
            </span>
            <button
              onClick={() => setView('pricing')}
              className="px-2.5 py-1 bg-[#5a5a40] hover:bg-[#5a5a40]/90 text-white font-bold rounded transition-all text-[11px] uppercase tracking-wider"
            >
              Go Pro
            </button>
          </div>
        )}

        {/* Main Viewport Content Stage Scroll */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          {currentView === 'dashboard' && (
            <Dashboard 
              user={user} 
              stats={stats} 
              setView={setView} 
              onLoginClick={() => setIsAuthOpen(true)} 
            />
          )}

          {currentView === 'pricing' && (
            <Pricing 
              user={user} 
              onPlanUpdate={handlePlanUpdate} 
              onLoginClick={() => setIsAuthOpen(true)} 
            />
          )}

          {['merge', 'split', 'compress', 'pdf-to-image', 'image-to-pdf'].includes(currentView) && (
            <PdfTools 
              toolType={currentView as any} 
              user={user} 
              stats={stats} 
              onActionCompleted={triggerStatsSync} 
              onLoginClick={() => setIsAuthOpen(true)}
              setView={setView}
            />
          )}

          {currentView === 'admin' && user?.isAdmin ? (
            <AdminPanel user={user} />
          ) : currentView === 'admin' ? (
            <div className="p-8 text-center bg-[#ede9e1]/40 border border-[#e8e4dc] rounded-3xl animate-fade-in max-w-2xl mx-auto text-[#2d2d2a]">
              <ShieldAlert className="w-12 h-12 text-red-600 mx-auto mb-4" />
              <h2 className="text-xl font-serif font-bold text-[#2d2d2a]">Access Denied</h2>
              <p className="text-sm text-[#6b6658] mt-2 font-medium">
                This panel contains strict business database records, platform logs, and system controls. Administrative privileges are required to view this page.
              </p>
            </div>
          ) : null}
        </div>
      </main>

      {/* Pop-up Auth Modal */}
      <AuthModal 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
