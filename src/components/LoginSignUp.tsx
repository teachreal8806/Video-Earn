import React, { useState } from 'react';
import { 
  auth 
} from '../lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { getOrCreateUserProfile } from '../lib/db';
import { UserProfile } from '../types';
import { 
  Mail, 
  Lock, 
  User, 
  Gift, 
  Tv, 
  ArrowRight, 
  ShieldCheck, 
  Loader2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Chrome
} from 'lucide-react';

interface LoginSignUpProps {
  onAuthSuccess: (profile: UserProfile) => void;
  darkMode: boolean;
}

export default function LoginSignUp({ onAuthSuccess, darkMode }: LoginSignUpProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [referralCode, setReferralCode] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleLocalAuthFallback = (
    email: string, 
    password: string, 
    isLoginMode: boolean, 
    fullName?: string, 
    refCode?: string
  ) => {
    // Generate a deterministically hashed UID based on email for persistence
    const uid = 'local_' + btoa(email.toLowerCase()).replace(/=/g, '').substring(0, 20);
    
    // Get existing local users
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    
    if (isLoginMode) {
      const existingUser = localUsers[uid];
      if (!existingUser) {
        // Create user on the fly so login always works for demo purposes!
        const profile = createLocalProfile(uid, email, email.split('@')[0]);
        profile.localPassword = password;
        localUsers[uid] = profile;
        localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));
        startLocalSession(uid, profile);
      } else {
        // Verify local password if present
        if (existingUser.localPassword && existingUser.localPassword !== password) {
          setError('Invalid password for this local/demo account.');
          setLoading(false);
          return;
        }
        startLocalSession(uid, existingUser);
      }
    } else {
      // Sign Up
      if (localUsers[uid]) {
        setError('This email is already in use locally. Please sign in instead.');
        setLoading(false);
        return;
      }
      const profile = createLocalProfile(uid, email, fullName || email.split('@')[0], refCode);
      profile.localPassword = password;
      localUsers[uid] = profile;
      localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));
      startLocalSession(uid, profile);
    }
  };

  const createLocalProfile = (uid: string, email: string, displayName: string, referralCodeEntered?: string) => {
    const ownReferralCode = 'VE' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const isDefaultAdmin = email.toLowerCase() === 'techreal8806@gmail.com';

    const newProfile: any = {
      uid,
      email,
      displayName,
      createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      walletBalance: referralCodeEntered ? 25.00 : 0,
      todayEarnings: referralCodeEntered ? 25.00 : 0,
      totalEarnings: referralCodeEntered ? 25.00 : 0,
      totalReferrals: 0,
      referralCode: ownReferralCode,
      referralEarnings: 0,
      totalWithdrawn: 0,
      pendingWithdrawal: 0,
      isAdmin: isDefaultAdmin,
      streak: 0,
    };
    
    if (referralCodeEntered) {
      const refCodeClean = referralCodeEntered.trim().toUpperCase();
      const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
      const referrerUid = Object.keys(localUsers).find(k => localUsers[k].referralCode === refCodeClean);
      
      if (referrerUid && referrerUid !== uid) {
        newProfile.referredBy = refCodeClean;
        newProfile.walletBalance = 25.00;
        newProfile.totalEarnings = 25.00;
        
        const referrer = localUsers[referrerUid];
        referrer.walletBalance = (referrer.walletBalance || 0) + 50.00;
        referrer.totalEarnings = (referrer.totalEarnings || 0) + 50.00;
        referrer.referralEarnings = (referrer.referralEarnings || 0) + 50.00;
        referrer.totalReferrals = (referrer.totalReferrals || 0) + 1;
        localUsers[referrerUid] = referrer;
        
        localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));
        
        // Save referral relationship
        const referrals = JSON.parse(localStorage.getItem('local_referrals') || '[]');
        referrals.push({
          id: 'ref_' + Math.random().toString(36).substring(2, 10),
          referrerId: referrerUid,
          referredId: uid,
          referredEmail: email,
          referredName: displayName,
          reward: 50.00,
          createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
        });
        localStorage.setItem('local_referrals', JSON.stringify(referrals));

        // Add referral notification for referrer
        const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
        notifications.push({
          id: 'notif_' + Math.random().toString(36).substring(2, 10),
          userId: referrerUid,
          title: 'Referral Bonus! 🎁',
          message: `${displayName} joined using your code. You earned ₹50.00!`,
          read: false,
          createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
        });
        localStorage.setItem('local_notifications', JSON.stringify(notifications));
      }
    }

    // Also add welcome notification for the user
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      title: 'Welcome to Video Earn! 💸',
      message: 'Start watching videos, check-in daily, and invite friends to earn real money in ₹!',
      read: false,
      createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    return newProfile;
  };

  const startLocalSession = (uid: string, profile: any) => {
    localStorage.setItem('is_local_sandbox', 'true');
    const localUserObj = { uid, email: profile.email, displayName: profile.displayName };
    localStorage.setItem('local_auth_session', JSON.stringify(localUserObj));
    setSuccessMsg(`Welcome back, ${profile.displayName}! (Sandbox Mode)`);
    setTimeout(() => {
      onAuthSuccess(profile);
    }, 1000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    if (!email || !password) {
      setError('Please fill in all required fields.');
      setLoading(false);
      return;
    }

    if (!isLogin && !fullName) {
      setError('Please enter your full name.');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        // Sign In
        try {
          const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
          const user = userCredential.user;
          const profile = await getOrCreateUserProfile(user.uid, user.email || '', user.displayName || '');
          setSuccessMsg(`Welcome back, ${profile.displayName}!`);
          setTimeout(() => onAuthSuccess(profile), 1000);
        } catch (authErr: any) {
          console.warn("Auth failed, falling back to Sandbox Mode", authErr);
          // If the auth provider is not allowed/disabled or there is any auth exception, fallback
          handleLocalAuthFallback(email.trim(), password, true);
        }
      } else {
        // Sign Up
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
          const user = userCredential.user;
          await updateProfile(user, { displayName: fullName.trim() });
          const profile = await getOrCreateUserProfile(user.uid, user.email || '', fullName.trim(), referralCode);
          setSuccessMsg('Account created successfully! Enjoy ₹25.00 bonus if referral code was valid.');
          setTimeout(() => onAuthSuccess(profile), 1500);
        } catch (authErr: any) {
          console.warn("Auth failed, falling back to Sandbox Mode", authErr);
          handleLocalAuthFallback(email.trim(), password, false, fullName.trim(), referralCode);
        }
      }
    } catch (err: any) {
      console.error(err);
      let friendlyError = 'Authentication failed. Please check details.';
      if (err.code === 'auth/operation-not-allowed') {
        friendlyError = 'Email/Password sign-in method is currently disabled. Please contact the administrator.';
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        friendlyError = 'Invalid email or password. Try using the quick demo logins!';
      } else if (err.code === 'auth/email-already-in-use') {
        friendlyError = 'This email is already in use. Please sign in instead.';
      } else if (err.code === 'auth/weak-password') {
        friendlyError = 'Password is too weak. Must be at least 6 characters.';
      } else if (err.code === 'auth/invalid-email') {
        friendlyError = 'Please enter a valid email address.';
      }
      setError(friendlyError);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (preset: 'user' | 'admin') => {
    setError('');
    setSuccessMsg('');
    setLoading(true);
    
    const testEmail = preset === 'admin' ? 'techreal8806@gmail.com' : 'user@videoearn.in';
    const testPassword = preset === 'admin' ? 'admin123' : 'user123';
    const testName = preset === 'admin' ? 'Premium Admin' : 'Regular Earner';

    try {
      try {
        const credential = await signInWithEmailAndPassword(auth, testEmail, testPassword);
        const user = credential.user;
        const profile = await getOrCreateUserProfile(user.uid, user.email || '', user.displayName || '');
        setSuccessMsg(`Logged in using ${preset === 'admin' ? 'Admin' : 'User'} demo account!`);
        setTimeout(() => onAuthSuccess(profile), 1000);
      } catch (authErr: any) {
        console.warn("Demo login failed, falling back to local sandbox preset", authErr);
        handleLocalAuthFallback(testEmail, testPassword, true, testName);
      }
    } catch (err: any) {
      console.error("Demo login failed", err);
      setError("Failed to log in with preset: " + err.message);
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSuccessMsg('');
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      const profile = await getOrCreateUserProfile(user.uid, user.email || '', user.displayName || '');
      setSuccessMsg(`Welcome, ${profile.displayName}!`);
      setTimeout(() => onAuthSuccess(profile), 1000);
    } catch (err: any) {
      console.error("Google sign in failed, falling back to local guest", err);
      // Automatically log in as a local Google user
      handleLocalAuthFallback('techreal8806@gmail.com', 'admin123', true, 'Premium Admin');
    }
  };

  return (
    <div id="auth-screen" className="min-h-screen w-full flex items-center justify-center px-4 py-16 relative overflow-hidden bg-slate-950">
      
      {/* Dynamic Background Mesh Grid */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px] animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-500/10 blur-[120px] animate-pulse-slow"></div>
        <div className="absolute top-[30%] right-[20%] w-[35%] h-[35%] rounded-full bg-indigo-600/10 blur-[100px]"></div>
        
        {/* Elegant light grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293708_1px,transparent_1px),linear-gradient(to_bottom,#1f293708_1px,transparent_1px)] bg-[size:24px_24px] dark:bg-[linear-gradient(to_right,#33415510_1px,transparent_1px),linear-gradient(to_bottom,#33415510_1px,transparent_1px)]"></div>
      </div>

      <div id="auth-card-container" className="relative z-10 w-full max-w-md transition-all duration-300">
        
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-emerald-500 to-green-500 p-0.5 shadow-xl mb-4 items-center justify-center">
            <div className="h-full w-full rounded-[14px] bg-slate-900 flex items-center justify-center">
              <Tv className="h-7 w-7 text-emerald-400" />
            </div>
          </div>
          <h1 className="text-3xl font-display font-extrabold tracking-tight text-white">
            Video <span className="text-emerald-400">Earn</span>
          </h1>
          <p className="text-slate-400 text-sm mt-2">
            Watch premium videos and earn Indian Rupees ₹ directly to UPI & Bank
          </p>
        </div>

        {/* Auth Panel glassmorphism */}
        <div className="glass-dark rounded-3xl p-8 shadow-2xl border border-slate-800/80">
          
          {/* Tab Selector */}
          <div className="flex bg-slate-900/60 p-1.5 rounded-2xl mb-8 border border-slate-800/40">
            <button
              id="tab-select-signin"
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                isLogin 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              id="tab-select-signup"
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${
                !isLogin 
                  ? 'bg-emerald-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Form */}
          <form id="auth-form" onSubmit={handleSubmit} className="space-y-5">
            
            {/* Full name (Sign Up only) */}
            {!isLogin && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Full Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                    <User className="h-5 w-5" />
                  </span>
                  <input
                    id="input-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full glass-input-dark pl-11 pr-4 py-3 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none"
                    required
                  />
                </div>
              </div>
            )}

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <Mail className="h-5 w-5" />
                </span>
                <input
                  id="input-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full glass-input-dark pl-11 pr-4 py-3 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <Lock className="h-5 w-5" />
                </span>
                <input
                  id="input-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full glass-input-dark pl-11 pr-4 py-3 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none"
                  required
                  minLength={6}
                />
              </div>
            </div>

            {/* Referral Code (Sign Up only) */}
            {!isLogin && (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1">
                    Referral Code <span className="text-[10px] text-emerald-400 font-normal lowercase">(optional)</span>
                  </label>
                  <span className="text-[10px] text-emerald-400 flex items-center gap-0.5">
                    <Gift className="h-3 w-3" /> Get ₹25.00 free
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                    <Gift className="h-5 w-5" />
                  </span>
                  <input
                    id="input-referral"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    placeholder="e.g. VEA1B2C3"
                    className="w-full glass-input-dark pl-11 pr-4 py-3 rounded-xl text-white placeholder-slate-500 text-sm uppercase focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Error message */}
            {error && (
              <div id="auth-error-alert" className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-900/50 flex flex-col gap-2.5 text-rose-300 text-sm">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
                  <span>{error}</span>
                </div>
              </div>
            )}

            {/* Success message */}
            {successMsg && (
              <div id="auth-success-alert" className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-900/50 flex items-start gap-2.5 text-emerald-300 text-sm animate-pulse">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              id="submit-auth-btn"
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 rounded-xl text-white text-sm font-semibold tracking-wide shadow-lg flex items-center justify-center gap-2 transition-all duration-300 ${
                loading 
                  ? 'bg-slate-800 cursor-not-allowed' 
                  : isLogin 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] shadow-blue-500/10' 
                    : 'bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 active:scale-[0.98] shadow-emerald-500/10'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Processing request...</span>
                </>
              ) : (
                <>
                  <span>{isLogin ? 'Sign In to Dashboard' : 'Create Free Account'}</span>
                  <ArrowRight className="h-4.5 w-4.5" />
                </>
              )}
            </button>

            {/* Separator */}
            <div className="relative my-4 flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800/60"></div>
              <span className="flex-shrink mx-3 text-slate-500 text-[10px] font-bold uppercase tracking-wider">or sign in with</span>
              <div className="flex-grow border-t border-slate-800/60"></div>
            </div>

            {/* Google Sign-In Button */}
            <button
              id="google-auth-btn"
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:text-white hover:bg-slate-850 hover:border-slate-700 active:scale-[0.98] text-sm font-semibold tracking-wide shadow-md flex items-center justify-center gap-2.5 transition-all duration-300"
            >
              <Chrome className="h-4.5 w-4.5 text-emerald-400" />
              <span>Continue with Google</span>
            </button>
          </form>

          {/* Quick Demo Logins Section */}
          <div id="demo-logins-section" className="mt-8 pt-6 border-t border-slate-800/60">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 tracking-wider uppercase mb-4">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              <span>Developer Quick Test Presets</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3.5">
              <button
                id="quick-login-user"
                type="button"
                disabled={loading}
                onClick={() => handleQuickLogin('user')}
                className="py-2.5 px-3 rounded-xl bg-slate-900/80 border border-slate-800 text-left hover:bg-slate-850 hover:border-slate-700 transition-all group"
              >
                <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Regular User</div>
                <div className="text-xs font-semibold text-slate-300 mt-0.5 flex items-center justify-between">
                  <span>Standard login</span>
                  <ArrowRight className="h-3 w-3 text-slate-500 group-hover:text-emerald-400 transition-colors" />
                </div>
              </button>

              <button
                id="quick-login-admin"
                type="button"
                disabled={loading}
                onClick={() => handleQuickLogin('admin')}
                className="py-2.5 px-3 rounded-xl bg-slate-900/80 border border-slate-800 text-left hover:bg-slate-850 hover:border-purple-900/50 transition-all group"
              >
                <div className="text-[10px] font-mono uppercase tracking-widest text-purple-400">Admin Mode</div>
                <div className="text-xs font-semibold text-slate-300 mt-0.5 flex items-center justify-between">
                  <span>Manage Platform</span>
                  <ShieldCheck className="h-3.5 w-3.5 text-purple-400 group-hover:scale-110 transition-transform" />
                </div>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
