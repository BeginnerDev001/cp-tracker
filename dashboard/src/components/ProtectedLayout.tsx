// ============================================================
// WHY THIS FILE EXISTS — SECURITY ROUTING FRAMEWORK & NAVIGATION
//
// Secures paths against unauthorized access. Renders structural layout
// components (Sidebar, Top Navigation Bar) and exposes a sub-router Outlet.
// ============================================================

import React, { useState, useEffect } from 'react';
import { Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LayoutDashboard, History, User2, LogOut, Activity } from 'lucide-react';
import axios from 'axios';
import LoadingSpinner from './LoadingSpinner';

export const ProtectedLayout: React.FC = () => {
  const { isAuthenticated, isLoading, user, logoutUser } = useAuth();
  const location = useLocation();
  const [backendOnline, setBackendOnline] = useState(true);

  // Monitor backend availability dynamically in the navbar
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const url = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        await axios.get(`${url}/health`, { timeout: 1500 });
        setBackendOnline(true);
      } catch {
        setBackendOnline(false);
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return <LoadingSpinner fullScreen />;
  }

  // Redirect to login if user credentials are not found
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Sessions', path: '/sessions', icon: History },
    { name: 'Profile', path: '/profile', icon: User2 },
  ];

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* ──────────────────────────────────────────────────────────
          SIDEBAR NAVIGATION
          ────────────────────────────────────────────────────────── */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
        {/* Sidebar Header Brand */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 space-x-3">
          <div className="p-2 bg-indigo-600/10 rounded-lg text-indigo-400">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <span className="font-bold text-lg tracking-wider bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            LeetSync
          </span>
        </div>

        {/* Sidebar Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/15'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer User Details / Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/40">
          <div className="flex items-center space-x-3 px-2 py-3 rounded-lg mb-2">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-semibold text-indigo-400">
              {user?.username?.slice(0, 2).toUpperCase() || 'US'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-300 truncate">{user?.username}</p>
              <p className="text-[10px] text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logoutUser}
            className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-4.5 h-4.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ──────────────────────────────────────────────────────────
          MAIN WORKSPACE LAYOUT
          ────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/20 backdrop-blur-md flex items-center justify-between px-8 z-10">
          <div className="flex items-center space-x-3">
            <span className="text-sm font-medium text-slate-400 tracking-wide">Developer Shell Console</span>
          </div>
          
          {/* Connection / Health State Indicator */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <span className={`w-2.5 h-2.5 rounded-full ${backendOnline ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'}`} />
              <span className="text-xs font-semibold text-slate-400">
                Backend Server: {backendOnline ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
        </header>

        {/* Nested Content Scroll Frame */}
        <main className="flex-1 overflow-y-auto px-8 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ProtectedLayout;
