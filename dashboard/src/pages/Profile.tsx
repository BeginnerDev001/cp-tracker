// ============================================================
// WHY THIS FILE EXISTS — PROFILE DETAILS AND SYSTEM SPECIFICATIONS
//
// Shows credentials information (Username, Email, etc.) and exposes
// template blocks for future integration parameters.
// ============================================================

import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { User, Mail, Shield, ShieldCheck, KeyRound, Cog } from 'lucide-react';

export const Profile: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Account Profile</h1>
        <p className="text-slate-400 text-sm mt-1">Review your login credentials, token specifications, and user attributes.</p>
      </div>

      {/* Main Credentials Card */}
      <div className="glass-panel rounded-2xl shadow-xl overflow-hidden border border-slate-800">
        <div className="h-32 bg-gradient-to-r from-indigo-900 to-slate-900 flex items-end p-6">
          <div className="flex items-center space-x-4 translate-y-8">
            <div className="w-20 h-20 rounded-full bg-slate-950 border-4 border-slate-800 flex items-center justify-center font-bold text-3xl text-indigo-400">
              {user?.username?.slice(0, 2).toUpperCase() || 'US'}
            </div>
            <div className="pb-2">
              <h2 className="text-xl font-bold text-white">{user?.username}</h2>
              <span className="inline-flex items-center space-x-1 text-xs text-indigo-400 font-semibold bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 rounded-full mt-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Developer Account</span>
              </span>
            </div>
          </div>
        </div>

        {/* Info Grid details */}
        <div className="p-8 pt-16 grid grid-cols-1 md:grid-cols-2 gap-8 bg-slate-900/10">
          {/* User parameters */}
          <div className="space-y-6">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2">
              Account Attributes
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2 text-sm">
                <span className="text-slate-400 flex items-center space-x-2">
                  <User className="w-4 h-4 text-slate-500" />
                  <span>Username ID:</span>
                </span>
                <span className="font-semibold text-slate-200">{user?.username}</span>
              </div>

              <div className="flex items-center justify-between py-2 text-sm">
                <span className="text-slate-400 flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-slate-500" />
                  <span>Email Coordinates:</span>
                </span>
                <span className="font-semibold text-slate-200">{user?.email}</span>
              </div>

              <div className="flex items-center justify-between py-2 text-sm">
                <span className="text-slate-400 flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-slate-500" />
                  <span>Access Permission:</span>
                </span>
                <span className="font-semibold text-indigo-400">READ_WRITE</span>
              </div>
            </div>
          </div>

          {/* System status placeholder for expansion */}
          <div className="space-y-6">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2">
              Sync Integration Settings
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-start justify-between py-2 text-sm">
                <span className="text-slate-400 flex items-center space-x-2 mt-0.5">
                  <KeyRound className="w-4 h-4 text-slate-500" />
                  <span>Extension Sync:</span>
                </span>
                <div className="text-right">
                  <span className="text-emerald-400 font-semibold">Active & Connected</span>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                    Browser extension uses active JWT cookies to validate connection channels.
                  </p>
                </div>
              </div>

              <div className="flex items-start justify-between py-2 text-sm">
                <span className="text-slate-400 flex items-center space-x-2 mt-0.5">
                  <Cog className="w-4 h-4 text-slate-500" />
                  <span>API Key Config:</span>
                </span>
                <div className="text-right">
                  <span className="text-slate-500 italic">Future Expansion Available</span>
                  <p className="text-[10px] text-slate-600 mt-1 leading-relaxed">
                    Configure webhooks or personal tokens to query stats programmatically.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
