import React, { useEffect, useState } from 'react';
import { getLeaderboard } from '../lib/db';
import { Trophy, Medal, Crown, Loader2, ArrowUp } from 'lucide-react';

interface LeaderboardWidgetProps {
  darkMode: boolean;
  currentUserId: string;
}

interface LeaderboardItem {
  uid: string;
  displayName: string;
  totalEarnings: number;
}

export default function LeaderboardWidget({ darkMode, currentUserId }: LeaderboardWidgetProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getLeaderboard();
        setLeaderboard(data);
      } catch (err) {
        console.error("Failed to load leaderboard:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const formatCurrency = (val: number) => {
    return val.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // Get podium items safely
  const first = leaderboard[0];
  const second = leaderboard[1];
  const third = leaderboard[2];
  const rest = leaderboard.slice(3);

  return (
    <div id="leaderboard-container" className="space-y-6">
      <div className="text-center max-w-md mx-auto space-y-1">
        <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2">
          <Trophy className="h-5 w-5 text-yellow-500 fill-yellow-500 animate-bounce" />
          Top Earners Leaderboard
        </h3>
        <p className="text-xs text-slate-400">
          The highest earners on Video Earn! Watch videos, invite friends, and claim streaks to top the list.
        </p>
      </div>

      {/* Podium Display */}
      <div className="grid grid-cols-3 gap-3 items-end max-w-md mx-auto pt-8 pb-4">
        {/* 2nd Place */}
        {second && (
          <div className="flex flex-col items-center">
            <div className="relative mb-2 flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 border-2 border-slate-300 flex items-center justify-center text-lg font-bold shadow-md">
                🥈
              </div>
              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 mt-1.5 text-center truncate max-w-[80px]">
                {second.displayName.replace(/ 🥈/g, '')}
              </span>
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                {formatCurrency(second.totalEarnings)}
              </span>
            </div>
            <div className="w-full bg-gradient-to-t from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-900/60 h-24 rounded-t-2xl flex flex-col items-center justify-center border-t border-x border-slate-300/40 shadow-inner">
              <span className="text-xl font-extrabold text-slate-400">2</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Runner Up</span>
            </div>
          </div>
        )}

        {/* 1st Place */}
        {first && (
          <div className="flex flex-col items-center">
            <div className="relative mb-2 flex flex-col items-center">
              <Crown className="h-5 w-5 text-yellow-500 fill-yellow-500 absolute -top-4 animate-bounce" />
              <div className="w-16 h-16 rounded-full bg-yellow-100 dark:bg-yellow-950/40 border-2 border-yellow-400 flex items-center justify-center text-2xl font-bold shadow-lg shadow-yellow-500/10">
                🥇
              </div>
              <span className="text-xs font-bold text-slate-800 dark:text-white mt-1.5 text-center truncate max-w-[90px]">
                {first.displayName.replace(/ 🥇/g, '')}
              </span>
              <span className="text-sm font-mono font-extrabold text-yellow-600 dark:text-yellow-400">
                {formatCurrency(first.totalEarnings)}
              </span>
            </div>
            <div className="w-full bg-gradient-to-t from-yellow-500/20 to-yellow-500/5 h-32 rounded-t-2xl flex flex-col items-center justify-center border-t-2 border-x border-yellow-500/30 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-yellow-400" />
              <span className="text-2xl font-black text-yellow-500">1</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-500">Champion</span>
            </div>
          </div>
        )}

        {/* 3rd Place */}
        {third && (
          <div className="flex flex-col items-center">
            <div className="relative mb-2 flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-950/20 border-2 border-orange-400 flex items-center justify-center text-lg font-bold shadow-md">
                🥉
              </div>
              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 mt-1.5 text-center truncate max-w-[80px]">
                {third.displayName.replace(/ 🥉/g, '')}
              </span>
              <span className="text-xs font-mono font-bold text-orange-600 dark:text-orange-400">
                {formatCurrency(third.totalEarnings)}
              </span>
            </div>
            <div className="w-full bg-gradient-to-t from-orange-200/20 to-orange-200/5 dark:from-orange-950/20 dark:to-orange-950/5 h-20 rounded-t-2xl flex flex-col items-center justify-center border-t border-x border-orange-300/40 shadow-inner">
              <span className="text-xl font-extrabold text-orange-500">3</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-orange-500">Third</span>
            </div>
          </div>
        )}
      </div>

      {/* Remaining list */}
      {rest.length > 0 && (
        <div className={`rounded-2xl border overflow-hidden ${
          darkMode ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200/60'
        }`}>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {rest.map((user, idx) => {
              const isCurrentUser = user.uid === currentUserId;
              return (
                <div 
                  key={user.uid}
                  className={`flex items-center justify-between p-3.5 transition-colors ${
                    isCurrentUser 
                      ? 'bg-blue-500/10 dark:bg-blue-500/15' 
                      : 'hover:bg-slate-100/40 dark:hover:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-slate-400 w-5 text-center">
                      {idx + 4}
                    </span>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      isCurrentUser 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}>
                      {user.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <span className={`text-xs font-semibold block ${
                        isCurrentUser ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-800 dark:text-slate-200'
                      }`}>
                        {user.displayName} {isCurrentUser && <span className="text-[9px] bg-blue-500/15 text-blue-500 px-1.5 py-0.5 rounded-full ml-1">You</span>}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100">
                      {formatCurrency(user.totalEarnings)}
                    </span>
                    <ArrowUp className="h-3.5 w-3.5 text-emerald-500" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
