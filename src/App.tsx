import React, { useState, useEffect } from 'react';
import { 
  auth, 
  db 
} from './lib/firebase';
import { 
  onAuthStateChanged, 
  signOut 
} from 'firebase/auth';
import { 
  doc, 
  onSnapshot, 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDoc 
} from 'firebase/firestore';
import { UserProfile, AppNotification } from './types';
import { getOrCreateUserProfile } from './lib/db';

// Modular Components
import Navbar from './components/Navbar';
import LoginSignUp from './components/LoginSignUp';
import Dashboard from './components/Dashboard';
import WatchEarn from './components/WatchEarn';
import Referral from './components/Referral';
import WalletWithdraw from './components/WalletWithdraw';
import Profile from './components/Profile';
import AdminPanel from './components/AdminPanel';
import NotificationsPanel from './components/NotificationsPanel';

import { 
  Loader2, 
  Tv, 
  ShieldAlert, 
  Compass, 
  Sparkles, 
  Flame, 
  CheckCircle,
  Clock,
  Heart,
  Sliders,
  BellRing,
  Wallet,
  User,
  Users,
  Coins,
  Bell,
  Sun,
  Moon,
  LogOut,
  Shield
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Coins },
    { id: 'watch', label: 'Watch & Earn', icon: Tv },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'referral', label: 'Referrals', icon: Users },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  // Notification center states
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Parse potential referral code from URL search query on load (e.g., ?ref=VEA1B2)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refCode = params.get('ref');
    if (refCode) {
      localStorage.setItem('pending_referral_code', refCode.trim().toUpperCase());
      // Clean up URL parameters for elegant display
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Check for local sandbox session on load
  useEffect(() => {
    const localSession = localStorage.getItem('local_auth_session');
    if (localSession && localStorage.getItem('is_local_sandbox') === 'true') {
      const parsed = JSON.parse(localSession);
      setUser({
        uid: parsed.uid,
        email: parsed.email,
        displayName: parsed.displayName,
        emailVerified: true,
        isAnonymous: false,
        metadata: {},
        providerData: [],
        refreshToken: '',
        tenantId: null,
        delete: async () => {},
        getIdToken: async () => '',
        getIdTokenResult: async () => ({} as any),
        reload: async () => {},
        toJSON: () => ({})
      } as any);
    }
  }, []);

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      // Only set user from Firebase Auth if we are NOT in local sandbox mode
      if (localStorage.getItem('is_local_sandbox') !== 'true') {
        setUser(currentUser);
        if (!currentUser) {
          setUserProfile(null);
          setLoading(false);
        }
      }
    });
    return unsubscribe;
  }, []);

  // Sync User Profile Real-time from Firestore or Local Storage
  useEffect(() => {
    if (!user) return;

    if (localStorage.getItem('is_local_sandbox') === 'true') {
      const syncLocalProfile = () => {
        const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
        const profile = localUsers[user.uid];
        if (profile) {
          const wrapDate = (val: any): any => {
            if (!val) return val;
            if (typeof val.toDate === 'function') return val;
            if (typeof val === 'object' && val.seconds !== undefined) {
              return { seconds: val.seconds, nanoseconds: val.nanoseconds || 0, toDate: () => new Date(val.seconds * 1000) };
            }
            const d = new Date(val);
            return { seconds: Math.floor(d.getTime() / 1000), nanoseconds: 0, toDate: () => d };
          };
          setUserProfile({
            ...profile,
            createdAt: wrapDate(profile.createdAt),
            lastCheckIn: profile.lastCheckIn ? wrapDate(profile.lastCheckIn) : undefined,
            lastSpin: profile.lastSpin ? wrapDate(profile.lastSpin) : undefined,
          });
        }
        setLoading(false);
      };

      // Initial load
      syncLocalProfile();

      // Listen for custom dispatch events
      window.addEventListener('local-profile-updated', syncLocalProfile);
      return () => window.removeEventListener('local-profile-updated', syncLocalProfile);
    } else {
      // Check if profile exists, otherwise create it (fallback)
      async function ensureProfile() {
        try {
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          
          if (!docSnap.exists()) {
            const pendingRef = localStorage.getItem('pending_referral_code') || undefined;
            const profile = await getOrCreateUserProfile(user.uid, user.email || '', user.displayName || '', pendingRef);
            setUserProfile(profile);
            if (pendingRef) localStorage.removeItem('pending_referral_code');
          }
        } catch (err) {
          console.error("Error ensuring profile", err);
        }
      }
      
      ensureProfile();

      // Listen to profile real-time changes
      const unsub = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserProfile({
            uid: docSnap.id,
            email: data.email || '',
            displayName: data.displayName || '',
            createdAt: data.createdAt,
            walletBalance: data.walletBalance ?? 0,
            todayEarnings: data.todayEarnings ?? 0,
            totalEarnings: data.totalEarnings ?? 0,
            totalReferrals: data.totalReferrals ?? 0,
            referralCode: data.referralCode || '',
            referredBy: data.referredBy,
            referralEarnings: data.referralEarnings ?? 0,
            totalWithdrawn: data.totalWithdrawn ?? 0,
            pendingWithdrawal: data.pendingWithdrawal ?? 0,
            isAdmin: data.isAdmin ?? false,
            lastCheckIn: data.lastCheckIn,
            streak: data.streak ?? 0,
            lastSpin: data.lastSpin,
            claimedStreak7: data.claimedStreak7 ?? false,
            claimedStreak30: data.claimedStreak30 ?? false,
            unlockedBadges: data.unlockedBadges ?? [],
          });
        }
        setLoading(false);
      }, (err) => {
        console.error("Firestore sync error:", err);
        setLoading(false);
      });

      return unsub;
    }
  }, [user]);

  // Sync Notifications real-time
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    if (localStorage.getItem('is_local_sandbox') === 'true') {
      const syncLocalNotifications = () => {
        const rawNotifs = JSON.parse(localStorage.getItem('local_notifications') || '[]');
        const wrapDate = (val: any): any => {
          if (!val) return val;
          if (typeof val.toDate === 'function') return val;
          if (typeof val === 'object' && val.seconds !== undefined) {
            return { seconds: val.seconds, nanoseconds: val.nanoseconds || 0, toDate: () => new Date(val.seconds * 1000) };
          }
          const d = new Date(val);
          return { seconds: Math.floor(d.getTime() / 1000), nanoseconds: 0, toDate: () => d };
        };
        const userNotifs = rawNotifs
          .filter((n: any) => n.userId === user.uid || n.userId === 'all')
          .map((n: any) => ({
            ...n,
            createdAt: wrapDate(n.createdAt)
          }))
          .sort((a: any, b: any) => {
            const aTime = a.createdAt?.seconds || 0;
            const bTime = b.createdAt?.seconds || 0;
            return bTime - aTime;
          });
        setNotifications(userNotifs);
        setUnreadCount(userNotifs.filter((n: any) => !n.read).length);
      };

      syncLocalNotifications();

      window.addEventListener('local-notifications-updated', syncLocalNotifications);
      return () => window.removeEventListener('local-notifications-updated', syncLocalNotifications);
    } else {
      const q = query(
        collection(db, 'notifications'),
        where('userId', 'in', [user.uid, 'all']),
        orderBy('createdAt', 'desc'),
        limit(25)
      );

      const unsub = onSnapshot(q, (snap) => {
        const notifsList = snap.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification));
        setNotifications(notifsList);
        setUnreadCount(notifsList.filter(n => !n.read).length);
      }, (err) => {
        console.error("Notifications listener error", err);
      });

      return unsub;
    }
  }, [user]);

  // Apply dark/light class on body element
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const handleLogout = async () => {
    try {
      if (localStorage.getItem('is_local_sandbox') === 'true') {
        localStorage.removeItem('is_local_sandbox');
        localStorage.removeItem('local_auth_session');
      } else {
        await signOut(auth);
      }
      setUser(null);
      setUserProfile(null);
      setActiveTab('dashboard');
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const handleAuthSuccess = (profile: UserProfile) => {
    if (localStorage.getItem('is_local_sandbox') === 'true') {
      setUser({
        uid: profile.uid,
        email: profile.email,
        displayName: profile.displayName,
        emailVerified: true,
        isAnonymous: false,
        metadata: {},
        providerData: [],
        refreshToken: '',
        tenantId: null,
        delete: async () => {},
        getIdToken: async () => '',
        getIdTokenResult: async () => ({} as any),
        reload: async () => {},
        toJSON: () => ({})
      } as any);
    }
    setUserProfile(profile);
  };

  // Render Loader spinner
  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 text-slate-900 space-y-4">
        <div className="relative">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
          <Tv className="h-5 w-5 text-emerald-500 absolute top-3.5 left-3.5" />
        </div>
        <div className="text-center space-y-1">
          <h3 className="font-display font-bold tracking-wide">Video Earn Engine</h3>
          <p className="text-xs text-slate-500 font-mono animate-pulse">Initializing cloud-secured database channels...</p>
        </div>
      </div>
    );
  }

  // Auth Screen
  if (!user || !userProfile) {
    return <LoginSignUp onAuthSuccess={handleAuthSuccess} darkMode={darkMode} />;
  }

  return (
    <div className={`min-h-screen flex transition-colors duration-300 ${
      darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      
      {/* LEFT SIDEBAR FOR DESKTOP */}
      {userProfile && (
        <nav className={`hidden md:flex w-64 flex-col p-6 shrink-0 border-r transition-all duration-300 ${
          darkMode 
            ? 'bg-slate-900 border-slate-800/80 text-white' 
            : 'bg-blue-900 border-blue-800/80 text-white'
        }`}>
          {/* Logo */}
          <div 
            id="sidebar-logo"
            onClick={() => setActiveTab('dashboard')} 
            className="flex items-center gap-3 mb-10 cursor-pointer group"
          >
            <div className="w-10 h-10 bg-emerald-400 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-400/20 transition-transform group-hover:scale-105">
              <Tv className="w-6 h-6 text-blue-900" />
            </div>
            <span className="text-xl font-display font-bold tracking-tight text-white">VideoEarn</span>
          </div>
          
          {/* Menu Items */}
          <div id="sidebar-menu-items" className="space-y-1.5 flex-1">
            {sidebarItems.map(item => {
              const isActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  id={`sidebar-item-${item.id}`}
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-xs font-semibold tracking-wide transition-all ${
                    isActive
                      ? darkMode 
                        ? 'bg-slate-850 border-slate-700/60 text-emerald-400'
                        : 'bg-blue-800/50 border-blue-700/50 text-emerald-400'
                      : 'border-transparent text-slate-300 hover:bg-blue-800/30 hover:text-white'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Goal progress card */}
          <div id="sidebar-weekly-goal" className="mt-auto p-4 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/10">
            <p className="text-[10px] text-blue-200 uppercase tracking-widest font-bold mb-2">Weekly Goal</p>
            <div className="h-2 bg-blue-900/50 rounded-full mb-3 overflow-hidden">
              <div 
                className="h-full bg-emerald-400 rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, (userProfile.walletBalance / 1000) * 100)}%` }}
              />
            </div>
            <p className="text-sm font-semibold text-white">
              ₹{userProfile.walletBalance.toLocaleString('en-IN', { maximumFractionDigits: 0 })} 
              <span className="text-blue-300 text-xs"> / ₹1000</span>
            </p>
          </div>
        </nav>
      )}

      {/* RIGHT CONTENT STAGE COLUMN */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden relative">
        
        {/* Background ambient patterns */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[10%] left-[-10%] w-[35%] h-[35%] rounded-full bg-blue-600/5 dark:bg-blue-600/10 blur-[100px]" />
          <div className="absolute bottom-[15%] right-[-10%] w-[35%] h-[35%] rounded-full bg-emerald-500/5 dark:bg-emerald-500/10 blur-[100px]" />
        </div>

        {/* TOP NAVBAR FOR MOBILE & TABLETS */}
        <Navbar
          userProfile={userProfile}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onLogout={handleLogout}
          onOpenNotifications={() => setIsNotifOpen(true)}
          unreadCount={unreadCount}
        />

        {/* HEADER FOR DESKTOP */}
        {userProfile && (
          <header id="desktop-header-bar" className={`hidden md:flex h-20 border-b px-8 items-center justify-between shrink-0 relative z-10 ${
            darkMode 
              ? 'bg-slate-900/40 border-slate-800/80 backdrop-blur-md' 
              : 'bg-white border-slate-200'
          }`}>
            <div>
              <h1 className={`text-xl font-display font-extrabold ${darkMode ? 'text-white' : 'text-slate-800'}`}>
                Namaste, {userProfile.displayName}! 👋
              </h1>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Ready to earn some extra rewards today?
              </p>
            </div>

            <div className="flex items-center gap-5">
              {/* Wallet Quick Balance badge */}
              <div 
                id="desktop-header-wallet"
                onClick={() => setActiveTab('wallet')}
                className={`flex items-center space-x-2 py-1.5 px-3 rounded-full cursor-pointer transition-all duration-200 border ${
                  darkMode 
                    ? 'bg-slate-800/40 border-slate-700/60 text-emerald-400 hover:bg-slate-800/80' 
                    : 'bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100/60'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Balance:</span>
                <span className="font-mono font-bold text-xs">₹{userProfile.walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>

              {/* Notifications bell */}
              <button
                id="desktop-notifications-bell"
                onClick={() => setIsNotifOpen(true)}
                className={`relative p-2 rounded-xl transition-colors ${
                  darkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-blue-600'
                }`}
                aria-label="Open notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-red-500 border border-white dark:border-slate-950 animate-pulse"></span>
                )}
              </button>

              {/* User badge */}
              <div className="flex items-center gap-3 pl-5 border-l border-slate-200 dark:border-slate-800">
                <div className="text-right">
                  <p className={`text-xs font-bold leading-none ${darkMode ? 'text-white' : 'text-slate-800'}`}>{userProfile.displayName}</p>
                  <p className="text-[10px] text-emerald-500 dark:text-emerald-400 font-bold uppercase tracking-wider mt-1">
                    {userProfile.isAdmin ? 'System Admin' : 'Platinum Member'}
                  </p>
                </div>
                <div 
                  id="desktop-user-avatar"
                  onClick={() => setActiveTab('profile')}
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border cursor-pointer transition-transform hover:scale-105 ${
                    darkMode ? 'bg-blue-950 border-blue-900 text-blue-300' : 'bg-blue-100 border-blue-200 text-blue-800'
                  }`}
                >
                  {userProfile.displayName ? userProfile.displayName.charAt(0).toUpperCase() : 'U'}
                </div>
              </div>

              {/* Desktop Signout button */}
              <button
                id="desktop-logout-btn"
                onClick={handleLogout}
                className={`p-2 rounded-xl transition-all ${
                  darkMode ? 'text-rose-400 hover:bg-rose-950/20' : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                }`}
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </header>
        )}

        {/* PRIMARY MAIN LAYOUT STAGE */}
        <main className={`flex-1 p-4 sm:p-8 relative z-10 w-full mx-auto pb-24 ${userProfile ? 'pt-24 md:pt-8' : ''}`}>
          <div id="main-content-stage" className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <Dashboard 
                userProfile={userProfile} 
                setUserProfile={setUserProfile} 
                setActiveTab={setActiveTab} 
                darkMode={darkMode} 
              />
            )}

            {activeTab === 'watch' && (
              <WatchEarn 
                userProfile={userProfile} 
                setUserProfile={setUserProfile} 
                darkMode={darkMode} 
              />
            )}

            {activeTab === 'wallet' && (
              <WalletWithdraw 
                userProfile={userProfile} 
                setUserProfile={setUserProfile} 
                darkMode={darkMode} 
              />
            )}

            {activeTab === 'referral' && (
              <Referral 
                userProfile={userProfile} 
                darkMode={darkMode} 
              />
            )}

            {activeTab === 'profile' && (
              <Profile 
                userProfile={userProfile} 
                setUserProfile={setUserProfile} 
                onLogout={handleLogout} 
                darkMode={darkMode} 
                onEnterAdmin={() => setActiveTab('admin')}
              />
            )}

            {activeTab === 'admin' && userProfile.isAdmin && (
              <AdminPanel 
                darkMode={darkMode} 
                onBack={() => setActiveTab('profile')}
              />
            )}
          </div>
        </main>

        {/* BOTTOM ACTIVITY/FOOTER BAR FOR DESKTOP */}
        {userProfile && (
          <footer id="desktop-footer-bar" className={`hidden md:flex h-12 border-t px-8 items-center justify-between text-[11px] font-semibold shrink-0 relative z-10 ${
            darkMode ? 'bg-slate-900/20 border-slate-800/60 text-slate-400' : 'bg-white border-slate-100 text-slate-500'
          }`}>
            <div className="flex gap-6">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> 
                Live: 1,420 Users Earning
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span> 
                Last Withdrawal: ₹800 by Anita K.
              </span>
            </div>
            <div className="flex gap-4">
              <span className="hover:text-blue-500 cursor-pointer transition-colors">Terms</span>
              <span className="hover:text-blue-500 cursor-pointer transition-colors">Support</span>
              <span className="hover:text-blue-500 cursor-pointer transition-colors">FAQ</span>
            </div>
          </footer>
        )}
      </div>

      {/* Right Notifications drawer */}
      <NotificationsPanel
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        notifications={notifications}
        setNotifications={setNotifications}
        uid={userProfile.uid}
        darkMode={darkMode}
      />

      {/* Bottom Floating Navigation for Mobile screens */}
      <nav id="mobile-bottom-nav" className={`fixed bottom-0 left-0 right-0 z-40 md:hidden border-t backdrop-blur-md flex items-center justify-around h-14 ${
        darkMode 
          ? 'bg-slate-900/95 border-slate-800 text-slate-400' 
          : 'bg-white/95 border-slate-200 text-slate-500'
      }`}>
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center w-12 h-full transition-colors ${
            activeTab === 'dashboard' ? 'text-blue-500' : ''
          }`}
        >
          <Compass className="h-5 w-5" />
          <span className="text-[9px] font-bold mt-0.5">Home</span>
        </button>

        <button
          onClick={() => setActiveTab('watch')}
          className={`flex flex-col items-center justify-center w-12 h-full transition-colors ${
            activeTab === 'watch' ? 'text-blue-500' : ''
          }`}
        >
          <Tv className="h-5 w-5" />
          <span className="text-[9px] font-bold mt-0.5">Watch</span>
        </button>

        <button
          onClick={() => setActiveTab('wallet')}
          className={`flex flex-col items-center justify-center w-12 h-full transition-colors ${
            activeTab === 'wallet' ? 'text-blue-500' : ''
          }`}
        >
          <Wallet className="h-5 w-5" />
          <span className="text-[9px] font-bold mt-0.5">Wallet</span>
        </button>

        <button
          onClick={() => setActiveTab('referral')}
          className={`flex flex-col items-center justify-center w-12 h-full transition-colors ${
            activeTab === 'referral' ? 'text-blue-500' : ''
          }`}
        >
          <Flame className="h-5 w-5" />
          <span className="text-[9px] font-bold mt-0.5">Invite</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center justify-center w-12 h-full transition-colors ${
            activeTab === 'profile' ? 'text-blue-500' : ''
          }`}
        >
          <User className="h-5 w-5" />
          <span className="text-[9px] font-bold mt-0.5">Profile</span>
        </button>
      </nav>

    </div>
  );
}
