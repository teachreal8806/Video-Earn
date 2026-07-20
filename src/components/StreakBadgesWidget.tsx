import React, { useState, useEffect } from 'react';
import { claimStreakBonus, updateUnlockedBadges } from '../lib/db';
import { UserProfile } from '../types';
import { Flame, Medal, ShieldAlert, CheckCircle2, Lock, Sparkles, Trophy, Loader2 } from 'lucide-react';

interface StreakBadgesWidgetProps {
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  darkMode: boolean;
}

export default function StreakBadgesWidget({ userProfile, setUserProfile, darkMode }: StreakBadgesWidgetProps) {
  const [claiming, setClaiming] = useState<number | null>(null);
  const [claimStatus, setClaimStatus] = useState<{ id: number; success: boolean; msg: string } | null>(null);

  // Dynamic Badge Calculations
  const totalEarned = userProfile.totalEarnings;
  const currentStreak = userProfile.streak;

  const badges = [
    {
      id: 'bronze',
      name: 'Bronze Badge',
      req: 'Earn ₹100 total',
      progress: Math.min(100, Math.floor((totalEarned / 100) * 100)),
      isUnlocked: totalEarned >= 100,
      color: 'from-amber-600 to-amber-800 text-amber-200 border-amber-600/30',
      icon: '🥉'
    },
    {
      id: 'silver',
      name: 'Silver Badge',
      req: 'Earn ₹500 total',
      progress: Math.min(100, Math.floor((totalEarned / 500) * 100)),
      isUnlocked: totalEarned >= 500,
      color: 'from-slate-400 to-slate-600 text-slate-200 border-slate-400/30',
      icon: '🥈'
    },
    {
      id: 'gold',
      name: 'Gold Badge',
      req: 'Earn ₹2,000 total',
      progress: Math.min(100, Math.floor((totalEarned / 2000) * 100)),
      isUnlocked: totalEarned >= 2000,
      color: 'from-yellow-500 to-amber-500 text-yellow-100 border-yellow-500/30',
      icon: '🥇'
    },
    {
      id: 'diamond',
      name: 'Diamond Badge',
      req: 'Earn ₹5,000 total',
      progress: Math.min(100, Math.floor((totalEarned / 5000) * 100)),
      isUnlocked: totalEarned >= 5000,
      color: 'from-sky-400 to-blue-600 text-sky-100 border-sky-400/30',
      icon: '💎'
    }
  ];

  // Auto-sync unlocked badges to user doc if changed
  useEffect(() => {
    const newlyUnlocked = badges.filter(b => b.isUnlocked).map(b => b.id);
    const alreadyUnlocked = userProfile.unlockedBadges || [];
    
    // Check if lengths are different or there are missing elements
    if (newlyUnlocked.length !== alreadyUnlocked.length || !newlyUnlocked.every(id => alreadyUnlocked.includes(id))) {
      updateUnlockedBadges(userProfile.uid, newlyUnlocked);
    }
  }, [totalEarned]);

  const handleClaimStreak = async (days: 7 | 30, reward: number) => {
    setClaiming(days);
    setClaimStatus(null);

    const result = await claimStreakBonus(userProfile.uid, days, reward);
    if (result.success) {
      setClaimStatus({ id: days, success: true, msg: result.message });
      setUserProfile(prev => {
        if (!prev) return null;
        const updates: any = {
          walletBalance: prev.walletBalance + reward,
          totalEarnings: prev.totalEarnings + reward,
          todayEarnings: prev.todayEarnings + reward,
        };
        if (days === 7) updates.claimedStreak7 = true;
        if (days === 30) updates.claimedStreak30 = true;
        return { ...prev, ...updates };
      });
    } else {
      setClaimStatus({ id: days, success: false, msg: result.message });
    }
    setClaiming(null);
  };

  return (
    <div id="streak-badges-container" className="space-y-8 animate-fade-in">
      
      {/* 1. STREAK REWARDS SECTION */}
      <div className="space-y-6">
        <div className="text-center max-w-md mx-auto space-y-1">
          <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2">
            <Flame className="h-5 w-5 text-orange-500 fill-orange-500 animate-pulse" />
            Check-In Streak Milestones
          </h3>
          <p className="text-xs text-slate-400">
            Keep checking in daily to maintain higher streaks. Reach milestones to claim massive cash rewards!
          </p>
        </div>

        {/* Current progress indicator */}
        <div className={`p-4 sm:p-6 rounded-2xl border ${
          darkMode ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200/60'
        } max-w-xl mx-auto space-y-4`}>
          <div className="flex justify-between items-center text-xs font-semibold">
            <span className="text-slate-400">Your Current Streak</span>
            <span className="text-orange-500 font-mono font-bold text-sm">{currentStreak} / 30 Days</span>
          </div>
          
          {/* Progress bar */}
          <div className="relative h-2.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-orange-500 to-yellow-500 transition-all duration-500"
              style={{ width: `${Math.min(100, (currentStreak / 30) * 100)}%` }}
            />
            {/* Markers */}
            <div className="absolute left-[23.3%] top-0 h-full w-0.5 bg-white/40" title="7 Days" />
            <div className="absolute left-[100%] top-0 h-full w-0.5 bg-white/40" title="30 Days" />
          </div>

          <div className="grid grid-cols-2 text-[10px] font-mono uppercase text-slate-400 font-semibold pt-1">
            <span>Day 1</span>
            <div className="text-right">Day 30</div>
          </div>
        </div>

        {/* 2 Reward Boxes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl mx-auto">
          
          {/* 7 Days Reward Box */}
          <div className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${
            userProfile.claimedStreak7
              ? 'bg-emerald-500/5 border-emerald-500/20'
              : currentStreak >= 7
                ? 'bg-orange-500/5 border-orange-500/20'
                : 'bg-slate-50 dark:bg-slate-950/20 border-slate-200 dark:border-slate-800'
          }`}>
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold text-orange-500 uppercase tracking-widest font-mono">Milestone 1</span>
                <h4 className="text-base font-display font-extrabold text-slate-900 dark:text-white mt-0.5">
                  7-Day Streak Bonus
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  Claim flat ₹150.00 cash bonus when you complete a consecutive 7-day check-in streak.
                </p>
              </div>
              <div className="text-right">
                <span className="text-lg font-mono font-black text-orange-500">₹150</span>
              </div>
            </div>

            {claimStatus?.id === 7 && (
              <p className={`text-xs font-medium ${claimStatus.success ? 'text-emerald-500' : 'text-rose-500'}`}>
                {claimStatus.msg}
              </p>
            )}

            <div>
              {userProfile.claimedStreak7 ? (
                <div className="w-full py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Claimed Successfully
                </div>
              ) : currentStreak >= 7 ? (
                <button
                  onClick={() => handleClaimStreak(7, 150)}
                  disabled={claiming !== null}
                  className="w-full py-2 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white font-bold text-xs rounded-xl transition-all shadow-md active:scale-98 flex items-center justify-center gap-1"
                >
                  {claiming === 7 ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 animate-pulse" />}
                  Claim ₹150.00 Reward
                </button>
              ) : (
                <div className="w-full py-2 bg-slate-200 dark:bg-slate-800 text-slate-500 rounded-xl flex items-center justify-center gap-1 text-xs font-bold font-mono">
                  <Lock className="h-3.5 w-3.5" /> Lock (Need {7 - currentStreak} more days)
                </div>
              )}
            </div>
          </div>

          {/* 30 Days Reward Box */}
          <div className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${
            userProfile.claimedStreak30
              ? 'bg-emerald-500/5 border-emerald-500/20'
              : currentStreak >= 30
                ? 'bg-purple-500/5 border-purple-500/20'
                : 'bg-slate-50 dark:bg-slate-950/20 border-slate-200 dark:border-slate-800'
          }`}>
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold text-purple-500 uppercase tracking-widest font-mono">Milestone 2</span>
                <h4 className="text-base font-display font-extrabold text-slate-900 dark:text-white mt-0.5">
                  30-Day Premium Reward
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  Earn flat ₹1,000.00 jackpot when you successfully complete a full 30-day streak!
                </p>
              </div>
              <div className="text-right">
                <span className="text-lg font-mono font-black text-purple-500">₹1,000</span>
              </div>
            </div>

            {claimStatus?.id === 30 && (
              <p className={`text-xs font-medium ${claimStatus.success ? 'text-emerald-500' : 'text-rose-500'}`}>
                {claimStatus.msg}
              </p>
            )}

            <div>
              {userProfile.claimedStreak30 ? (
                <div className="w-full py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Claimed Successfully
                </div>
              ) : currentStreak >= 30 ? (
                <button
                  onClick={() => handleClaimStreak(30, 1000)}
                  disabled={claiming !== null}
                  className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl transition-all shadow-md active:scale-98 flex items-center justify-center gap-1"
                >
                  {claiming === 30 ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 animate-pulse" />}
                  Claim ₹1,000.00 Jackpot
                </button>
              ) : (
                <div className="w-full py-2 bg-slate-200 dark:bg-slate-800 text-slate-500 rounded-xl flex items-center justify-center gap-1 text-xs font-bold font-mono">
                  <Lock className="h-3.5 w-3.5" /> Lock (Need {30 - currentStreak} more days)
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* 2. ACHIEVEMENT BADGES SHELF */}
      <div className="border-t border-slate-100 dark:border-slate-800/40 pt-8 space-y-6">
        <div className="text-center max-w-md mx-auto space-y-1">
          <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-500 animate-pulse" />
            Achievements & Badges
          </h3>
          <p className="text-xs text-slate-400">
            Earn premium achievement badges as you grow your lifetime platform earnings.
          </p>
        </div>

        {/* 4 Badges Shelf Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {badges.map((b) => (
            <div 
              key={b.id}
              className={`p-5 rounded-2xl border transition-all duration-300 flex flex-col items-center text-center space-y-3 relative overflow-hidden ${
                b.isUnlocked 
                  ? `bg-gradient-to-b ${b.color}/10 border-${b.id === 'bronze' ? 'amber-500/20' : b.id === 'silver' ? 'slate-400/20' : b.id === 'gold' ? 'yellow-500/20' : 'sky-500/20'}`
                  : 'bg-slate-50/50 dark:bg-slate-950/10 border-slate-100 dark:border-slate-850 opacity-60'
              }`}
            >
              {/* Highlight background glow for unlocked badges */}
              {b.isUnlocked && (
                <div className="absolute inset-0 bg-radial-gradient from-white/20 to-transparent pointer-events-none" />
              )}

              {/* Icon Container */}
              <div className={`w-14 h-14 rounded-full flex items-center justify-center text-3xl shadow-md ${
                b.isUnlocked 
                  ? 'bg-white dark:bg-slate-900 scale-105 animate-wiggle' 
                  : 'bg-slate-200 dark:bg-slate-800 filter grayscale'
              }`}>
                {b.isUnlocked ? b.icon : <Lock className="h-6 w-6 text-slate-400" />}
              </div>

              {/* Badge info */}
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {b.name}
                </h4>
                <p className="text-[10px] font-medium text-slate-400 font-mono">
                  {b.req}
                </p>
              </div>

              {/* Progress Bar inside Card */}
              <div className="w-full space-y-1 pt-1.5">
                <div className="flex justify-between items-center text-[9px] font-mono text-slate-400">
                  <span>Progress</span>
                  <span>{b.progress}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      b.isUnlocked 
                        ? b.id === 'bronze' ? 'bg-amber-600' : b.id === 'silver' ? 'bg-slate-400' : b.id === 'gold' ? 'bg-yellow-500' : 'bg-sky-400'
                        : 'bg-slate-400'
                    }`}
                    style={{ width: `${b.progress}%` }}
                  />
                </div>
              </div>

              {/* Unlocked / Locked tag */}
              <div className="pt-2">
                {b.isUnlocked ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 text-[10px] font-bold">
                    Unlocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-500/10 text-slate-400 text-[10px] font-semibold">
                    Locked
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      
    </div>
  );
}
