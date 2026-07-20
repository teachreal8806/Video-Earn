import React, { useState, useEffect } from 'react';
import { claimSpinReward } from '../lib/db';
import { UserProfile } from '../types';
import { Sparkles, HelpCircle, Gift, Loader2, Play, CheckCircle2, Clock, RotateCw } from 'lucide-react';

interface SpinWinWidgetProps {
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  darkMode: boolean;
}

const REWARDS = [
  { value: 5, color: '#f87171', label: '₹5' },
  { value: 15, color: '#fb923c', label: '₹15' },
  { value: 30, color: '#facc15', label: '₹30' },
  { value: 50, color: '#4ade80', label: '₹50' },
  { value: 10, color: '#2dd4bf', label: '₹10' },
  { value: 25, color: '#60a5fa', label: '₹25' },
  { value: 75, color: '#c084fc', label: '₹75' },
  { value: 100, color: '#f472b6', label: '₹100' }
];

export default function SpinWinWidget({ userProfile, setUserProfile, darkMode }: SpinWinWidgetProps) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [spinError, setSpinError] = useState('');
  const [spinSuccess, setSpinSuccess] = useState('');
  const [timeRemaining, setTimeRemaining] = useState('');
  const [canSpin, setCanSpin] = useState(true);

  useEffect(() => {
    const calculateTimeRemaining = () => {
      if (!userProfile.lastSpin) {
        setCanSpin(true);
        setTimeRemaining('');
        return;
      }

      // Convert Timestamp or Date string safely
      let lastSpinDate: Date;
      if (typeof userProfile.lastSpin.toDate === 'function') {
        lastSpinDate = userProfile.lastSpin.toDate();
      } else {
        lastSpinDate = new Date(userProfile.lastSpin);
      }

      const nextSpinDate = new Date(lastSpinDate.getTime() + 24 * 60 * 60 * 1000);
      const now = new Date();

      if (now >= nextSpinDate) {
        setCanSpin(true);
        setTimeRemaining('');
      } else {
        setCanSpin(false);
        const diffMs = nextSpinDate.getTime() - now.getTime();
        const hrs = Math.floor(diffMs / (1000 * 60 * 60));
        const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diffMs % (1000 * 60)) / 1000);
        
        setTimeRemaining(
          `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
        );
      }
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 1000);
    return () => clearInterval(interval);
  }, [userProfile.lastSpin]);

  const handleSpin = async () => {
    if (!canSpin || spinning) return;

    setSpinning(true);
    setSpinError('');
    setSpinSuccess('');

    // Pre-calculate winning wedge randomly
    const prizeIndex = Math.floor(Math.random() * REWARDS.length);
    const prize = REWARDS[prizeIndex];

    // Compute rotation: spin 5 full rounds + the angle to stop on the selected wedge
    const wedgeAngle = 360 / REWARDS.length;
    // Align with top pointer (offset by 90 degrees or -90)
    const targetAngle = 360 - (prizeIndex * wedgeAngle) - (wedgeAngle / 2);
    const extraRounds = 5 * 360; 
    const finalRotation = extraRounds + targetAngle;

    setRotation(finalRotation);

    // Run backend db operation in parallel so state updates when rotation completes
    const apiCallPromise = claimSpinReward(userProfile.uid, prize.value);

    // Wait for animation to finish (3.5 seconds)
    setTimeout(async () => {
      const result = await apiCallPromise;
      if (result.success) {
        setSpinSuccess(`You won flat ₹${prize.value.toFixed(2)}!`);
        // Update local profile balance to see immediate effects
        setUserProfile(prev => {
          if (!prev) return null;
          return {
            ...prev,
            walletBalance: prev.walletBalance + prize.value,
            totalEarnings: prev.totalEarnings + prize.value,
            todayEarnings: prev.todayEarnings + prize.value,
            lastSpin: { toDate: () => new Date() } // Simulate timestamp
          };
        });
      } else {
        setSpinError(result.message);
        setRotation(0); // Reset wheel rotation on error
      }
      setSpinning(false);
    }, 3500);
  };

  return (
    <div id="spinwin-container" className="space-y-6">
      <div className="text-center max-w-md mx-auto space-y-1">
        <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2">
          <Gift className="h-5 w-5 text-purple-500 animate-pulse" />
          Spin & Win Lucky Wheel
        </h3>
        <p className="text-xs text-slate-400">
          Claim your daily free spin to win a guaranteed random reward between ₹5 and ₹100.
        </p>
      </div>

      {/* Main Spinner Area */}
      <div className="flex flex-col items-center justify-center space-y-6 max-w-md mx-auto py-4">
        {/* Pointer & Wheel Frame */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
          {/* Top Pointer */}
          <div className="absolute -top-1.5 z-20 flex flex-col items-center">
            <div className="w-5 h-5 bg-purple-600 border border-white rotate-45 rounded-tl shadow-md transform translate-y-1.5" />
            <div className="w-1.5 h-4 bg-purple-600 rounded-b shadow" />
          </div>

          {/* Outer Wheel Rim */}
          <div className={`absolute inset-0 rounded-full border-8 border-slate-900/10 dark:border-slate-800 shadow-2xl flex items-center justify-center overflow-hidden transition-all duration-[3500ms] ease-out`}
               style={{ 
                 transform: `rotate(${rotation}deg)`,
                 transitionTimingFunction: 'cubic-bezier(0.15, 0.85, 0.35, 1)'
               }}>
            
            {/* SVG Wheel segments */}
            <svg className="w-full h-full" viewBox="0 0 100 100">
              {REWARDS.map((r, index) => {
                const angle = 360 / REWARDS.length;
                const startAngle = index * angle;
                const endAngle = startAngle + angle;
                
                // Convert polar to cartesian coordinates for SVG path arc
                const rad = Math.PI / 180;
                const rRadius = 50;
                const x1 = 50 + rRadius * Math.cos(startAngle * rad);
                const y1 = 50 + rRadius * Math.sin(startAngle * rad);
                const x2 = 50 + rRadius * Math.cos(endAngle * rad);
                const y2 = 50 + rRadius * Math.sin(endAngle * rad);
                
                const largeArcFlag = angle <= 180 ? 0 : 1;
                
                // Rotation helper for text labels
                const labelAngle = startAngle + angle / 2;
                const labelRad = labelAngle * rad;
                const textX = 50 + 32 * Math.cos(labelRad);
                const textY = 51 + 32 * Math.sin(labelRad);

                return (
                  <g key={index}>
                    <path
                      d={`M 50 50 L ${x1} ${y1} A ${rRadius} ${rRadius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                      fill={r.color}
                      className="transition-colors opacity-90 hover:opacity-100"
                    />
                    <text
                      x={textX}
                      y={textY}
                      fill="white"
                      fontSize="5"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="middle"
                      transform={`rotate(${labelAngle}, ${textX}, ${textY})`}
                    >
                      {r.label}
                    </text>
                  </g>
                );
              })}
              {/* Inner circle spindle decoration */}
              <circle cx="50" cy="50" r="10" fill="#1e293b" stroke="#f1f5f9" strokeWidth="1" />
            </svg>
          </div>

          {/* Center Spin Button / Status Badge */}
          <button
            onClick={handleSpin}
            disabled={!canSpin || spinning}
            className={`absolute z-10 w-16 h-16 rounded-full flex flex-col items-center justify-center border-4 shadow-xl transition-all duration-300 ${
              !canSpin 
                ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-slate-900 border-purple-500 text-white hover:scale-105 active:scale-95 cursor-pointer'
            }`}
          >
            {spinning ? (
              <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
            ) : !canSpin ? (
              <Clock className="h-5 w-5 text-slate-500" />
            ) : (
              <div className="flex flex-col items-center">
                <RotateCw className="h-5 w-5 text-purple-400 mb-0.5 animate-spin-slow" />
                <span className="text-[9px] font-black tracking-widest uppercase">SPIN</span>
              </div>
            )}
          </button>
        </div>

        {/* Messaging Block */}
        <div className="w-full text-center space-y-3">
          {spinSuccess && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center gap-2 text-xs font-semibold animate-fade-in">
              <CheckCircle2 className="h-4.5 w-4.5" />
              <span>{spinSuccess}</span>
            </div>
          )}

          {spinError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 rounded-2xl flex items-center justify-center gap-2 text-xs font-semibold animate-fade-in">
              <span>{spinError}</span>
            </div>
          )}

          {canSpin && !spinning && (
            <p className="text-xs text-purple-500 dark:text-purple-400 font-bold flex items-center justify-center gap-1.5 animate-pulse">
              <Sparkles className="h-4 w-4" /> Your daily free spin is ready! Spin now!
            </p>
          )}

          {!canSpin && !spinning && (
            <div className="inline-flex flex-col items-center space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Next Spin Unlock</span>
              <div className="px-4 py-1.5 rounded-xl bg-slate-900 text-purple-400 font-mono text-sm font-black border border-slate-800">
                {timeRemaining || 'Calculating...'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
