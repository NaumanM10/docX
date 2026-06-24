/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, BarChart3, Settings, ShieldCheck, History, 
  Trash2, ToggleLeft, ToggleRight, DollarSign, Activity, 
  Search, RefreshCw, Loader, Check, CheckCircle2 
} from 'lucide-react';

interface AdminPanelProps {
  user: any;
}

export default function AdminPanel({ user }: AdminPanelProps) {
  const [stats, setStats] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [logsList, setLogsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Settings edit states
  const [freeLimit, setFreeLimit] = useState(5);
  const [proLimit, setProLimit] = useState(1000);
  const [proPrice, setProPrice] = useState(2);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // Search/Filter states
  const [userQuery, setUserQuery] = useState('');
  const [logQuery, setLogQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'logs' | 'settings'>('stats');

  const fetchAdminData = async () => {
    setLoading(true);
    setError('');
    
    try {
      const headers = { 'Authorization': `Bearer token_${user?.id}` };

      // Parallelize fetches
      const [statsRes, usersRes, logsRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/users', { headers }),
        fetch('/api/admin/logs', { headers })
      ]);

      if (!statsRes.ok || !usersRes.ok || !logsRes.ok) {
        throw new Error('Admin authorization failed or database inaccessible');
      }

      const statsData = await statsRes.json();
      const usersData = await usersRes.json();
      const logsData = await logsRes.json();

      setStats(statsData);
      setUsersList(usersData);
      setLogsList(logsData);

      // Initialize settings edit states
      setFreeLimit(statsData.settings?.freeTierLimit ?? 5);
      setProLimit(statsData.settings?.proTierLimit ?? 1000);
      setProPrice(statsData.settings?.proPrice ?? 2);
    } catch (err: any) {
      setError(err.message || 'Failed to load admin telemetry records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.isAdmin) {
      fetchAdminData();
    }
  }, [user]);

  if (!user?.isAdmin) {
    return (
      <div className="p-8 text-center bg-[#ede9e1]/40 border border-[#e8e4dc] rounded-3xl animate-fade-in max-w-2xl mx-auto text-[#2d2d2a]">
        <ShieldCheck className="w-12 h-12 text-red-600 mx-auto mb-4" />
        <h2 className="text-xl font-serif font-bold text-[#2d2d2a]">Access Denied</h2>
        <p className="text-sm text-[#6b6658] mt-2 font-medium">
          This panel contains strict business database records, platform logs, and system controls. Administrative privileges are required to view this page.
        </p>
      </div>
    );
  }

  const handleTogglePlan = async (targetUser: any) => {
    const nextPlan = targetUser.plan === 'pro' ? 'free' : 'pro';
    try {
      const response = await fetch(`/api/admin/users/${targetUser.id}/plan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer token_${user.id}`
        },
        body: JSON.stringify({ plan: nextPlan })
      });

      if (!response.ok) throw new Error('Failed to change plan');
      fetchAdminData(); // Refresh list
    } catch (e: any) {
      alert(e.message || 'Failed to alter user subscription plan.');
    }
  };

  const handleDeleteUser = async (targetUserId: string, email: string) => {
    if (!window.confirm(`Are you absolutely sure you want to delete user ${email}? This cleans up their usage history. This is irreversible.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/users/${targetUserId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer token_${user.id}`
        }
      });

      if (!response.ok) throw new Error('Failed to delete user');
      fetchAdminData(); // Refresh list
    } catch (e: any) {
      alert(e.message || 'Failed to delete user.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSuccess(false);

    try {
      const response = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer token_${user.id}`
        },
        body: JSON.stringify({
          freeTierLimit: freeLimit,
          proTierLimit: proLimit,
          proPrice: proPrice
        })
      });

      if (!response.ok) throw new Error('Failed to save settings');
      setSettingsSuccess(true);
      fetchAdminData();
      setTimeout(() => setSettingsSuccess(false), 3000);
    } catch (e: any) {
      alert(e.message || 'Failed to update system settings.');
    }
  };

  // Human-readable sizes helper
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Filters
  const filteredUsers = usersList.filter(u => 
    u.email.toLowerCase().includes(userQuery.toLowerCase()) ||
    u.id.toLowerCase().includes(userQuery.toLowerCase()) ||
    u.plan.toLowerCase().includes(userQuery.toLowerCase())
  );

  const filteredLogs = logsList.filter(l => 
    l.userEmail.toLowerCase().includes(logQuery.toLowerCase()) ||
    l.action.toLowerCase().includes(logQuery.toLowerCase()) ||
    l.fileName.toLowerCase().includes(logQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in text-[#2d2d2a]">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#e8e4dc] pb-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-serif font-bold text-[#2d2d2a] flex items-center">
            <ShieldCheck className="w-5.5 h-5.5 text-[#5a5a40] mr-2" /> Admin Operations Insights
          </h1>
          <p className="text-xs text-[#6b6658] font-medium">
            Real-time subscriber stats, server-side manipulation usage tracking, database controls, and general SaaS performance.
          </p>
        </div>
        <button
          onClick={fetchAdminData}
          disabled={loading}
          className="mt-3 sm:mt-0 flex items-center justify-center space-x-1.5 py-1.5 px-3.5 bg-white hover:bg-[#fdfbf7] border border-[#e8e4dc] text-xs font-bold rounded-xl text-[#5a5a40] disabled:opacity-50 transition-colors focus:outline-none shadow-sm"
        >
          {loading ? (
            <Loader className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>{loading ? 'Syncing...' : 'Reload Telemetry'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 rounded-xl">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-[#e8e4dc] space-x-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('stats')}
          className={`pb-2.5 border-b-2 transition-all ${
            activeTab === 'stats' ? 'border-[#5a5a40] text-[#2d2d2a] font-bold' : 'border-transparent text-[#8c887d] hover:text-[#5a5a40]'
          }`}
        >
          SaaS Telemetry
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-2.5 border-b-2 transition-all ${
            activeTab === 'users' ? 'border-[#5a5a40] text-[#2d2d2a] font-bold' : 'border-transparent text-[#8c887d] hover:text-[#5a5a40]'
          }`}
        >
          Accounts Registry ({usersList.length})
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`pb-2.5 border-b-2 transition-all ${
            activeTab === 'logs' ? 'border-[#5a5a40] text-[#2d2d2a] font-bold' : 'border-transparent text-[#8c887d] hover:text-[#5a5a40]'
          }`}
        >
          System-wide logs
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-2.5 border-b-2 transition-all ${
            activeTab === 'settings' ? 'border-[#5a5a40] text-[#2d2d2a] font-bold' : 'border-transparent text-[#8c887d] hover:text-[#5a5a40]'
          }`}
        >
          System Controls
        </button>
      </div>

      {/* Loading state spinner */}
      {loading && !stats && (
        <div className="py-20 text-center text-[#8c887d]">
          <Loader className="w-8 h-8 animate-spin mx-auto text-[#5a5a40] mb-3" />
          <p className="text-xs font-medium">Fetching live database telemetry...</p>
        </div>
      )}

      {/* Tab Contents: Stats Overview */}
      {!loading && stats && activeTab === 'stats' && (
        <div className="space-y-6">
          {/* Bento metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-2">
              <div className="flex items-center justify-between text-[#8c887d]">
                <span className="text-[10px] font-bold uppercase tracking-wider">Total Accounts</span>
                <Users className="w-4 h-4 text-[#8c887d]" />
              </div>
              <p className="text-3xl font-serif font-bold tracking-tight text-[#2d2d2a] font-mono">{stats.totalUsers}</p>
              <p className="text-[10px] text-[#8c887d] font-medium">Registered users in sandbox database</p>
            </div>

            <div className="p-5 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-2">
              <div className="flex items-center justify-between text-[#8c887d]">
                <span className="text-[10px] font-bold uppercase tracking-wider">All-Time Actions</span>
                <Activity className="w-4 h-4 text-[#8c887d]" />
              </div>
              <p className="text-3xl font-serif font-bold tracking-tight text-[#2d2d2a] font-mono">{stats.totalConversions}</p>
              <p className="text-[10px] text-[#8c887d] font-medium">{stats.conversionsToday} operations completed today</p>
            </div>

            <div className="p-5 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-2">
              <div className="flex items-center justify-between text-[#8c887d]">
                <span className="text-[10px] font-bold uppercase tracking-wider">Active Subscribers</span>
                <ShieldCheck className="w-4 h-4 text-[#5a5a40]" />
              </div>
              <p className="text-3xl font-serif font-bold tracking-tight text-[#5a5a40] font-mono">{stats.proUsers}</p>
              <p className="text-[10px] text-[#8c887d] font-medium">
                {Math.round((stats.proUsers / (stats.totalUsers || 1)) * 100)}% conversion rate
              </p>
            </div>

            <div className="p-5 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-2">
              <div className="flex items-center justify-between text-[#8c887d]">
                <span className="text-[10px] font-bold uppercase tracking-wider">Estimated Monthly MRR</span>
                <DollarSign className="w-4 h-4 text-[#5a5a40]" />
              </div>
              <p className="text-3xl font-serif font-bold tracking-tight text-[#5a5a40] font-mono">${stats.simulatedMonthlyRevenue}</p>
              <p className="text-[10px] text-[#8c887d] font-medium">${stats.settings?.proPrice || 2} / user monthly recurring billing</p>
            </div>
          </div>

          {/* Graphical Bento boxes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tool Distribution graph */}
            <div className="p-6 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-[#8c887d]" />
                <h3 className="text-sm font-serif font-bold text-[#2d2d2a]">Tool Action Distribution</h3>
              </div>
              
              <div className="space-y-3.5 pt-2">
                {Object.entries(stats.toolCounts || {}).map(([tool, count]: any) => {
                  const total = stats.totalConversions || 1;
                  const percent = Math.round((count / total) * 100);
                  return (
                    <div key={tool} className="space-y-1">
                      <div className="flex justify-between text-xs text-[#6b6658]">
                        <span className="capitalize font-semibold">{tool.replace(/-/g, ' ')}</span>
                        <span className="font-mono font-medium text-[#8c887d]">{count} conversions ({percent}%)</span>
                      </div>
                      <div className="w-full bg-[#ede9e1] rounded-full h-2">
                        <div 
                          className="bg-[#5a5a40] h-full rounded-full" 
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Insights list */}
            <div className="p-6 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-[#8c887d]" />
                <h3 className="text-sm font-serif font-bold text-[#2d2d2a]">Platform Health Report</h3>
              </div>
              
              <div className="divide-y divide-[#e8e4dc] text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#6b6658] font-medium">Database Engine State</span>
                  <span className="text-[#5a5a40] font-mono font-bold flex items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5a5a40] mr-1 animate-pulse"></span> Synchronized
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#6b6658] font-medium">File Storage Limit</span>
                  <span className="text-[#2d2d2a] font-mono font-bold font-semibold">50MB per upload (Allocated)</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#6b6658] font-medium">Daily Free Limit settings</span>
                  <span className="text-[#2d2d2a] font-mono font-bold font-semibold">{stats.settings?.freeTierLimit} conversions/day</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#6b6658] font-medium">Pricing tier</span>
                  <span className="text-[#2d2d2a] font-mono font-bold font-semibold">${stats.settings?.proPrice} USD monthly</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Contents: Accounts Registry */}
      {activeTab === 'users' && (
        <div className="p-6 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-sm font-serif font-bold text-[#2d2d2a]">Registered Customer Database ({usersList.length})</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c887d]" />
              <input
                type="text"
                placeholder="Search email/plan..."
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                className="pl-9 pr-4 py-1.5 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] rounded-xl text-xs text-[#2d2d2a] focus:outline-none placeholder-[#8c887d] w-48 transition-colors"
              />
            </div>
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e8e4dc] text-[#8c887d] text-[10px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">User Details</th>
                  <th className="py-3 px-4">Plan Status</th>
                  <th className="py-3 px-4">Usage Today</th>
                  <th className="py-3 px-4">All-time</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e4dc] text-sm">
                {filteredUsers.map((u: any) => (
                  <tr key={u.id} className="hover:bg-[#ede9e1]/20 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div>
                        <span className="font-semibold text-[#2d2d2a]">{u.email}</span>
                        {u.isAdmin && (
                          <span className="ml-2 px-1.5 py-0.5 rounded text-[8px] font-bold font-mono bg-[#ede9e1] text-[#5a5a40] border border-[#e8e4dc] uppercase">
                            Admin
                          </span>
                        )}
                        <p className="text-[10px] text-[#8c887d] font-mono mt-0.5">ID: {u.id} • Registered {new Date(u.createdAt).toLocaleDateString()}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase border ${
                        u.plan === 'pro' 
                          ? 'bg-[#ede9e1] text-[#5a5a40] border-[#e8e4dc]' 
                          : 'bg-[#f5f2ed] text-[#8c887d] border-[#e8e4dc]'
                      }`}>
                        {u.plan}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#6b6658] font-semibold whitespace-nowrap">
                      {u.usageToday} / {u.dailyUsageLimit}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#6b6658] font-semibold whitespace-nowrap">
                      {u.usageCount}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleTogglePlan(u)}
                          title={`Toggle subscription to ${u.plan === 'pro' ? 'free' : 'pro'}`}
                          className="p-1 text-[#8c887d] hover:text-[#5a5a40] hover:bg-[#ede9e1]/50 rounded-lg transition-colors"
                        >
                          {u.plan === 'pro' ? <ToggleRight className="w-5 h-5 text-[#5a5a40]" /> : <ToggleLeft className="w-5 h-5 text-[#8c887d]" />}
                        </button>
                        {!u.isAdmin && (
                          <button
                            onClick={() => handleDeleteUser(u.id, u.email)}
                            title="Delete Account"
                            className="p-1 text-[#8c887d] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Contents: Logs */}
      {activeTab === 'logs' && (
        <div className="p-6 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-sm font-serif font-bold text-[#2d2d2a]">Global Platform Log Entries ({logsList.length})</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c887d]" />
              <input
                type="text"
                placeholder="Search email/file/action..."
                value={logQuery}
                onChange={(e) => setLogQuery(e.target.value)}
                className="pl-9 pr-4 py-1.5 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] rounded-xl text-xs text-[#2d2d2a] focus:outline-none placeholder-[#8c887d] w-48 transition-colors"
              />
            </div>
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e8e4dc] text-[#8c887d] text-[10px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Document Details</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e4dc] text-sm">
                {filteredLogs.map((l: any) => (
                  <tr key={l.id} className="hover:bg-[#ede9e1]/20 transition-colors">
                    <td className="py-3 px-4 font-semibold text-[#2d2d2a] whitespace-nowrap">
                      {l.userEmail}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-xs text-[#6b6658]">
                      <span className={`px-1.5 py-0.5 rounded uppercase text-[9px] border font-bold ${
                        ['subscribe', 'cancel'].includes(l.action) 
                          ? 'bg-[#ede9e1] text-[#5a5a40] border-[#e8e4dc]' 
                          : 'bg-[#f5f2ed] text-[#8c887d] border-[#e8e4dc]'
                      }`}>
                        {l.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#6b6658] max-w-xs truncate">
                      <span title={l.fileName}>{l.fileName}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#8c887d] whitespace-nowrap">
                      {l.fileSize ? formatBytes(l.fileSize) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#8c887d] whitespace-nowrap">
                      {new Date(l.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Contents: System Controls Settings */}
      {activeTab === 'settings' && (
        <div className="p-6 bg-white border border-[#e8e4dc] rounded-2xl shadow-sm space-y-6 max-w-xl">
          <div className="space-y-1">
            <h3 className="text-sm font-serif font-bold text-[#2d2d2a]">Global Quotas & Pricing Controls</h3>
            <p className="text-xs text-[#6b6658] font-medium">Alter free daily limits, billing price ratios, and active enterprise queues.</p>
          </div>

          {settingsSuccess && (
            <div className="p-3 text-xs font-semibold text-emerald-600 border border-emerald-200 bg-emerald-50 rounded-xl flex items-center">
              <CheckCircle2 className="w-4 h-4 mr-1.5 flex-shrink-0" /> Settings updated successfully in the sandbox DB.
            </div>
          )}

          <form onSubmit={handleSaveSettings} className="space-y-4 pt-2 border-t border-[#e8e4dc]">
            <div>
              <label className="block text-[10px] font-bold text-[#8c887d] uppercase tracking-wider mb-1">Free Tier Daily Limit (Conversions)</label>
              <input
                type="number"
                required
                value={freeLimit}
                onChange={(e) => setFreeLimit(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] text-xs text-[#2d2d2a] rounded-xl focus:outline-none font-mono"
              />
              <p className="text-[10px] text-[#8c887d] mt-1 font-medium">Number of standard PDF actions allowed before paywall blocking (default 5).</p>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[#8c887d] uppercase tracking-wider mb-1">Pro Tier Daily Limit (Conversions)</label>
              <input
                type="number"
                required
                value={proLimit}
                onChange={(e) => setProLimit(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] text-xs text-[#2d2d2a] rounded-xl focus:outline-none font-mono"
              />
              <p className="text-[10px] text-[#8c887d] mt-1 font-medium">Max daily operations allocated to premium accounts (default 1000).</p>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[#8c887d] uppercase tracking-wider mb-1">Pro Plan Price ($ USD / month)</label>
              <input
                type="number"
                required
                value={proPrice}
                onChange={(e) => setProPrice(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] text-xs text-[#2d2d2a] rounded-xl focus:outline-none font-mono"
              />
              <p className="text-[10px] text-[#8c887d] mt-1 font-medium">Estimated simulation pricing model applied to subscriber revenue stats (default $2).</p>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#5a5a40] hover:bg-[#5a5a40]/90 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-colors focus:outline-none"
            >
              Commit Configuration Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
