import React, { useState } from 'react';
import { 
  claimDailyCheckIn 
} from '../lib/db';
import { UserProfile } from '../types';
import { 
  Wallet, 
  Coins, 
  Users, 
  Award, 
  Calendar, 
  Tv, 
  ArrowUpRight, 
  TrendingUp, 
  Flame, 
  Sparkles,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Grid,
  Gift,
  Trophy
} from 'lucide-react';
import LeaderboardWidget from './LeaderboardWidget';
import SpinWinWidget from './SpinWinWidget';
import StreakBadgesWidget from './StreakBadgesWidget';
import EarningsGraphWidget from './EarningsGraphWidget';

interface DashboardProps {
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  setActiveTab: (tab: string) => void;
  darkMode: boolean;
}

export default function Dashboard({ userProfile, setUserProfile, setActiveTab, darkMode }: DashboardProps) {
  const [claiming, setClaiming] = useState(false);
  const [claimStatus, setClaimStatus] = useState<{ success?: boolean; msg?: string }>({});
  const [subTab, setSubTab] = useState<'overview' | 'spin' | 'streak' | 'leaderboard' | 'graph'>('overview');

  const handleClaimDaily = async () => {
    setClaiming(true);
    setClaimStatus({});
    
    const result = await claimDailyCheckIn(userProfile.uid);
    if (result.success) {
      setClaimStatus({ success: true, msg: result.message });
      // Update local state profile
      setUserProfile(prev => {
        if (!prev) return null;
        return {
          ...prev,
          walletBalance: prev.walletBalance + result.reward,
          totalEarnings: prev.totalEarnings + result.reward,
          todayEarnings: prev.todayEarnings + result.reward,
          streak: result.streak,
          lastCheckIn: { toDate: () => new Date() } // Simulate timestamp
        };
      });
    } else {
      setClaimStatus({ success: false, msg: result.message });
    }
    setClaiming(false);
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  // Helper to check if already checked in today
  const hasCheckedInToday = () => {
    if (!userProfile.lastCheckIn) return false;
    
    // Support either Timestamp (with toDate()) or generic dates
    let lastDate: Date;
    if (typeof userProfile.lastCheckIn.toDate === 'function') {
      lastDate = userProfile.lastCheckIn.toDate();
    } else {
      lastDate = new Date(userProfile.lastCheckIn);
    }
    
    const now = new Date();
    return lastDate.getDate() === now.getDate() &&
           lastDate.getMonth() === now.getMonth() &&
           lastDate.getFullYear() === now.getFullYear();
  };

  return (
    <div id="dashboard-container" className="space-y-8 animate-fade-in">
      
      {/* Welcome Hero Grid */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-blue-600/90 to-emerald-600/90 text-white shadow-xl">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
              Level 1 Earner
            </span>
            {userProfile.isAdmin && (
              <span className="px-3 py-1 rounded-full bg-purple-500/30 text-purple-200 text-xs font-semibold uppercase tracking-wider border border-purple-500/40 backdrop-blur-sm">
                System Admin
              </span>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">
            Namaste, {userProfile.displayName}! 🙏
          </h2>
          <p className="text-blue-100 text-sm max-w-md">
            Earn flat rupees for every premium video you watch completely. Refer friends to scale your income!
          </p>
        </div>

        {/* Quick streak display */}
        <div className="flex items-center gap-3.5 bg-white/10 border border-white/20 p-4 rounded-2xl backdrop-blur-md">
          <div className="h-11 w-11 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center animate-pulse">
            <Flame className="h-6 w-6 text-orange-400 fill-orange-400" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-200">Current Streak</div>
            <div className="text-lg font-mono font-bold">{userProfile.streak} {userProfile.streak === 1 ? 'Day' : 'Days'}</div>
          </div>
        </div>
      </div>

      {/* Main Core Wallet Balance Metrics */}
      <div id="dashboard-metrics-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Wallet Balance Card */}
        <div className={`p-6 rounded-3xl border transition-all duration-300 hover:shadow-md ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Wallet className="h-5 w-5 text-emerald-500" />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-500 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full">Wallet</span>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Wallet Balance</span>
            <div className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-slate-900 dark:text-white">
              {formatCurrency(userProfile.walletBalance)}
            </div>
          </div>
        </div>

        {/* Today's Earnings Card */}
        <div className={`p-6 rounded-3xl border transition-all duration-300 hover:shadow-md ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
              <Coins className="h-5 w-5 text-blue-500" />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-blue-500 font-semibold bg-blue-500/10 px-2 py-0.5 rounded-full">Today</span>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Today's Earnings</span>
            <div className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-slate-900 dark:text-white">
              {formatCurrency(userProfile.todayEarnings)}
            </div>
          </div>
        </div>

        {/* Total Earnings Card */}
        <div className={`p-6 rounded-3xl border transition-all duration-300 hover:shadow-md ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 w-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-green-500" />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-green-500 font-semibold bg-green-500/10 px-2 py-0.5 rounded-full">Lifetime</span>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Earnings</span>
            <div className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-slate-900 dark:text-white">
              {formatCurrency(userProfile.totalEarnings)}
            </div>
          </div>
        </div>

        {/* Total Referrals Card */}
        <div className={`p-6 rounded-3xl border transition-all duration-300 hover:shadow-md ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className="h-10 w-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
              <Users className="h-5 w-5 text-orange-500" />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-orange-500 font-semibold bg-orange-500/10 px-2 py-0.5 rounded-full">Network</span>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Referrals</span>
            <div className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-slate-900 dark:text-white">
              {userProfile.totalReferrals}
            </div>
          </div>
        </div>

      </div>

      {/* Dashboard Sub Navigation Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-px">
        <div className="flex gap-2 sm:gap-4 overflow-x-auto no-scrollbar py-2">
          <button
            id="subtab-btn-overview"
            onClick={() => setSubTab('overview')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-2xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'overview'
                ? 'bg-blue-600 text-white shadow-md'
                : darkMode 
                  ? 'text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-900/80' 
                  : 'text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-200/50 shadow-sm'
            }`}
          >
            <Grid className="h-4 w-4" />
            <span>Overview</span>
          </button>

          <button
            id="subtab-btn-spin"
            onClick={() => setSubTab('spin')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-2xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'spin'
                ? 'bg-blue-600 text-white shadow-md'
                : darkMode 
                  ? 'text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-900/80' 
                  : 'text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-200/50 shadow-sm'
            }`}
          >
            <Gift className="h-4 w-4" />
            <span>Spin & Win 🎁</span>
          </button>

          <button
            id="subtab-btn-streak"
            onClick={() => setSubTab('streak')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-2xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'streak'
                ? 'bg-blue-600 text-white shadow-md'
                : darkMode 
                  ? 'text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-900/80' 
                  : 'text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-200/50 shadow-sm'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>Streak & Badges 🔥🏅</span>
          </button>

          <button
            id="subtab-btn-leaderboard"
            onClick={() => setSubTab('leaderboard')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-2xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'leaderboard'
                ? 'bg-blue-600 text-white shadow-md'
                : darkMode 
                  ? 'text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-900/80' 
                  : 'text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-200/50 shadow-sm'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span>Leaderboard 🏆</span>
          </button>

          <button
            id="subtab-btn-graph"
            onClick={() => setSubTab('graph')}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-2xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'graph'
                ? 'bg-blue-600 text-white shadow-md'
                : darkMode 
                  ? 'text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-900/80' 
                  : 'text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-200/50 shadow-sm'
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            <span>Earnings Graph 📈</span>
          </button>
        </div>
      </div>

      {/* Conditionally Render Active Sub-tab View */}
      <div id="subtab-view-stage" className="animate-fade-in pt-2">
        {subTab === 'overview' && (
          <div id="checkin-promo-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Daily Check-In Card (8/12 Columns) */}
            <div className={`lg:col-span-8 p-6 sm:p-8 rounded-3xl border ${
              darkMode 
                ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
                : 'bg-white border-slate-100 shadow-sm'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center space-x-3">
                  <div className="h-11 w-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white">
                      Daily Check-In Calendar
                    </h3>
                    <p className="text-xs text-slate-400">
                      Earn ₹10.00 every single day by maintaining your daily check-in streak.
                    </p>
                  </div>
                </div>

                {hasCheckedInToday() ? (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold border border-emerald-500/30">
                    <CheckCircle2 className="h-4 w-4" /> Checked In Today
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-500/15 text-blue-400 text-xs font-semibold border border-blue-500/30">
                    <Clock className="h-4 w-4" /> Reward Available
                  </span>
                )}
              </div>

              {/* Calender Check-In Block */}
              <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/60 text-center space-y-4">
                <div className="max-w-md mx-auto space-y-1">
                  <span className="text-xs font-mono font-semibold text-emerald-400 tracking-wider uppercase">Active Incentive</span>
                  <h4 className="text-xl font-display font-extrabold text-white">
                    Claim flat ₹10.00 right now!
                  </h4>
                  <p className="text-xs text-slate-400">
                    Claiming increases your daily streak counters. Keep checking in daily to maintain higher tiers.
                  </p>
                </div>

                {claimStatus.msg && (
                  <div className={`p-3.5 max-w-md mx-auto rounded-xl flex items-center justify-center gap-2 text-sm ${
                    claimStatus.success 
                      ? 'bg-emerald-950/40 border border-emerald-900/50 text-emerald-300' 
                      : 'bg-rose-950/40 border border-rose-900/50 text-rose-300'
                  }`}>
                    {claimStatus.success ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                    <span>{claimStatus.msg}</span>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    id="claim-daily-btn"
                    disabled={claiming || hasCheckedInToday()}
                    onClick={handleClaimDaily}
                    className={`px-8 py-3 rounded-xl font-semibold text-sm shadow-md transition-all duration-300 flex items-center justify-center gap-2 mx-auto ${
                      hasCheckedInToday()
                        ? 'bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 active:scale-[0.98] text-white shadow-emerald-500/15 hover:shadow-emerald-500/25'
                    }`}
                  >
                    <span>{hasCheckedInToday() ? 'Check-In Complete!' : 'Claim ₹10.00 Reward'}</span>
                    {!hasCheckedInToday() && <Sparkles className="h-4 w-4 text-yellow-300 animate-pulse" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Promo Quick Links (4/12 Columns) */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-6">
              
              {/* Watch videos shortcard */}
              <div 
                id="dash-link-watch"
                onClick={() => setActiveTab('watch')}
                className={`p-6 rounded-3xl border cursor-pointer group transition-all duration-300 flex-1 flex flex-col justify-between ${
                  darkMode 
                    ? 'bg-slate-900/60 border-slate-800/85 hover:bg-slate-900/80 backdrop-blur-md' 
                    : 'bg-white border-slate-100 shadow-sm hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="h-11 w-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 group-hover:scale-105 transition-transform">
                      <Tv className="h-5.5 w-5.5" />
                    </div>
                    <ArrowUpRight className="h-5 w-5 text-slate-400 group-hover:text-blue-500 transition-colors" />
                  </div>
                  <h4 className="text-base font-display font-bold text-slate-900 dark:text-white mb-1">
                    Watch & Earn Rupees
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Browse our gallery of eligible video clips. High reward multipliers active.
                  </p>
                </div>
                <div className="text-xs font-semibold text-blue-500 dark:text-blue-400 mt-4 flex items-center gap-1">
                  <span>Go watch now</span>
                  <ChevronRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>

              {/* Referral card promo */}
              <div 
                id="dash-link-referral"
                onClick={() => setActiveTab('referral')}
                className={`p-6 rounded-3xl border cursor-pointer group transition-all duration-300 flex-1 flex flex-col justify-between ${
                  darkMode 
                    ? 'bg-slate-900/60 border-slate-800/85 hover:bg-slate-900/80 backdrop-blur-md' 
                    : 'bg-white border-slate-100 shadow-sm hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="h-11 w-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 group-hover:scale-105 transition-transform">
                      <Award className="h-5.5 w-5.5" />
                    </div>
                    <ArrowUpRight className="h-5 w-5 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                  </div>
                  <h4 className="text-base font-display font-bold text-slate-900 dark:text-white mb-1">
                    Invite Friends & Earn ₹50
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Share your unique referral code. Get flat ₹50.00 for every friend who joins!
                  </p>
                </div>
                <div className="text-xs font-semibold text-emerald-500 dark:text-emerald-400 mt-4 flex items-center gap-1">
                  <span>Share referral code</span>
                  <ChevronRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>

            </div>

          </div>
        )}

        {subTab === 'spin' && (
          <div className={`p-6 sm:p-8 rounded-3xl border ${
            darkMode ? 'bg-slate-900/60 border-slate-805 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'
          }`}>
            <SpinWinWidget userProfile={userProfile} setUserProfile={setUserProfile} darkMode={darkMode} />
          </div>
        )}

        {subTab === 'streak' && (
          <div className={`p-6 sm:p-8 rounded-3xl border ${
            darkMode ? 'bg-slate-900/60 border-slate-805 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'
          }`}>
            <StreakBadgesWidget userProfile={userProfile} setUserProfile={setUserProfile} darkMode={darkMode} />
          </div>
        )}

        {subTab === 'leaderboard' && (
          <div className={`p-6 sm:p-8 rounded-3xl border ${
            darkMode ? 'bg-slate-900/60 border-slate-805 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'
          }`}>
            <LeaderboardWidget darkMode={darkMode} currentUserId={userProfile.uid} />
          </div>
        )}

        {subTab === 'graph' && (
          <div className={`p-6 sm:p-8 rounded-3xl border ${
            darkMode ? 'bg-slate-900/60 border-slate-805 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'
          }`}>
            <EarningsGraphWidget userProfile={userProfile} darkMode={darkMode} />
          </div>
        )}
      </div>

    </div>
  );
}
