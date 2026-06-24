/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  Merge, Scissors, Shrink, Image, FileImage, 
  Sparkles, History, Search, FileText, ArrowRight, CheckCircle2 
} from 'lucide-react';

interface DashboardProps {
  user: any;
  stats: any;
  setView: (view: string) => void;
  onLoginClick: () => void;
}

export default function Dashboard({ user, stats, setView, onLoginClick }: DashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('all');

  const tools = [
    { id: 'merge', name: 'Merge PDF', desc: 'Combine multiple PDF files into a single document in custom sequence.', icon: Merge, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/15' },
    { id: 'split', name: 'Split PDF', desc: 'Extract specific page ranges or single pages from a PDF document instantly.', icon: Scissors, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/15' },
    { id: 'compress', name: 'Compress PDF', desc: 'Optimize content streams and shrink file size without losing text quality.', icon: Shrink, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/15' },
    { id: 'pdf-to-image', name: 'PDF to Image', desc: 'Render individual PDF pages into high-fidelity downloadable PNG files.', icon: Image, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20 hover:bg-purple-500/15' },
    { id: 'image-to-pdf', name: 'Image to PDF', desc: 'Convert JPG, PNG, or GIF images into standard formatted PDF pages.', icon: FileImage, color: 'text-rose-400 bg-rose-500/10 border-rose-500/20 hover:bg-rose-500/15' },
  ];

  // Stats fallbacks
  const usageToday = stats?.usageToday ?? 0;
  const limitToday = stats?.dailyUsageLimit ?? 5;
  const totalConversions = stats?.usageCount ?? (user?.usageCount ?? 0);
  const planName = stats?.plan ?? (user?.plan ?? 'free');
  const historyLogs = stats?.logs ?? [];

  // Filter logs
  const filteredLogs = historyLogs.filter((log: any) => {
    const matchesSearch = log.fileName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          log.action.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterAction === 'all' || log.action === filterAction;
    return matchesSearch && matchesFilter;
  });

  // Helper for human-readable sizes
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'merge': return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ede9e1] text-[#5a5a40] border border-[#e8e4dc] uppercase">Merge</span>;
      case 'split': return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-100 uppercase">Split</span>;
      case 'compress': return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-100 uppercase">Compress</span>;
      case 'pdf-to-image': return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-100 uppercase">PDF to PNG</span>;
      case 'image-to-pdf': return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-100 uppercase">Image to PDF</span>;
      case 'subscribe': return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5a5a40]/15 text-[#5a5a40] border border-[#5a5a40]/20">UPGRADE</span>;
      case 'cancel': return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-100 text-zinc-600 border border-zinc-200">CANCEL</span>;
      default: return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-100 text-zinc-600 uppercase">{action}</span>;
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-[#2d2d2a]">
      {/* Top Banner Greeting */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between p-8 bg-[#f5f2ed] border border-[#e8e4dc] rounded-3xl relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -mr-32 -mt-32 opacity-40"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#ede9e1] rounded-full -ml-16 -mb-16 opacity-40"></div>

        <div className="space-y-1.5 z-10">
          <h1 className="text-2xl md:text-3xl font-serif font-bold tracking-tight text-[#2d2d2a] flex items-center">
            Welcome to docX{user ? `, ${user.email.split('@')[0]}` : ''}
            <Sparkles className="w-5 h-5 ml-2.5 text-[#5a5a40]" />
          </h1>
          <p className="text-sm text-[#6b6658] max-w-2xl leading-relaxed">
            A premium natural-toned full-stack toolbox to manipulate, combine, optimize, and parse PDF files instantly with secure server-side operations.
          </p>
        </div>
        {!user && (
          <button 
            onClick={onLoginClick}
            className="mt-4 md:mt-0 px-6 py-3 bg-[#5a5a40] hover:opacity-90 font-bold text-white text-xs rounded-2xl transition-all shadow-md shadow-[#5a5a40]/20 flex items-center justify-center space-x-2 z-10 active:scale-95"
          >
            <span>Get Started & Unlock History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-[#e8e4dc] rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] font-bold text-[#8c887d] uppercase tracking-wider">Active Plan</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-serif font-bold tracking-tight text-[#2d2d2a] uppercase">{planName}</span>
            {planName === 'free' ? (
              <button 
                onClick={() => setView('pricing')}
                className="text-xs text-[#5a5a40] hover:underline font-bold focus:outline-none"
              >
                Go Pro
              </button>
            ) : (
              <span className="text-xs text-[#5a5a40] font-bold flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active
              </span>
            )}
          </div>
        </div>

        <div className="p-5 bg-white border border-[#e8e4dc] rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] font-bold text-[#8c887d] uppercase tracking-wider">Usage Today</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-serif font-bold tracking-tight text-[#2d2d2a]">
              {usageToday} <span className="text-sm font-normal text-[#8c887d]">/ {limitToday}</span>
            </span>
            <span className="text-xs font-medium text-[#6b6658]">
              {Math.max(0, limitToday - usageToday)} remaining
            </span>
          </div>
        </div>

        <div className="p-5 bg-white border border-[#e8e4dc] rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] font-bold text-[#8c887d] uppercase tracking-wider">Total Conversions</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-serif font-bold tracking-tight text-[#2d2d2a]">{totalConversions}</span>
            <span className="text-xs text-[#6b6658] font-medium">All-time operations</span>
          </div>
        </div>

        <div className="p-5 bg-white border border-[#e8e4dc] rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] font-bold text-[#8c887d] uppercase tracking-wider">API Latency / Nodes</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-serif font-bold tracking-tight text-[#5a5a40]">~8ms</span>
            <span className="text-[10px] text-[#8c887d] font-bold flex items-center uppercase">
              <span className="w-2 h-2 rounded-full bg-[#5a5a40] mr-1"></span> Server Live
            </span>
          </div>
        </div>
      </div>

      {/* Tools Grid Section */}
      <div className="space-y-4">
        <h2 className="text-xl font-serif font-bold tracking-tight text-[#2d2d2a] flex items-center">
          PDF Management Tools
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                onClick={() => setView(tool.id)}
                className="p-6 text-left bg-white border border-[#e8e4dc] hover:border-[#5a5a40]/30 hover:bg-[#fdfbf7] rounded-3xl transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#5a5a40]/5 flex flex-col h-full group"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center border border-[#e8e4dc] bg-[#ede9e1] text-[#5a5a40] mb-4 group-hover:bg-[#5a5a40] group-hover:text-white group-hover:border-[#5a5a40] transition-all">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-serif font-bold text-[#2d2d2a] group-hover:text-[#5a5a40] transition-colors flex items-center justify-between">
                  <span>{tool.name}</span>
                  <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-4px] group-hover:translate-x-0" />
                </h3>
                <p className="mt-2 text-xs text-[#6b6658] leading-relaxed flex-1 font-medium">
                  {tool.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Document Vault / Conversion History Logs */}
      {user ? (
        <div className="p-6 bg-white border border-[#e8e4dc] rounded-3xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-2">
              <History className="w-5 h-5 text-[#8c887d]" />
              <h2 className="text-lg font-serif font-bold tracking-tight text-[#2d2d2a]">Your PDF Vault & Logs</h2>
            </div>
            
            {/* Log Search and Filter */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8c887d]" />
                <input
                  type="text"
                  placeholder="Search vault..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-1.5 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] rounded-lg text-xs text-[#2d2d2a] focus:outline-none placeholder-[#8c887d] w-44 transition-colors"
                />
              </div>

              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="px-3 py-1.5 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] rounded-lg text-xs text-[#6b6658] focus:outline-none cursor-pointer"
              >
                <option value="all">All Actions</option>
                <option value="merge">Merge</option>
                <option value="split">Split</option>
                <option value="compress">Compress</option>
                <option value="pdf-to-image">PDF to PNG</option>
                <option value="image-to-pdf">Image to PDF</option>
              </select>
            </div>
          </div>

          {filteredLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e8e4dc] text-[#8c887d] text-xs font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Document / Operation Details</th>
                    <th className="py-3 px-4">Size</th>
                    <th className="py-3 px-4 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e4dc]/50 text-sm">
                  {filteredLogs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-[#ede9e1]/20 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        {getActionBadge(log.action)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#2d2d2a] max-w-xs truncate">
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-[#8c887d] flex-shrink-0" />
                          <span title={log.fileName}>{log.fileName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#6b6658] whitespace-nowrap">
                        {log.fileSize ? formatBytes(log.fileSize) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#6b6658] whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center text-[#8c887d] border border-dashed border-[#e8e4dc] rounded-2xl bg-[#fdfbf7]">
              <FileText className="w-12 h-12 mx-auto text-[#e8e4dc] mb-3" />
              <p className="text-sm font-bold text-[#2d2d2a]">No vault documents found</p>
              <p className="text-xs text-[#6b6658] mt-1">Conversions you complete will be logged safely in your dashboard.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="p-8 text-center bg-[#f5f2ed] border border-dashed border-[#e8e4dc] rounded-2xl shadow-sm">
          <History className="w-10 h-10 mx-auto text-[#8c887d] mb-3" />
          <h3 className="text-base font-serif font-bold text-[#2d2d2a]">Unlock Document History</h3>
          <p className="mt-1.5 text-xs text-[#6b6658] max-w-md mx-auto leading-relaxed font-medium">
            Register a free account to track your operations, browse completed files, download transaction logs, and manage subscription features.
          </p>
          <button
            onClick={onLoginClick}
            className="mt-4 px-4 py-2 bg-[#5a5a40] hover:opacity-90 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
          >
            Sign In / Sign Up
          </button>
        </div>
      )}
    </div>
  );
}
