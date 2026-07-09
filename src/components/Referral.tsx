import React, { useState, useEffect } from 'react';
import { 
  getReferrals 
} from '../lib/db';
import { Referral as ReferralType, UserProfile } from '../types';
import { 
  Gift, 
  Users, 
  Coins, 
  Clipboard, 
  Check, 
  Share2, 
  Award, 
  Calendar,
  Loader2,
  Info
} from 'lucide-react';

interface ReferralProps {
  userProfile: UserProfile;
  darkMode: boolean;
}

export default function Referral({ userProfile, darkMode }: ReferralProps) {
  const [referrals, setReferrals] = useState<ReferralType[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadReferralData() {
      try {
        setLoading(true);
        const data = await getReferrals(userProfile.uid);
        setReferrals(data);
      } catch (err) {
        console.error("Error loading referrals", err);
      } finally {
        setLoading(false);
      }
    }
    loadReferralData();
  }, [userProfile.uid]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(userProfile.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getReferralLink = () => {
    // Generate dynamic invitation link using current window URL
    const baseUrl = window.location.origin;
    return `${baseUrl}?ref=${userProfile.referralCode}`;
  };

  const copyLinkToClipboard = () => {
    navigator.clipboard.writeText(getReferralLink());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return (
    <div id="referral-container" className="space-y-8 animate-fade-in">
      
      {/* Referral Hero Panel */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-tr from-emerald-600/90 to-blue-600/90 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="space-y-3.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
            <Gift className="h-3.5 w-3.5" /> Referral Program
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight">
            Invite Friends, Double the Rewards! 🎁
          </h2>
          <p className="text-blue-50 text-sm leading-relaxed">
            Share your custom referral code. When a friend joins, they instantly get a <strong className="text-yellow-300">₹25.00 sign-up bonus</strong>, and you earn <strong className="text-yellow-300">₹50.00 flat reward</strong>. It is a win-win system with unlimited payouts!
          </p>
        </div>

        {/* Unified referral code copier board */}
        <div className="glass-dark p-6 rounded-2xl border border-white/20 text-center space-y-4 lg:min-w-[320px] shrink-0">
          <div className="space-y-1">
            <span className="text-[10px] font-mono tracking-widest text-emerald-300 uppercase font-bold">Your Invite Code</span>
            <div className="text-3xl font-mono font-extrabold tracking-widest text-white">
              {userProfile.referralCode}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              id="copy-code-btn"
              onClick={copyToClipboard}
              className="flex-1 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs tracking-wide transition-all shadow-md flex items-center justify-center gap-1.5"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Clipboard className="h-4 w-4 text-slate-700" />}
              <span>{copied ? 'Copied Code!' : 'Copy Code'}</span>
            </button>

            <button
              id="copy-link-btn"
              onClick={copyLinkToClipboard}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-bold text-xs text-white transition-all flex items-center justify-center"
              aria-label="Copy referral link"
              title="Copy referral invitation link"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
          <p className="text-[10px] text-blue-200">
            Share invitation links for instant sign-up bonuses!
          </p>
        </div>
      </div>

      {/* Referral Statistics Section */}
      <div id="referrals-stats-row" className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        
        {/* Total referred users */}
        <div className={`p-6 rounded-3xl border flex items-center gap-5 ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="h-12 w-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">Total Referred Users</span>
            <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white mt-0.5">
              {userProfile.totalReferrals}
            </div>
          </div>
        </div>

        {/* Total referral earnings */}
        <div className={`p-6 rounded-3xl border flex items-center gap-5 ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
            <Coins className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">Total Referral Earnings</span>
            <div className="text-2xl font-mono font-bold text-emerald-500 dark:text-emerald-400 mt-0.5">
              {formatCurrency(userProfile.referralEarnings)}
            </div>
          </div>
        </div>

      </div>

      {/* List of Joined Referrals */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${
        darkMode 
          ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
          : 'bg-white border-slate-100 shadow-sm'
      }`}>
        <div className="flex items-center space-x-3 mb-6">
          <div className="h-11 w-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
            <Award className="h-5.5 w-5.5" />
          </div>
          <div>
            <h3 className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white">
              Your Referral Network ({referrals.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              List of users who joined using your unique code and credit payouts.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500 mx-auto" />
            <p className="text-sm text-slate-400">Fetching referral network...</p>
          </div>
        ) : referrals.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-800/60 rounded-2xl">
            <Users className="h-10 w-10 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400 text-sm">No referrals recorded yet. Share your code to start earning!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 font-semibold tracking-wider text-xs uppercase">
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Date Joined</th>
                  <th className="py-3.5 px-4 text-right">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-600 dark:text-slate-300">
                {referrals.map((ref) => {
                  let dateFormatted = 'Recent';
                  if (ref.createdAt) {
                    const date = typeof ref.createdAt.toDate === 'function' ? ref.createdAt.toDate() : new Date(ref.createdAt);
                    dateFormatted = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
                  }
                  return (
                    <tr id={`ref-row-${ref.id}`} key={ref.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-4 px-4 font-semibold text-slate-900 dark:text-white">{ref.referredName}</td>
                      <td className="py-4 px-4 text-slate-500 dark:text-slate-400">{ref.referredEmail}</td>
                      <td className="py-4 px-4 text-slate-400 flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-500" />
                        <span>{dateFormatted}</span>
                      </td>
                      <td className="py-4 px-4 text-right text-emerald-500 dark:text-emerald-400 font-mono font-bold">
                        +{formatCurrency(ref.reward)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
