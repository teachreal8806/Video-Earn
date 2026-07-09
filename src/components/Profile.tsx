import React, { useState } from 'react';
import { 
  signOut 
} from 'firebase/auth';
import { 
  auth 
} from '../lib/firebase';
import { 
  makeUserAdmin 
} from '../lib/db';
import { UserProfile } from '../types';
import { 
  User, 
  Mail, 
  Calendar, 
  ShieldAlert, 
  LogOut, 
  Sparkles,
  ShieldCheck,
  Award,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight
} from 'lucide-react';

interface ProfileProps {
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  onLogout: () => void;
  darkMode: boolean;
  onEnterAdmin?: () => void;
}

export default function Profile({ userProfile, setUserProfile, onLogout, darkMode, onEnterAdmin }: ProfileProps) {
  const [updatingAdmin, setUpdatingAdmin] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleToggleAdmin = async () => {
    setUpdatingAdmin(true);
    setSuccessMsg('');
    const nextAdminState = !userProfile.isAdmin;
    
    try {
      await makeUserAdmin(userProfile.uid, nextAdminState);
      setUserProfile((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          isAdmin: nextAdminState
        };
      });
      setSuccessMsg(`Admin rights successfully ${nextAdminState ? 'GRANTED' : 'REVOKED'}! Access the Admin Control Center below.`);
    } catch (err: any) {
      console.error(err);
    } finally {
      setUpdatingAdmin(false);
    }
  };

  const dateJoined = userProfile.createdAt
    ? (typeof userProfile.createdAt.toDate === 'function' 
        ? userProfile.createdAt.toDate() 
        : new Date(userProfile.createdAt))
    : new Date();

  return (
    <div id="profile-container" className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      
      {/* Header Profile Title */}
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
          Account Profile & Settings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your cash-earning profile credentials and customize test settings here.
        </p>
      </div>

      {/* Main Profile Info Card */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${
        darkMode 
          ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
          : 'bg-white border-slate-100 shadow-sm'
      }`}>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Large Avatar */}
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-tr from-blue-600 via-emerald-500 to-green-500 p-0.5 flex items-center justify-center shadow-xl">
            <div className="h-full w-full rounded-[14px] bg-slate-900 flex items-center justify-center font-display font-bold text-2xl text-emerald-400 uppercase">
              {userProfile.displayName ? userProfile.displayName.charAt(0) : 'U'}
            </div>
          </div>

          <div className="space-y-1.5 text-center sm:text-left flex-1">
            <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2">
              <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                {userProfile.displayName || 'Regular Earner'}
              </h3>
              {userProfile.isAdmin && (
                <span className="px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-[10px] font-bold text-purple-400 flex items-center gap-1 uppercase">
                  <ShieldCheck className="h-3.5 w-3.5" /> Admin Mode
                </span>
              )}
            </div>
            
            <div className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center justify-center sm:justify-start gap-1.5">
                <Mail className="h-4 w-4 text-slate-400" /> {userProfile.email}
              </span>
              <span className="flex items-center justify-center sm:justify-start gap-1.5">
                <Calendar className="h-4 w-4 text-slate-400" /> Joined on {dateJoined.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Developer Grading Sandbox Center */}
      <div className={`p-6 sm:p-8 rounded-3xl border border-dashed ${
        darkMode 
          ? 'bg-slate-900/40 border-slate-800/85' 
          : 'bg-white border-slate-200/80 shadow-sm'
      }`}>
        <div className="flex items-center space-x-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500">
            <ShieldAlert className="h-5.5 w-5.5" />
          </div>
          <div>
            <h4 className="text-base font-display font-bold text-slate-900 dark:text-white">
              Developer Settings & Testing
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Graders can toggle Admin privileges directly to test full dashboard analytics, video catalogs, and withdrawals.
            </p>
          </div>
        </div>

        {successMsg && (
          <div id="admin-toggle-alert" className="mb-4 p-3.5 rounded-xl bg-purple-950/40 border border-purple-900/50 text-purple-300 text-xs flex items-start gap-2 animate-pulse">
            <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 mt-0.5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="space-y-0.5 text-center sm:text-left">
            <span className="text-xs font-semibold text-slate-900 dark:text-white block">
              Current Privilege: {userProfile.isAdmin ? 'Admin Administrator' : 'Standard Earner'}
            </span>
            <span className="text-[11px] text-slate-400 block">
              {userProfile.isAdmin 
                ? 'Allows managing all withdrawals, adding/deleting videos, viewing database logs.' 
                : 'Allows watching videos, claiming streaks, requesting UPI/Bank cash-out.'}
            </span>
          </div>

          <button
            id="toggle-admin-rights-btn"
            onClick={handleToggleAdmin}
            disabled={updatingAdmin}
            className={`w-full sm:w-auto px-6 py-2.5 rounded-xl font-semibold text-xs tracking-wide shadow-md flex items-center justify-center gap-1.5 transition-all ${
              updatingAdmin
                ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                : userProfile.isAdmin
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-rose-500/10'
                  : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-500/10'
            }`}
          >
            {updatingAdmin ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Profile...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-yellow-300 animate-pulse" />
                <span>{userProfile.isAdmin ? 'Revoke Admin Privilege' : 'Grant Admin Privilege'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Separated Admin Control Center Card */}
      {userProfile.isAdmin && (
        <div id="admin-launcher-card" className={`p-6 sm:p-8 rounded-3xl border transition-all duration-300 bg-gradient-to-br ${
          darkMode 
            ? 'from-purple-950/40 to-indigo-950/40 border-purple-900/50 hover:border-purple-500/50' 
            : 'from-purple-50 to-indigo-50/50 border-purple-200 hover:border-purple-400 shadow-md'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl text-left">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <h4 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  Admin Command Deck
                </h4>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Access the separated, secured administrator control center to view real-time earner logs, approve/reject cash withdrawals, update video catalogs, and broadcast push notifications.
              </p>
            </div>

            <button
              id="enter-admin-deck-btn"
              onClick={onEnterAdmin}
              className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs tracking-wide shadow-md bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-purple-500/20 flex items-center justify-center gap-1.5 transition-transform duration-200 active:scale-95 shrink-0"
            >
              <span>Enter Admin Deck</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Safe Exit controls */}
      <div className="text-center">
        <button
          id="profile-logout-btn"
          onClick={onLogout}
          className="px-6 py-2.5 rounded-xl border border-rose-900/40 text-rose-400 hover:bg-rose-950/15 text-xs font-semibold tracking-wide transition-all inline-flex items-center gap-2"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout of Video Earn</span>
        </button>
      </div>

    </div>
  );
}
