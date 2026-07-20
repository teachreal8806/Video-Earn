import React, { useState, useEffect } from 'react';
import { 
  getAdminAnalytics, 
  getAllUsers, 
  getAllWithdrawals, 
  getAllVideos, 
  resolveWithdrawal, 
  addVideo, 
  deleteVideo, 
  sendNotification, 
  makeUserAdmin,
  updateUserProfileByAdmin,
  createDemoAccount,
  getSystemSettings,
  updateSystemSettings
} from '../lib/db';
import { UserProfile, Video, Withdrawal } from '../types';
import { 
  ShieldCheck, 
  TrendingUp, 
  Users, 
  Wallet, 
  Clock, 
  Tv, 
  CheckCircle, 
  XCircle, 
  Trash2, 
  Plus, 
  Bell, 
  AlertCircle, 
  Check, 
  Search, 
  Sliders, 
  ArrowRight,
  Loader2,
  Send,
  Sparkles,
  Award,
  BookOpen,
  ArrowLeft,
  Lock,
  Edit,
  UserPlus
} from 'lucide-react';

interface AdminPanelProps {
  darkMode: boolean;
  onBack?: () => void;
}

export default function AdminPanel({ darkMode, onBack }: AdminPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<'analytics' | 'withdrawals' | 'videos' | 'users' | 'notifications'>('analytics');
  
  // Password Lock Screen States
  const [password, setPassword] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(() => {
    return sessionStorage.getItem('admin_authenticated_session') === 'ADMINPANELDEEPAKSQW';
  });
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'ADMINPANELDEEPAKSQW') {
      setIsUnlocked(true);
      setPasswordError('');
      sessionStorage.setItem('admin_authenticated_session', 'ADMINPANELDEEPAKSQW');
    } else {
      setPasswordError('गलत पासवर्ड! कृपया सही एडमिन पासवर्ड डालें। (Incorrect password!)');
    }
  };

  // States
  const [analytics, setAnalytics] = useState<any>({
    totalUsers: 0,
    totalEarnings: 0,
    totalWalletBalance: 0,
    totalReferralEarnings: 0,
    totalWithdrawn: 0,
    pendingWithdrawal: 0,
    totalVideos: 0
  });
  
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [withdrawalsList, setWithdrawalsList] = useState<Withdrawal[]>([]);
  const [videosList, setVideosList] = useState<Video[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // User Editing States
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editWalletBalance, setEditWalletBalance] = useState('');
  const [editTodayEarnings, setEditTodayEarnings] = useState('');
  const [editTotalEarnings, setEditTotalEarnings] = useState('');
  const [editTotalReferrals, setEditTotalReferrals] = useState('');
  const [editReferralCode, setEditReferralCode] = useState('');
  const [editReferralEarnings, setEditReferralEarnings] = useState('');
  const [editTotalWithdrawn, setEditTotalWithdrawn] = useState('');
  const [editPendingWithdrawal, setEditPendingWithdrawal] = useState('');
  const [editStreak, setEditStreak] = useState('');
  const [editIsAdmin, setEditIsAdmin] = useState(false);

  // Demo Account Creation States
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [demoEmail, setDemoEmail] = useState('');
  const [demoDisplayName, setDemoDisplayName] = useState('');
  const [demoBalance, setDemoBalance] = useState('500');
  const [demoTotalEarned, setDemoTotalEarned] = useState('500');
  const [demoPassword, setDemoPassword] = useState('demo123');
  
  // Video Form states
  const [vTitle, setVTitle] = useState('');
  const [vUrl, setVUrl] = useState('');
  const [vDuration, setVDuration] = useState('30');
  const [vReward, setVReward] = useState('15.00');
  const [vCategory, setVCategory] = useState('General');
  const [vThumbnail, setVThumbnail] = useState('https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80');
  const [vDescription, setVDescription] = useState('');

  // Broadcaster State
  const [notifTarget, setNotifTarget] = useState<'all' | 'specific'>('all');
  const [notifUserId, setNotifUserId] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');

  // Search filtering
  const [filterQuery, setFilterQuery] = useState('');

  // System settings state variables
  const [minWithdrawalAmount, setMinWithdrawalAmount] = useState('200');
  const [withdrawalEnabled, setWithdrawalEnabled] = useState(true);
  const [adminUpiId, setAdminUpiId] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [dailyRewardAmount, setDailyRewardAmount] = useState('50');
  const [referralRewardAmount, setReferralRewardAmount] = useState('250');
  const [requireWithdrawalFee, setRequireWithdrawalFee] = useState(true);
  const [withdrawalFeeAmount, setWithdrawalFeeAmount] = useState('2000');
  const [withdrawalFeeUpiId, setWithdrawalFeeUpiId] = useState('pay@phonepe');
  const [withdrawalFeeInstructions, setWithdrawalFeeInstructions] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      setSuccessMsg('');
      
      const stats = await getAdminAnalytics();
      setAnalytics(stats);

      const users = await getAllUsers();
      setUsersList(users);

      const payouts = await getAllWithdrawals();
      setWithdrawalsList(payouts);

      const vids = await getAllVideos();
      setVideosList(vids);

      const sysSettings = await getSystemSettings();
      setMinWithdrawalAmount(String(sysSettings.minWithdrawalAmount ?? 200));
      setWithdrawalEnabled(sysSettings.withdrawalEnabled !== false);
      setAdminUpiId(sysSettings.adminUpiId ?? '');
      setPaymentInstructions(sysSettings.paymentInstructions ?? '');
      setDailyRewardAmount(String(sysSettings.dailyRewardAmount ?? 50));
      setReferralRewardAmount(String(sysSettings.referralRewardAmount ?? 250));
      setRequireWithdrawalFee(sysSettings.requireWithdrawalFee !== false);
      setWithdrawalFeeAmount(String(sysSettings.withdrawalFeeAmount ?? 2000));
      setWithdrawalFeeUpiId(sysSettings.withdrawalFeeUpiId ?? 'pay@phonepe');
      setWithdrawalFeeInstructions(sysSettings.withdrawalFeeInstructions ?? '');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to load administrative catalogs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleResolvePayout = async (id: string, action: 'approve' | 'reject') => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const result = await resolveWithdrawal(id, action);
      if (result.success) {
        setSuccessMsg(result.message);
        // Refresh
        loadAdminData();
      } else {
        setErrorMsg(result.message);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to complete operation.");
    }
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!vTitle || !vUrl) {
      setErrorMsg('Title and Embed URL are mandatory.');
      return;
    }

    try {
      await addVideo({
        title: vTitle.trim(),
        videoUrl: vUrl.trim(),
        duration: parseInt(vDuration) || 30,
        reward: parseFloat(vReward) || 15.00,
        category: vCategory.trim(),
        thumbnail: vThumbnail.trim(),
        description: vDescription.trim()
      });
      
      setSuccessMsg('Video added successfully into active user catalogs!');
      // Reset Form
      setVTitle('');
      setVUrl('');
      setVDuration('30');
      setVReward('15.00');
      setVCategory('General');
      setVDescription('');
      
      // Reload
      loadAdminData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to publish video listing.");
    }
  };

  const handleDeleteVideoListing = async (id: string) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (!window.confirm("Are you sure you want to remove this video listing from catalogs?")) return;

    try {
      await deleteVideo(id);
      setSuccessMsg('Video catalog listing removed successfully!');
      loadAdminData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to remove video.");
    }
  };

  const handleToggleAdminStatus = async (uid: string, currentAdmin: boolean) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await makeUserAdmin(uid, !currentAdmin);
      setSuccessMsg(`User privileges successfully updated!`);
      loadAdminData();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update user privilege.");
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!notifTitle || !notifMessage) {
      setErrorMsg('Title and message are mandatory.');
      return;
    }

    const targetId = notifTarget === 'all' ? 'all' : notifUserId.trim();
    if (notifTarget === 'specific' && !targetId) {
      setErrorMsg('Please supply a target User UID.');
      return;
    }

    try {
      await sendNotification(targetId, notifTitle.trim(), notifMessage.trim());
      setSuccessMsg(`Broadcast message dispatched successfully to ${notifTarget === 'all' ? 'all users' : 'target user'}!`);
      
      // Reset
      setNotifTitle('');
      setNotifMessage('');
      setNotifUserId('');
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to broadcast notifications.");
    }
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const handleOpenEditModal = (user: UserProfile) => {
    setEditingUser(user);
    setEditDisplayName(user.displayName || '');
    setEditEmail(user.email || '');
    setEditWalletBalance(String(user.walletBalance ?? 0));
    setEditTodayEarnings(String(user.todayEarnings ?? 0));
    setEditTotalEarnings(String(user.totalEarnings ?? 0));
    setEditTotalReferrals(String(user.totalReferrals ?? 0));
    setEditReferralCode(user.referralCode || '');
    setEditReferralEarnings(String(user.referralEarnings ?? 0));
    setEditTotalWithdrawn(String(user.totalWithdrawn ?? 0));
    setEditPendingWithdrawal(String(user.pendingWithdrawal ?? 0));
    setEditStreak(String(user.streak ?? 0));
    setEditIsAdmin(!!user.isAdmin);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await updateUserProfileByAdmin(editingUser.uid, {
        displayName: editDisplayName.trim(),
        email: editEmail.trim(),
        walletBalance: parseFloat(editWalletBalance) || 0,
        todayEarnings: parseFloat(editTodayEarnings) || 0,
        totalEarnings: parseFloat(editTotalEarnings) || 0,
        totalReferrals: parseInt(editTotalReferrals) || 0,
        referralCode: editReferralCode.trim().toUpperCase(),
        referralEarnings: parseFloat(editReferralEarnings) || 0,
        totalWithdrawn: parseFloat(editTotalWithdrawn) || 0,
        pendingWithdrawal: parseFloat(editPendingWithdrawal) || 0,
        streak: parseInt(editStreak) || 0,
        isAdmin: editIsAdmin
      });

      setSuccessMsg(`User "${editDisplayName}" details updated successfully!`);
      setEditingUser(null);
      loadAdminData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update user details.');
    }
  };

  const handleCreateDemoAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!demoDisplayName) {
      setErrorMsg('Display Name is required for Demo Account.');
      return;
    }

    try {
      const balanceVal = parseFloat(demoBalance) || 0;
      const totalEarnedVal = parseFloat(demoTotalEarned) || 0;
      const emailVal = demoEmail.trim();
      const passwordVal = demoPassword.trim() || 'demo123';

      await createDemoAccount(emailVal, demoDisplayName.trim(), balanceVal, totalEarnedVal, passwordVal);

      setSuccessMsg(`Demo account for "${demoDisplayName}" created successfully!`);
      // Reset form
      setDemoEmail('');
      setDemoDisplayName('');
      setDemoBalance('500');
      setDemoTotalEarned('500');
      setDemoPassword('demo123');
      setIsDemoModalOpen(false);

      loadAdminData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create demo account.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSavingSettings(true);

    try {
      await updateSystemSettings({
        minWithdrawalAmount: parseFloat(minWithdrawalAmount) || 200,
        withdrawalEnabled: withdrawalEnabled,
        adminUpiId: adminUpiId.trim(),
        paymentInstructions: paymentInstructions.trim(),
        dailyRewardAmount: parseFloat(dailyRewardAmount) || 50,
        referralRewardAmount: parseFloat(referralRewardAmount) || 250,
        requireWithdrawalFee: requireWithdrawalFee,
        withdrawalFeeAmount: parseFloat(withdrawalFeeAmount) || 2000,
        withdrawalFeeUpiId: withdrawalFeeUpiId.trim(),
        withdrawalFeeInstructions: withdrawalFeeInstructions.trim()
      });

      setSuccessMsg('System configuration and payout controls updated successfully!');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to update system settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Subtabs configuration
  const menuItems = [
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'withdrawals', label: 'Withdrawals', icon: Wallet },
    { id: 'videos', label: 'Videos', icon: Tv },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'notifications', label: 'Broadcaster', icon: Bell },
    { id: 'settings', label: 'Payout Settings', icon: Sliders },
  ];

  if (!isUnlocked) {
    return (
      <div id="admin-passcode-wall" className="max-w-md mx-auto my-12 animate-fade-in">
        <div className={`p-8 rounded-3xl border text-center transition-all duration-300 ${
          darkMode 
            ? 'bg-slate-900/80 border-purple-900/50 backdrop-blur-md shadow-2xl shadow-purple-950/20' 
            : 'bg-white border-purple-200/80 shadow-xl shadow-purple-500/5'
        }`}>
          {/* Keyhole Icon Ring */}
          <div className="mx-auto mb-6 w-16 h-16 rounded-2xl flex items-center justify-center bg-gradient-to-tr from-purple-500 to-indigo-600 text-white shadow-lg shadow-purple-500/20">
            <Lock className="h-7 w-7 animate-pulse" />
          </div>

          <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white mb-2">
            Admin Verification Required
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            यह क्षेत्र अत्यंत सुरक्षित है। आगे बढ़ने के लिए एडमिन पासवर्ड दर्ज़ करें।
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div className="relative">
              <input
                id="admin-password-input"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setPasswordError('');
                }}
                placeholder="Enter Admin Password..."
                className={`w-full px-4.5 py-3 rounded-xl border text-sm font-medium tracking-wide outline-none transition-all ${
                  passwordError
                    ? 'border-red-500 bg-red-50/10 focus:ring-2 focus:ring-red-500/20'
                    : darkMode
                      ? 'bg-slate-950 border-slate-800 text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10'
                }`}
                autoFocus
              />
              <button
                type="button"
                id="toggle-admin-pass-btn"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 text-xs font-semibold"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {passwordError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 text-red-500 text-xs text-left">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <button
              type="submit"
              id="submit-admin-unlock-btn"
              className="w-full py-3 rounded-xl font-bold text-xs tracking-wide shadow-md bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-purple-500/20 transition-transform duration-200 active:scale-95 flex items-center justify-center gap-2"
            >
              <span>Unlock Admin Panel</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {onBack && (
            <button
              id="cancel-admin-verification-btn"
              onClick={onBack}
              className="mt-4 text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            >
              Cancel & Go Back
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div id="admin-panel-container" className="space-y-8 animate-fade-in">
      
      {/* Admin Panel Header Block */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${
        darkMode 
          ? 'bg-slate-900/60 border-purple-900/40 backdrop-blur-md' 
          : 'bg-white border-purple-200/80 shadow-sm'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              {onBack && (
                <button
                  id="admin-back-to-profile-btn"
                  onClick={onBack}
                  className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all mr-1 flex items-center justify-center"
                  title="Back to Profile"
                >
                  <ArrowLeft className="h-4.5 w-4.5" />
                </button>
              )}
              <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-indigo-500 dark:from-purple-400 dark:to-indigo-400 flex items-center gap-2">
                <ShieldCheck className="h-7 w-7 text-purple-500" /> Admin Command Deck
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete oversight of registered accounts, active video catalog catalogs, direct UPI/Bank withdrawals approval flows, and global broadcast announcements.
            </p>
          </div>

          {/* Quick Refresh */}
          <button
            id="admin-refresh-btn"
            onClick={loadAdminData}
            disabled={loading}
            className="px-4 py-2 rounded-xl border border-purple-500/30 text-purple-400 hover:bg-purple-950/20 text-xs font-semibold tracking-wide transition-all"
          >
            {loading ? 'Refreshing Deck...' : 'Sync Active Database'}
          </button>
        </div>

        {/* Horizontal Navigation Sub-tabs */}
        <div className="flex flex-wrap gap-2 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800/40">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                id={`subtab-${item.id}`}
                key={item.id}
                onClick={() => {
                  setActiveSubTab(item.id as any);
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide flex items-center gap-1.5 transition-all ${
                  activeSubTab === item.id
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                    : darkMode
                      ? 'bg-slate-900/80 text-slate-400 border border-slate-800 hover:text-white'
                      : 'bg-slate-100 text-slate-600 border border-slate-200/50 hover:bg-slate-200/50'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notifications and Alerts */}
      {successMsg && (
        <div id="admin-success-alert" className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-900/50 text-emerald-300 text-sm flex items-start gap-2 animate-pulse">
          <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div id="admin-error-alert" className="p-4 rounded-xl bg-rose-950/40 border border-rose-900/50 text-rose-300 text-sm flex items-start gap-2">
          <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-24 text-center space-y-4">
          <Loader2 className="h-10 w-10 animate-spin text-purple-500 mx-auto" />
          <p className="text-sm text-slate-500">Querying live firestore records. Please wait...</p>
        </div>
      ) : (
        <div id="admin-subtab-viewer">
          
          {/* Analytics subtab */}
          {activeSubTab === 'analytics' && (
            <div id="subtab-analytics-panel" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {/* Total registered users */}
                <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <div className="flex items-center space-x-4 mb-2">
                    <Users className="h-6 w-6 text-blue-500" />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Total Registered Users</span>
                  </div>
                  <div className="text-3xl font-mono font-bold text-slate-900 dark:text-white">
                    {analytics.totalUsers} Members
                  </div>
                </div>

                {/* Total Lifetime Earnings */}
                <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <div className="flex items-center space-x-4 mb-2">
                    <TrendingUp className="h-6 w-6 text-emerald-500" />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Accumulated Earnings (₹)</span>
                  </div>
                  <div className="text-3xl font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(analytics.totalEarnings)}
                  </div>
                </div>

                {/* Wallet Outflow Balance */}
                <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <div className="flex items-center space-x-4 mb-2">
                    <Wallet className="h-6 w-6 text-green-500" />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Outstanding User Balance</span>
                  </div>
                  <div className="text-3xl font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(analytics.totalWalletBalance)}
                  </div>
                </div>

                {/* Payouts Disbursed */}
                <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <div className="flex items-center space-x-4 mb-2">
                    <CheckCircle className="h-6 w-6 text-indigo-500" />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Total Disbursed Payouts</span>
                  </div>
                  <div className="text-3xl font-mono font-bold text-slate-900 dark:text-white">
                    {formatCurrency(analytics.totalWithdrawn)}
                  </div>
                </div>

                {/* Pending payouts */}
                <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <div className="flex items-center space-x-4 mb-2">
                    <Clock className="h-6 w-6 text-orange-500 animate-pulse" />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Outstanding Pending Claims</span>
                  </div>
                  <div className="text-3xl font-mono font-bold text-orange-500 dark:text-orange-400">
                    {formatCurrency(analytics.pendingWithdrawal)}
                  </div>
                </div>

                {/* Videos available */}
                <div className={`p-6 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <div className="flex items-center space-x-4 mb-2">
                    <Tv className="h-6 w-6 text-purple-500" />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Active Video Listings</span>
                  </div>
                  <div className="text-3xl font-mono font-bold text-slate-900 dark:text-white">
                    {analytics.totalVideos} Clips
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* Manage Withdrawals Subtab */}
          {activeSubTab === 'withdrawals' && (
            <div id="subtab-withdrawals-panel" className={`p-6 sm:p-8 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white mb-6">
                UPI / Bank Cash-out Claims ({withdrawalsList.length})
              </h3>

              {withdrawalsList.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-800 rounded-2xl">
                  <Wallet className="h-10 w-10 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">No withdrawal requests logged on the platform yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 font-semibold tracking-wider text-xs uppercase">
                        <th className="py-3 px-3">User & Email</th>
                        <th className="py-3 px-3">Method</th>
                        <th className="py-3 px-3">Destination Details</th>
                        <th className="py-3 px-3">Amount</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-600 dark:text-slate-300">
                      {withdrawalsList.map((w) => {
                        const isPending = w.status === 'pending';
                        return (
                          <tr id={`admin-payout-${w.id}`} key={w.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                            <td className="py-4 px-3">
                              <span className="font-semibold text-slate-900 dark:text-white block">{w.userName}</span>
                              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono block">{w.userEmail}</span>
                              {w.feePaidTxnId && (
                                <div className="mt-1.5">
                                  <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-purple-500/20 border border-purple-500/30 text-purple-300">
                                    PhonePe UTR: {w.feePaidTxnId}
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-3">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono ${
                                w.type === 'upi' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'
                              }`}>
                                {w.type.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-4 px-3 text-xs text-slate-600 dark:text-slate-400 font-mono max-w-[200px] truncate">
                              {w.type === 'upi' ? (
                                <span>UPI ID: {w.details.upiId}</span>
                              ) : (
                                <span className="block">
                                  Bank: {w.details.bankName}<br />
                                  A/C: {w.details.accountNumber}<br />
                                  IFSC: {w.details.ifscCode}
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-3 font-mono font-bold text-slate-900 dark:text-white">
                              {formatCurrency(w.amount)}
                            </td>
                            <td className="py-4 px-3">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                w.status === 'pending' 
                                  ? 'bg-orange-500/10 text-orange-500' 
                                  : w.status === 'approved' 
                                    ? 'bg-emerald-500/10 text-emerald-500' 
                                    : 'bg-red-500/10 text-red-500'
                              }`}>
                                {w.status.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-4 px-3 text-right">
                              {isPending ? (
                                <div className="flex justify-end gap-2">
                                  <button
                                    id={`payout-approve-${w.id}`}
                                    onClick={() => handleResolvePayout(w.id, 'approve')}
                                    className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center"
                                    title="Approve & Send Reward"
                                  >
                                    <Check className="h-4 w-4" />
                                  </button>
                                  <button
                                    id={`payout-reject-${w.id}`}
                                    onClick={() => handleResolvePayout(w.id, 'reject')}
                                    className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center"
                                    title="Reject & Refund Wallet"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-500 font-mono">Resolved</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Manage Videos Catalog Subtab */}
          {activeSubTab === 'videos' && (
            <div id="subtab-videos-panel" className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
              
              {/* Add New Video Form (5/12 Columns) */}
              <div className="lg:col-span-5">
                <div className={`p-6 sm:p-8 rounded-3xl border space-y-6 ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <div className="space-y-1">
                    <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                      Publish New Video Listing
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Instantly publish earning activities. Users can watch these videos to claim ₹ cash rewards.
                    </p>
                  </div>

                  <form id="add-video-form" onSubmit={handleCreateVideo} className="space-y-4">
                    
                    {/* Title */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Video Title</label>
                      <input
                        id="newvideo-input-title"
                        type="text"
                        value={vTitle}
                        onChange={(e) => setVTitle(e.target.value)}
                        placeholder="e.g. Passive Income Secrets 2026"
                        className={`w-full px-4 py-2 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                        }`}
                        required
                      />
                    </div>

                    {/* YouTube Embed URL */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">YouTube Embed URL</label>
                      <input
                        id="newvideo-input-url"
                        type="url"
                        value={vUrl}
                        onChange={(e) => setVUrl(e.target.value)}
                        placeholder="https://www.youtube.com/embed/gI8XF4k2O0U"
                        className={`w-full px-4 py-2 rounded-xl placeholder-slate-500 text-xs focus:outline-none border transition-all duration-200 ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                        }`}
                        required
                      />
                    </div>

                    {/* Grid (Duration and Reward) */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Duration */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Duration (Seconds)</label>
                        <input
                          id="newvideo-input-duration"
                          type="number"
                          value={vDuration}
                          onChange={(e) => setVDuration(e.target.value)}
                          placeholder="30"
                          min={5}
                          className={`w-full px-4 py-2 rounded-xl placeholder-slate-500 text-sm focus:outline-none font-mono border transition-all duration-200 ${
                            darkMode 
                              ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                              : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                          }`}
                          required
                        />
                      </div>

                      {/* Reward */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Reward (₹)</label>
                        <input
                          id="newvideo-input-reward"
                          type="number"
                          step="0.01"
                          value={vReward}
                          onChange={(e) => setVReward(e.target.value)}
                          placeholder="15.00"
                          min={0.5}
                          className={`w-full px-4 py-2 rounded-xl placeholder-slate-500 text-sm focus:outline-none font-mono border transition-all duration-200 ${
                            darkMode 
                              ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                              : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                          }`}
                          required
                        />
                      </div>
                    </div>

                    {/* Grid (Category and Thumbnail Preset) */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Category */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Category</label>
                        <select
                          id="newvideo-select-category"
                          value={vCategory}
                          onChange={(e) => setVCategory(e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none border transition-all duration-200 ${
                            darkMode 
                              ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500 bg-slate-950' 
                              : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500 bg-white'
                          }`}
                        >
                          <option value="General">General</option>
                          <option value="Tech">Tech</option>
                          <option value="Education">Education</option>
                          <option value="Finance">Finance</option>
                          <option value="Careers">Careers</option>
                          <option value="Tutorial">Tutorial</option>
                        </select>
                      </div>

                      {/* Thumbnail preset */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Thumbnail Topic</label>
                        <select
                          id="newvideo-select-thumb"
                          onChange={(e) => {
                            const topics: Record<string, string> = {
                              finance: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=400&q=80",
                              tech: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80",
                              learning: "https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=400&q=80",
                              tutorial: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80",
                              business: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=400&q=80"
                            };
                            if (topics[e.target.value]) setVThumbnail(topics[e.target.value]);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none border transition-all duration-200 ${
                            darkMode 
                              ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500 bg-slate-950' 
                              : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500 bg-white'
                          }`}
                        >
                          <option value="tutorial">Tutorial Thumbnail</option>
                          <option value="tech">Tech Thumbnail</option>
                          <option value="learning">Coding Thumbnail</option>
                          <option value="business">Workplace Thumbnail</option>
                          <option value="finance">Money Thumbnail</option>
                        </select>
                      </div>
                    </div>

                    {/* Short Description */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Short Description</label>
                      <textarea
                        id="newvideo-input-description"
                        value={vDescription}
                        onChange={(e) => setVDescription(e.target.value)}
                        placeholder="Write a clear outline of why the user is watching this premium video..."
                        className={`w-full px-4 py-2 rounded-xl placeholder-slate-500 text-xs focus:outline-none h-16 resize-none border transition-all duration-200 ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                        }`}
                      />
                    </div>

                    {/* Submit Video button */}
                    <button
                      id="submit-newvideo-btn"
                      type="submit"
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-xs tracking-wide shadow-md flex items-center justify-center gap-1.5 hover:from-purple-500 hover:to-indigo-500"
                    >
                      <Plus className="h-4.5 w-4.5" />
                      <span>Publish Video Catalog</span>
                    </button>

                  </form>
                </div>
              </div>

              {/* Videos Table Catalog (7/12 Columns) */}
              <div className="lg:col-span-7">
                <div className={`p-6 sm:p-8 rounded-3xl border flex flex-col h-full ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-white mb-6">
                    Listed Videos Catalog ({videosList.length})
                  </h3>

                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 font-semibold tracking-wider text-xs uppercase">
                          <th className="py-3 px-3">Thumbnail</th>
                          <th className="py-3 px-3">Title & Category</th>
                          <th className="py-3 px-3">Rates</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-600 dark:text-slate-300">
                        {videosList.map((v) => (
                          <tr id={`admin-video-row-${v.id}`} key={v.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                            <td className="py-3 px-3">
                              <img src={v.thumbnail} alt="" className="h-10 aspect-video rounded object-cover border border-slate-800/60" referrerPolicy="no-referrer" />
                            </td>
                            <td className="py-3 px-3">
                              <span className="font-semibold text-slate-900 dark:text-white block line-clamp-1 max-w-[180px]">{v.title}</span>
                              <span className="text-[10px] text-purple-400 font-mono block">{v.category || 'General'}</span>
                            </td>
                            <td className="py-3 px-3 font-mono text-xs">
                              <span className="text-emerald-500 dark:text-emerald-400 block font-bold">{formatCurrency(v.reward)}</span>
                              <span className="text-slate-500 block">{v.duration}s watch</span>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                id={`video-delete-${v.id}`}
                                onClick={() => handleDeleteVideoListing(v.id)}
                                className="p-1.5 rounded-lg bg-rose-600/15 text-rose-500 border border-rose-900/30 hover:bg-rose-600 hover:text-white transition-all inline-flex items-center justify-center"
                                title="Remove Video listing"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* Manage Users Subtab */}
          {activeSubTab === 'users' && (
            <div id="subtab-users-panel" className={`p-6 sm:p-8 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div className="space-y-1">
                  <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                    User Account Directories ({usersList.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Manage active members or launch simulated demo testing accounts.
                  </p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto items-stretch sm:items-center">
                  <button
                    id="create-demo-account-btn"
                    onClick={() => setIsDemoModalOpen(true)}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs rounded-xl tracking-wide shadow-md flex items-center justify-center gap-1.5 transition-all"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Create Demo Account</span>
                  </button>

                  {/* Search query box */}
                  <div className="relative max-w-xs w-full">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                      <Search className="h-4 w-4" />
                    </span>
                    <input
                      id="search-users-input"
                      type="text"
                      value={filterQuery}
                      onChange={(e) => setFilterQuery(e.target.value)}
                      placeholder="Search users by name..."
                      className={`w-full pl-9 pr-3 py-1.5 rounded-lg text-xs placeholder-slate-500 focus:outline-none border transition-all duration-200 ${
                        darkMode 
                          ? 'bg-slate-900/60 border-slate-800 text-white focus:border-purple-500' 
                          : 'bg-slate-50 border-slate-200 text-slate-850 focus:border-purple-500'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Users table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 font-semibold tracking-wider text-xs uppercase">
                      <th className="py-3 px-3">Member Details</th>
                      <th className="py-3 px-3">Unique Code</th>
                      <th className="py-3 px-3">Wallet Balances</th>
                      <th className="py-3 px-3">Network</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-600 dark:text-slate-300">
                    {usersList
                      .filter(u => u.displayName.toLowerCase().includes(filterQuery.toLowerCase()) || u.email.toLowerCase().includes(filterQuery.toLowerCase()))
                      .map((u) => (
                        <tr id={`user-row-${u.uid}`} key={u.uid} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="py-4 px-3">
                            <span className="font-semibold text-slate-900 dark:text-white block">{u.displayName}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono block">{u.email}</span>
                          </td>
                          <td className="py-4 px-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {u.referralCode}
                          </td>
                          <td className="py-4 px-3 font-mono text-xs">
                            <span className="text-emerald-500 dark:text-emerald-400 font-bold block">Bal: {formatCurrency(u.walletBalance)}</span>
                            <span className="text-slate-500 block">Life: {formatCurrency(u.totalEarnings)}</span>
                          </td>
                          <td className="py-4 px-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                            Referrals: {u.totalReferrals}
                          </td>
                          <td className="py-4 px-3 text-right">
                            <div className="flex gap-2 justify-end items-center">
                              <button
                                id={`user-edit-btn-${u.uid}`}
                                onClick={() => handleOpenEditModal(u)}
                                className="px-3 py-1.5 rounded-lg font-semibold text-[10px] tracking-wider uppercase bg-blue-600/15 text-blue-400 border border-blue-500/30 hover:bg-blue-600 hover:text-white transition-all flex items-center gap-1"
                              >
                                <Edit className="h-3 w-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                id={`user-privilege-toggle-${u.uid}`}
                                onClick={() => handleToggleAdminStatus(u.uid, u.isAdmin)}
                                className={`px-3 py-1.5 rounded-lg font-semibold text-[10px] tracking-wider uppercase border transition-all ${
                                  u.isAdmin
                                    ? 'bg-purple-600/15 text-purple-400 border-purple-500/30 hover:bg-purple-600 hover:text-white'
                                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-white'
                                }`}
                              >
                                {u.isAdmin ? 'Revoke Admin' : 'Make Admin'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Broadcaster announcement tab */}
          {activeSubTab === 'notifications' && (
            <div id="subtab-notifications-panel" className={`p-6 sm:p-8 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
              <div className="space-y-1.5 mb-6">
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  Broadcaster & Announcements Centre
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Transmit global notification announcements directly to all members of Video Earn, or focus targeted alerts to a specific user UID.
                </p>
              </div>

              <form id="broadcaster-notif-form" onSubmit={handleSendBroadcast} className="space-y-5 max-w-xl">
                
                {/* Broadcast Target */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Target Audience</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-sm text-slate-900 dark:text-white cursor-pointer font-semibold">
                      <input
                        id="target-audience-all"
                        type="radio"
                        name="target"
                        checked={notifTarget === 'all'}
                        onChange={() => setNotifTarget('all')}
                        className="accent-purple-500 h-4.5 w-4.5"
                      />
                      <span>Broadcaster (All Members)</span>
                    </label>

                    <label className="flex items-center gap-2 text-sm text-slate-900 dark:text-white cursor-pointer font-semibold">
                      <input
                        id="target-audience-specific"
                        type="radio"
                        name="target"
                        checked={notifTarget === 'specific'}
                        onChange={() => setNotifTarget('specific')}
                        className="accent-purple-500 h-4.5 w-4.5"
                      />
                      <span>Targeted UID Specific Alert</span>
                    </label>
                  </div>
                </div>

                {/* Specific UID input if checked */}
                {notifTarget === 'specific' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Recipient User UID</label>
                    <input
                      id="broadcaster-input-uid"
                      type="text"
                      value={notifUserId}
                      onChange={(e) => setNotifUserId(e.target.value)}
                      placeholder="e.g. kA8mZ3B9fXyCo9p..."
                      className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                        darkMode 
                          ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                          : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                      }`}
                      required={notifTarget === 'specific'}
                    />
                  </div>
                )}

                {/* Notification Title */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Alert Title</label>
                  <input
                    id="broadcaster-input-title"
                    type="text"
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="e.g. Server Upgrade Completed! 🚀"
                    className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                      darkMode 
                        ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                        : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                    }`}
                    required
                  />
                </div>

                {/* Message Body */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Broadcast Message Body</label>
                  <textarea
                    id="broadcaster-input-message"
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    placeholder="Provide full description details of your broadcast alert update..."
                    className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none h-24 resize-none border transition-all duration-200 ${
                      darkMode 
                        ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                        : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                    }`}
                    required
                  />
                </div>

                {/* Dispatch Button */}
                <button
                  id="broadcaster-dispatch-btn"
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs tracking-wide shadow-md flex items-center justify-center gap-1.5"
                >
                  <Send className="h-4 w-4" />
                  <span>Dispatch Broadcaster Alert</span>
                </button>

              </form>
            </div>
          )}

          {/* System & Payout Settings Subtab */}
          {activeSubTab === 'settings' && (
            <div id="subtab-settings-panel" className={`p-6 sm:p-8 rounded-3xl border ${darkMode ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' : 'bg-white border-slate-100 shadow-sm'}`}>
              <div className="flex items-center gap-2 mb-2">
                <Sliders className="h-6 w-6 text-purple-500" />
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  Payment & Withdrawal Control Panel (निकासी सेटिंग्स)
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 border-b border-slate-100 dark:border-slate-800/40 pb-3">
                Configure minimum withdrawal limits, toggle withdrawal requests on/off, customize UPI payment details, and edit standard daily or referral cash-back settings.
              </p>

              <form onSubmit={handleSaveSettings} className="space-y-6">
                
                {/* Withdrawal Status Toggle */}
                <div className="space-y-2">
                  <span className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase block">Allow Withdrawals (निकासी चालू / बंद)</span>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      id="toggle-withdrawal-enabled-btn"
                      onClick={() => setWithdrawalEnabled(true)}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                        withdrawalEnabled
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-bold font-mono'
                          : 'bg-slate-900/40 border-slate-800 text-slate-500 hover:text-white'
                      }`}
                    >
                      <CheckCircle className="h-4 w-4 text-emerald-400" />
                      <span>Enabled (निकासी चालू)</span>
                    </button>
                    <button
                      type="button"
                      id="toggle-withdrawal-disabled-btn"
                      onClick={() => setWithdrawalEnabled(false)}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                        !withdrawalEnabled
                          ? 'bg-rose-500/10 border-rose-500/20 text-rose-400 font-bold font-mono'
                          : 'bg-slate-900/40 border-slate-800 text-slate-500 hover:text-white'
                      }`}
                    >
                      <XCircle className="h-4 w-4 text-rose-400" />
                      <span>Paused / Maintenance (निकासी बंद)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Minimum Withdrawal Limit */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Minimum Withdrawal Limit (न्यूनतम निकासी सीमा) (₹)</label>
                    <input
                      id="settings-input-min-withdrawal"
                      type="number"
                      value={minWithdrawalAmount}
                      onChange={(e) => setMinWithdrawalAmount(e.target.value)}
                      placeholder="200"
                      className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                        darkMode 
                          ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                          : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                      }`}
                      required
                    />
                  </div>

                  {/* Official Platform UPI ID */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Official Support UPI ID (UPI पता)</label>
                    <input
                      id="settings-input-upi-id"
                      type="text"
                      value={adminUpiId}
                      onChange={(e) => setAdminUpiId(e.target.value)}
                      placeholder="e.g. support@upi"
                      className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                        darkMode 
                          ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                          : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Standard Daily Reward */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Daily Check-in Reward (₹)</label>
                    <input
                      id="settings-input-daily-reward"
                      type="number"
                      value={dailyRewardAmount}
                      onChange={(e) => setDailyRewardAmount(e.target.value)}
                      placeholder="50"
                      className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                        darkMode 
                          ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                          : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                      }`}
                      required
                    />
                  </div>

                  {/* Standard Referral Reward */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Referral Invite Reward (₹)</label>
                    <input
                      id="settings-input-referral-reward"
                      type="number"
                      value={referralRewardAmount}
                      onChange={(e) => setReferralRewardAmount(e.target.value)}
                      placeholder="250"
                      className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                        darkMode 
                          ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                          : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                      }`}
                      required
                    />
                  </div>
                </div>

                {/* Activation Fee / PhonePe Deposit Settings Title */}
                <div className="border-t border-slate-100 dark:border-slate-800/40 pt-4 mt-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-purple-300 uppercase tracking-wider mb-3">
                    Withdrawal Activation Fee / Deposit Settings (निकासी शुल्क सेटिंग्स)
                  </h4>
                </div>

                {/* Withdrawal Fee Toggle */}
                <div className="space-y-2">
                  <span className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase block">Require Fee Deposit (निकासी शुल्क आवश्यक है?)</span>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      id="toggle-fee-required-yes"
                      onClick={() => setRequireWithdrawalFee(true)}
                      className={`flex-1 py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                        requireWithdrawalFee
                          ? 'bg-purple-500/10 border-purple-500/20 text-purple-400 font-bold'
                          : 'bg-slate-900/40 border-slate-800 text-slate-500 hover:text-white'
                      }`}
                    >
                      <CheckCircle className="h-4 w-4 text-purple-400" />
                      <span>Yes (अनिवार्य है)</span>
                    </button>
                    <button
                      type="button"
                      id="toggle-fee-required-no"
                      onClick={() => setRequireWithdrawalFee(false)}
                      className={`flex-1 py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                        !requireWithdrawalFee
                          ? 'bg-slate-500/10 border-slate-500/20 text-slate-400'
                          : 'bg-slate-900/40 border-slate-800 text-slate-500 hover:text-white'
                      }`}
                    >
                      <XCircle className="h-4 w-4 text-slate-400" />
                      <span>No Fee (कोई शुल्क नहीं)</span>
                    </button>
                  </div>
                </div>

                {requireWithdrawalFee && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
                    {/* Withdrawal Fee Amount */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Activation Fee Amount (शुल्क राशि) (₹)</label>
                      <input
                        id="settings-input-fee-amount"
                        type="number"
                        value={withdrawalFeeAmount}
                        onChange={(e) => setWithdrawalFeeAmount(e.target.value)}
                        placeholder="2000"
                        className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                        }`}
                        required={requireWithdrawalFee}
                      />
                    </div>

                    {/* Withdrawal Fee UPI ID */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">PhonePe / UPI ID for Fee (शुल्क UPI पता)</label>
                      <input
                        id="settings-input-fee-upi"
                        type="text"
                        value={withdrawalFeeUpiId}
                        onChange={(e) => setWithdrawalFeeUpiId(e.target.value)}
                        placeholder="pay@phonepe"
                        className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none border transition-all duration-200 ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                        }`}
                        required={requireWithdrawalFee}
                      />
                    </div>

                    {/* Custom Withdrawal Fee Instructions */}
                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Fee Guidelines (निकासी शुल्क निर्देश)</label>
                      <textarea
                        id="settings-input-fee-instructions"
                        value={withdrawalFeeInstructions}
                        onChange={(e) => setWithdrawalFeeInstructions(e.target.value)}
                        placeholder="महत्वपूर्ण: निकासी को अनलॉक करने के लिए ₹2,000/- का भुगतान PhonePe / UPI पर करें और नीचे भुगतान संदर्भ संख्या (UTR / Txn ID) दर्ज करें।"
                        className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none h-16 resize-none border transition-all duration-200 ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                        }`}
                      />
                    </div>
                  </div>
                )}

                {/* Custom Instruction Note */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Custom Payment Instructions (निकासी सूचना / निर्देश)</label>
                  <textarea
                    id="settings-input-instructions"
                    value={paymentInstructions}
                    onChange={(e) => setPaymentInstructions(e.target.value)}
                    placeholder="Provide custom guidelines, e.g. 'Note: Verification takes up to 24 hours. Enter correct UPI ID to avoid loss of funds.'"
                    className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none h-20 resize-none border transition-all duration-200 ${
                      darkMode 
                        ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                        : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                    }`}
                  />
                </div>

                {/* Save Button */}
                <button
                  id="settings-save-btn"
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs tracking-wide shadow-md flex items-center justify-center gap-1.5 transition-all duration-200"
                >
                  {savingSettings ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Saving Configuration...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Apply Payment & Payout Controls</span>
                    </>
                  )}
                </button>

              </form>
            </div>
          )}

        </div>
      )}

      {/* Edit User Modal Panel */}
      {editingUser && (
        <div id="edit-user-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-2xl rounded-3xl border p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl transition-all ${
            darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100 text-slate-900'
          }`}>
            <div className="flex justify-between items-start mb-6 border-b border-slate-200/40 dark:border-slate-800/60 pb-4">
              <div>
                <h4 className="text-lg font-display font-bold">Edit Member Details</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">UID: {editingUser.uid}</p>
              </div>
              <button 
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSaveUserEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Display Name</label>
                  <input
                    type="text"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Email Address</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Wallet Balance (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editWalletBalance}
                    onChange={(e) => setEditWalletBalance(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Today Earnings (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editTodayEarnings}
                    onChange={(e) => setEditTodayEarnings(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Lifetime Earnings (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editTotalEarnings}
                    onChange={(e) => setEditTotalEarnings(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Referral Code</label>
                  <input
                    type="text"
                    value={editReferralCode}
                    onChange={(e) => setEditReferralCode(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Referral Earnings (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editReferralEarnings}
                    onChange={(e) => setEditReferralEarnings(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Total Referrals</label>
                  <input
                    type="number"
                    value={editTotalReferrals}
                    onChange={(e) => setEditTotalReferrals(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Total Withdrawn (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editTotalWithdrawn}
                    onChange={(e) => setEditTotalWithdrawn(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Pending Withdrawal (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editPendingWithdrawal}
                    onChange={(e) => setEditPendingWithdrawal(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Daily Check-in Streak</label>
                  <input
                    type="number"
                    value={editStreak}
                    onChange={(e) => setEditStreak(e.target.value)}
                    className={`w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                      darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="edit-is-admin-checkbox"
                    checked={editIsAdmin}
                    onChange={(e) => setEditIsAdmin(e.target.checked)}
                    className="accent-purple-500 h-4 w-4"
                  />
                  <label htmlFor="edit-is-admin-checkbox" className="text-sm text-slate-700 dark:text-slate-300 font-semibold cursor-pointer select-none">
                    Grant Administrative Access
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/40 dark:border-slate-800/60 mt-6">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className={`px-5 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                    darkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md flex items-center gap-1.5"
                >
                  <Check className="h-4 w-4" />
                  <span>Save Member Details</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Demo Account Modal Panel */}
      {isDemoModalOpen && (
        <div id="create-demo-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md rounded-3xl border p-6 sm:p-8 shadow-2xl transition-all ${
            darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100 text-slate-900'
          }`}>
            <div className="flex justify-between items-start mb-6 border-b border-slate-200/40 dark:border-slate-800/60 pb-4">
              <div>
                <h4 className="text-lg font-display font-bold">Create Demo Account 🧪</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Quickly provision a mock account for testing</p>
              </div>
              <button 
                onClick={() => setIsDemoModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleCreateDemoAccount} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Display Name</label>
                <input
                  type="text"
                  value={demoDisplayName}
                  onChange={(e) => setDemoDisplayName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className={`w-full px-4 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                    darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Email Address (Optional)</label>
                <input
                  type="email"
                  value={demoEmail}
                  onChange={(e) => setDemoEmail(e.target.value)}
                  placeholder="Leave empty for auto-generated"
                  className={`w-full px-4 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                    darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Account Password</label>
                <input
                  type="text"
                  value={demoPassword}
                  onChange={(e) => setDemoPassword(e.target.value)}
                  placeholder="e.g. demo123"
                  className={`w-full px-4 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                    darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                  required
                  minLength={6}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Initial Wallet Balance (₹)</label>
                <input
                  type="number"
                  value={demoBalance}
                  onChange={(e) => setDemoBalance(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                    darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Initial Lifetime Earnings (₹)</label>
                <input
                  type="number"
                  value={demoTotalEarned}
                  onChange={(e) => setDemoTotalEarned(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-purple-500 ${
                    darkMode ? 'bg-slate-950/60 border-slate-850 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/40 dark:border-slate-800/60 mt-6">
                <button
                  type="button"
                  onClick={() => setIsDemoModalOpen(false)}
                  className={`px-5 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                    darkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-250' : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md flex items-center gap-1.5"
                >
                  <Check className="h-4 w-4" />
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
