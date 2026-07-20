import React, { useState, useEffect } from 'react';
import { 
  createWithdrawalRequest, 
  getWithdrawalHistory,
  getSystemSettings
} from '../lib/db';
import { UserProfile, Withdrawal, SystemSettings } from '../types';
import { 
  Wallet, 
  ArrowDownLeft, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Send, 
  Building2, 
  QrCode, 
  User, 
  CreditCard,
  History,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Coins,
  TrendingDown
} from 'lucide-react';

interface WalletWithdrawProps {
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  darkMode: boolean;
}

export default function WalletWithdraw({ userProfile, setUserProfile, darkMode }: WalletWithdrawProps) {
  const [withdrawType, setWithdrawType] = useState<'upi' | 'bank'>('upi');
  const [fullName, setFullName] = useState(userProfile.displayName || '');
  const [upiId, setUpiId] = useState('');
  
  // Bank fields
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  
  const [amount, setAmount] = useState('');
  const [feePaidTxnId, setFeePaidTxnId] = useState('');
  
  // System and payout settings
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);
  
  // Withdrawal histories
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  
  const [submitting, setSubmitting] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ success?: boolean; msg?: string }>({});

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const data = await getWithdrawalHistory(userProfile.uid);
      setWithdrawals(data);
    } catch (err) {
      console.error("Error loading withdrawal history", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoadingSettings(true);
        const s = await getSystemSettings();
        setSettings(s);
      } catch (err) {
        console.error("Error loading system settings", err);
      } finally {
        setLoadingSettings(false);
      }
    };
    loadSettings();
    fetchHistory();

    // Listen to local sandbox changes
    const onSettingsUpdate = async () => {
      try {
        const s = await getSystemSettings();
        setSettings(s);
      } catch (_) {}
    };
    window.addEventListener('local-settings-updated', onSettingsUpdate);
    return () => {
      window.removeEventListener('local-settings-updated', onSettingsUpdate);
    };
  }, [userProfile.uid]);

  const handleSubmitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertMsg({});
    
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setAlertMsg({ success: false, msg: 'Please enter a valid amount.' });
      return;
    }

    if (settings?.withdrawalEnabled === false) {
      setAlertMsg({ success: false, msg: 'Withdrawal requests are temporarily paused by administration.' });
      return;
    }

    const minThreshold = settings?.minWithdrawalAmount ?? 200;
    if (parsedAmount < minThreshold) {
      setAlertMsg({ success: false, msg: `Minimum withdrawal threshold is ₹${minThreshold.toFixed(2)}` });
      return;
    }

    if (parsedAmount > userProfile.walletBalance) {
      setAlertMsg({ success: false, msg: 'Insufficient wallet balance for this withdrawal.' });
      return;
    }

    if (!fullName) {
      setAlertMsg({ success: false, msg: 'Full Name is required.' });
      return;
    }

    if (withdrawType === 'upi' && !upiId) {
      setAlertMsg({ success: false, msg: 'UPI ID is required.' });
      return;
    }

    if (withdrawType === 'bank' && (!bankName || !accountNumber || !ifscCode)) {
      setAlertMsg({ success: false, msg: 'All Bank Transfer details must be filled.' });
      return;
    }

    if (settings?.requireWithdrawalFee) {
      if (!feePaidTxnId || feePaidTxnId.trim().length < 6) {
        setAlertMsg({ success: false, msg: `Required: Please enter the ₹${(settings?.withdrawalFeeAmount ?? 2000).toFixed(2)} PhonePe / UPI payment UTR or Transaction ID (12-digit number) first.` });
        return;
      }
    }

    setSubmitting(true);
    
    const detailsObj = {
      fullName: fullName.trim(),
      ...(withdrawType === 'upi' ? { upiId: upiId.trim() } : { bankName: bankName.trim(), accountNumber: accountNumber.trim(), ifscCode: ifscCode.trim() })
    };

    try {
      const result = await createWithdrawalRequest(
        userProfile.uid,
        userProfile.email,
        userProfile.displayName,
        withdrawType,
        detailsObj,
        parsedAmount,
        settings?.requireWithdrawalFee ? feePaidTxnId.trim() : undefined
      );

      if (result.success) {
        setAlertMsg({ success: true, msg: result.message });
        
        // Update user state balances locally
        setUserProfile((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            walletBalance: prev.walletBalance - parsedAmount,
            pendingWithdrawal: prev.pendingWithdrawal + parsedAmount
          };
        });

        // Reset form fields
        setAmount('');
        setFeePaidTxnId('');
        setUpiId('');
        setBankName('');
        setAccountNumber('');
        setIfscCode('');

        // Reload history
        fetchHistory();
      } else {
        setAlertMsg({ success: false, msg: result.message });
      }
    } catch (err: any) {
      console.error(err);
      setAlertMsg({ success: false, msg: err.message || 'Failed to submit withdrawal request.' });
    } finally {
      setSubmitting(false);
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

  return (
    <div id="wallet-withdraw-container" className="space-y-8 animate-fade-in">
      
      {/* 4-Stat Core Balance Cards Grid */}
      <div id="wallet-stats-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Wallet Balance */}
        <div className={`p-6 rounded-3xl border ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="flex items-center space-x-3 mb-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
              <Wallet className="h-5.5 w-5.5" />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Available Wallet</span>
          </div>
          <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white">
            {formatCurrency(userProfile.walletBalance)}
          </div>
        </div>

        {/* Total Earnings */}
        <div className={`p-6 rounded-3xl border ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="flex items-center space-x-3 mb-3">
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
              <Coins className="h-5.5 w-5.5" />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Lifetime Earnings</span>
          </div>
          <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white">
            {formatCurrency(userProfile.totalEarnings)}
          </div>
        </div>

        {/* Pending Withdrawals */}
        <div className={`p-6 rounded-3xl border ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="flex items-center space-x-3 mb-3">
            <div className="h-10 w-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 animate-pulse">
              <Clock className="h-5.5 w-5.5" />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Pending Withdrawal</span>
          </div>
          <div className="text-2xl font-mono font-bold text-orange-500 dark:text-orange-400">
            {formatCurrency(userProfile.pendingWithdrawal)}
          </div>
        </div>

        {/* Total Withdrawn */}
        <div className={`p-6 rounded-3xl border ${
          darkMode 
            ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
            : 'bg-white border-slate-100 shadow-sm'
        }`}>
          <div className="flex items-center space-x-3 mb-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500">
              <TrendingDown className="h-5.5 w-5.5" />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Withdrawn</span>
          </div>
          <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white">
            {formatCurrency(userProfile.totalWithdrawn)}
          </div>
        </div>

      </div>

      {/* Main Dual Grid: Request Form + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Request Form Panel (5/12 Columns) */}
        <div className="lg:col-span-5">
          <div className={`p-6 sm:p-8 rounded-3xl border ${
            darkMode 
              ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
              : 'bg-white border-slate-100 shadow-sm'
          }`}>
            <div className="space-y-2">
              <h3 className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white">
                Request Withdrawal
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {settings?.paymentInstructions || "Request payouts to your personal UPI ID or bank accounts. Checks are processed within 24 hours."}
              </p>
              {settings?.adminUpiId && (
                <div className="p-2.5 rounded-xl bg-purple-500/5 border border-purple-500/10 text-[11px] text-purple-400 font-mono flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-purple-400" />
                  <span>Support UPI: {settings.adminUpiId}</span>
                </div>
              )}
            </div>

            {/* Type selector (UPI or Bank) */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-900/40 border border-slate-800/60">
              <button
                id="withdraw-toggle-upi"
                onClick={() => setWithdrawType('upi')}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                  withdrawType === 'upi'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <QrCode className="h-4 w-4" />
                <span>UPI Transfer</span>
              </button>

              <button
                id="withdraw-toggle-bank"
                onClick={() => setWithdrawType('bank')}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                  withdrawType === 'bank'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Building2 className="h-4 w-4" />
                <span>Bank Account</span>
              </button>
            </div>

            {/* Main Form block */}
            <form id="withdrawal-request-form" onSubmit={handleSubmitWithdraw} className="space-y-4">
              
              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Full Name (Primary Account Holder)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                    <User className="h-4.5 w-4.5" />
                  </span>
                  <input
                    id="withdraw-input-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="E.g. Akash Sharma"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none transition-all duration-200 border ${
                      darkMode 
                        ? 'bg-slate-950/60 border-slate-850 text-white focus:border-blue-500' 
                        : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-500'
                    }`}
                    required
                  />
                </div>
              </div>

              {/* UPI-specific fields */}
              {withdrawType === 'upi' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">UPI ID (VPA)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                      <QrCode className="h-4.5 w-4.5" />
                    </span>
                    <input
                      id="withdraw-input-upi"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. akash@okaxis"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none transition-all duration-200 border ${
                        darkMode 
                          ? 'bg-slate-950/60 border-slate-850 text-white focus:border-blue-500' 
                          : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-500'
                      }`}
                      required={withdrawType === 'upi'}
                    />
                  </div>
                </div>
              )}

              {/* Bank Transfer specific fields */}
              {withdrawType === 'bank' && (
                <div className="space-y-3.5 pt-1">
                  {/* Bank Name */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Bank Name</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                        <Building2 className="h-4.5 w-4.5" />
                      </span>
                      <input
                        id="withdraw-input-bankname"
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="State Bank of India"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none transition-all duration-200 border ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-blue-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-500'
                        }`}
                        required={withdrawType === 'bank'}
                      />
                    </div>
                  </div>

                  {/* Account Number */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Account Number</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                        <CreditCard className="h-4.5 w-4.5" />
                      </span>
                      <input
                        id="withdraw-input-accnumber"
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="30485901235"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none transition-all duration-200 border ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-blue-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-500'
                        }`}
                        required={withdrawType === 'bank'}
                      />
                    </div>
                  </div>

                  {/* IFSC Code */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">IFSC Code</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                        <Building2 className="h-4.5 w-4.5" />
                      </span>
                      <input
                        id="withdraw-input-ifsc"
                        type="text"
                        value={ifscCode}
                        onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                        placeholder="SBIN0001234"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl placeholder-slate-500 text-sm uppercase focus:outline-none transition-all duration-200 border ${
                          darkMode 
                            ? 'bg-slate-950/60 border-slate-850 text-white focus:border-blue-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-500'
                        }`}
                        required={withdrawType === 'bank'}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Withdrawal Amount */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">Amount (₹)</label>
                  <span className="text-[10px] text-slate-500 font-mono">Min payout ₹{(settings?.minWithdrawalAmount ?? 200).toFixed(2)}</span>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-emerald-500 font-bold font-mono">
                    ₹
                  </span>
                  <input
                    id="withdraw-input-amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={String(settings?.minWithdrawalAmount ?? 200)}
                    min={settings?.minWithdrawalAmount ?? 200}
                    className={`w-full pl-8 pr-4 py-2.5 rounded-xl placeholder-slate-500 text-sm focus:outline-none font-mono transition-all duration-200 border ${
                      darkMode 
                        ? 'bg-slate-950/60 border-slate-850 text-white focus:border-blue-500' 
                        : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-500'
                    }`}
                    required
                  />
                </div>
              </div>

              {/* PhonePe / UPI Activation Fee section */}
              {settings?.requireWithdrawalFee && (
                <div className={`p-5 rounded-2xl border ${
                  darkMode 
                    ? 'bg-purple-950/20 border-purple-900/40' 
                    : 'bg-purple-50/50 border-purple-100 shadow-sm'
                } space-y-4`}>
                  <div className="flex items-start gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-purple-500/15 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
                      <QrCode className="h-4.5 w-4.5 text-purple-400" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold font-display text-slate-800 dark:text-purple-200">
                        निकासी सक्रियकरण शुल्क (Withdrawal Activation Fee)
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {settings.withdrawalFeeInstructions || `निकासी अनलॉक करने के लिए ₹${(settings.withdrawalFeeAmount ?? 2000).toFixed(2)} का भुगतान PhonePe / UPI पर करें।`}
                      </p>
                    </div>
                  </div>

                  {/* Payment Box info */}
                  <div className="p-3.5 rounded-xl bg-slate-950/45 border border-slate-850 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">PhonePe / UPI ID</span>
                      <span id="withdraw-fee-upi-id" className="font-mono text-purple-300 select-all break-all">{settings.withdrawalFeeUpiId || 'pay@phonepe'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(settings.withdrawalFeeUpiId || 'pay@phonepe');
                          alert('UPI ID copied to clipboard!');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-purple-600/25 border border-purple-500/20 text-purple-300 font-semibold text-[10px] hover:bg-purple-600 hover:text-white transition-all cursor-pointer"
                      >
                        Copy ID
                      </button>
                      
                      <a
                        href={`upi://pay?pa=${settings.withdrawalFeeUpiId || 'pay@phonepe'}&pn=VideoEarn&am=${settings.withdrawalFeeAmount ?? 2000}&cu=INR`}
                        className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-[10px] hover:from-purple-500 hover:to-indigo-500 transition-all text-center flex items-center gap-1"
                      >
                        <span>PhonePe / UPI Pay</span>
                      </a>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/10 text-[11px] text-purple-400 font-medium">
                     💳 <span className="font-bold text-white">Required Activation Fee: </span>₹{(settings.withdrawalFeeAmount ?? 2000).toLocaleString('en-IN')}/-
                  </div>

                  {/* UTR Input */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase block">
                      12-Digit Transaction UTR / PhonePe ID (भुगतान संदर्भ संख्या)
                    </label>
                    <input
                      id="withdraw-input-fee-utr"
                      type="text"
                      maxLength={18}
                      value={feePaidTxnId}
                      onChange={(e) => setFeePaidTxnId(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))}
                      placeholder="e.g. 12-Digit PhonePe Transaction ID"
                      className={`w-full px-4 py-2.5 rounded-xl placeholder-slate-500 text-sm font-mono focus:outline-none border transition-all duration-200 ${
                        darkMode 
                          ? 'bg-slate-950/60 border-slate-850 text-white focus:border-purple-500' 
                          : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-500'
                      }`}
                      required={settings.requireWithdrawalFee}
                    />
                  </div>
                </div>
              )}

              {/* Alert Payout Status message */}
              {alertMsg.msg && (
                <div id="withdraw-alert-banner" className={`p-3.5 rounded-xl flex items-start gap-2.5 text-sm ${
                  alertMsg.success 
                    ? 'bg-emerald-950/40 border border-emerald-900/50 text-emerald-300' 
                    : 'bg-rose-950/40 border border-rose-900/50 text-rose-300'
                }`}>
                  {alertMsg.success ? <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" /> : <AlertCircle className="h-5 w-5 text-rose-400 mt-0.5 shrink-0" />}
                  <span>{alertMsg.msg}</span>
                </div>
              )}

              {settings?.withdrawalEnabled === false && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Withdrawals Temporarily Paused ⏳</span>
                    <span>New cash-out claims are currently paused for routine audits. Please check back later.</span>
                  </div>
                </div>
              )}

              {/* Submit Request Button */}
              <button
                id="submit-withdraw-btn"
                type="submit"
                disabled={submitting || settings?.withdrawalEnabled === false}
                className={`w-full py-3 rounded-xl font-semibold text-xs tracking-wide shadow-md flex items-center justify-center gap-2 transition-all ${
                  submitting || settings?.withdrawalEnabled === false
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white shadow-blue-500/10'
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Submit Withdrawal Request</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Withdrawal History (7/12 Columns) */}
        <div className="lg:col-span-7">
          <div className={`p-6 sm:p-8 rounded-3xl border flex flex-col h-full ${
            darkMode 
              ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
              : 'bg-white border-slate-100 shadow-sm'
          }`}>
            <div className="flex items-center space-x-3 mb-6">
              <div className="h-11 w-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
                <History className="h-5.5 w-5.5" />
              </div>
              <div>
                <h3 className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white">
                  Withdrawal History
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Track your pending, approved, and rejected withdrawal statements.
                </p>
              </div>
            </div>

            {/* Table or log */}
            {loadingHistory ? (
              <div className="py-24 text-center space-y-4 flex-1 flex flex-col justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto" />
                <p className="text-sm text-slate-400">Loading payout statements...</p>
              </div>
            ) : withdrawals.length === 0 ? (
              <div className="py-24 text-center border border-dashed border-slate-800/60 rounded-2xl flex-1 flex flex-col justify-center">
                <ArrowDownLeft className="h-10 w-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">No withdrawals requested yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-450 font-semibold tracking-wider text-xs uppercase">
                      <th className="py-3 px-3">Method</th>
                      <th className="py-3 px-3">Destination Details</th>
                      <th className="py-3 px-3">Amount</th>
                      <th className="py-3 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-600 dark:text-slate-300">
                    {withdrawals.map((item) => {
                      const methodLabel = item.type === 'upi' ? 'UPI' : 'BANK';
                      const detailsLabel = item.type === 'upi' 
                        ? item.details.upiId 
                        : `${item.details.bankName} (A/C: *${item.details.accountNumber?.slice(-4)})`;
                      
                      return (
                        <tr id={`payout-row-${item.id}`} key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="py-4 px-3 font-semibold text-slate-900 dark:text-white">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono ${
                              item.type === 'upi' 
                                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' 
                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            }`}>
                              {methodLabel}
                            </span>
                          </td>
                          <td className="py-4 px-3 text-xs text-slate-600 dark:text-slate-400 max-w-[150px] truncate" title={detailsLabel}>
                            <div>{detailsLabel}</div>
                            {item.feePaidTxnId && (
                              <div className="text-[9px] text-purple-400 font-mono mt-0.5" title={`PhonePe UTR: ${item.feePaidTxnId}`}>
                                UTR: {item.feePaidTxnId}
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-3 font-mono text-slate-900 dark:text-white font-bold">
                            {formatCurrency(item.amount)}
                          </td>
                          <td className="py-4 px-3 text-right">
                            {item.status === 'pending' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-500 bg-orange-500/10 px-2 py-1 rounded-full border border-orange-500/20">
                                <Clock className="h-3 w-3" /> Pending
                              </span>
                            )}
                            {item.status === 'approved' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">
                                <CheckCircle className="h-3 w-3" /> Approved
                              </span>
                            )}
                            {item.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-full border border-red-500/20">
                                <XCircle className="h-3 w-3" /> Rejected
                              </span>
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
        </div>

      </div>

    </div>
  );
}
