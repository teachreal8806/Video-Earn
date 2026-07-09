import React, { useState, useEffect } from 'react';
import { 
  Tv, 
  Wallet, 
  Users, 
  User, 
  Bell, 
  LogOut, 
  Sun, 
  Moon, 
  Shield,
  Coins
} from 'lucide-react';
import { UserProfile, AppNotification } from '../types';
import { getNotifications, markNotificationsAsRead } from '../lib/db';

interface NavbarProps {
  userProfile: UserProfile | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  onLogout: () => void;
  onOpenNotifications: () => void;
  unreadCount: number;
}

export default function Navbar({
  userProfile,
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  onLogout,
  onOpenNotifications,
  unreadCount
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Coins },
    { id: 'watch', label: 'Watch & Earn', icon: Tv },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'referral', label: 'Referrals', icon: Users },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <header 
      id="main-navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 md:hidden ${
        scrolled 
          ? darkMode 
            ? 'bg-slate-900/90 border-b border-slate-800/80 shadow-lg backdrop-blur-md' 
            : 'bg-white/90 border-b border-blue-100/80 shadow-sm backdrop-blur-md'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Logo */}
          <div 
            id="logo-container"
            onClick={() => setActiveTab('dashboard')} 
            className="flex items-center space-x-2.5 cursor-pointer group"
          >
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 via-emerald-500 to-green-500 p-0.5 shadow-md flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              <div className="h-full w-full rounded-[10px] bg-slate-900 flex items-center justify-center">
                <Tv className="h-5 w-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <span className="text-xl font-display font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-emerald-500 dark:from-blue-400 dark:to-emerald-400">
                Video <span className="text-emerald-500 dark:text-emerald-400">Earn</span>
              </span>
              <span className="hidden sm:block text-[10px] font-mono tracking-widest text-slate-400 dark:text-slate-500 uppercase leading-none mt-0.5">
                Indian Rupees Version
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          {userProfile && (
            <nav id="desktop-nav" className="hidden md:flex space-x-1 lg:space-x-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    id={`nav-item-${item.id}`}
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-sm font-medium tracking-wide transition-all duration-200 ${
                      isActive 
                        ? 'bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow-md shadow-blue-500/10 scale-[1.02]' 
                        : darkMode 
                          ? 'text-slate-300 hover:bg-slate-800/60 hover:text-white' 
                          : 'text-slate-600 hover:bg-blue-50 hover:text-blue-600'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right Actions */}
          <div id="nav-actions" className="flex items-center space-x-3">
            {/* Wallet Balance Display */}
            {userProfile && (
              <div 
                id="nav-wallet-balance"
                onClick={() => setActiveTab('wallet')}
                className={`hidden xs:flex items-center space-x-2 py-1.5 px-3 rounded-full cursor-pointer transition-all duration-200 border ${
                  darkMode 
                    ? 'bg-slate-800/40 border-slate-700/60 text-emerald-400 hover:bg-slate-800/80' 
                    : 'bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100/60'
                }`}
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Balance:</span>
                <span className="font-mono font-bold">₹{userProfile.walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            )}

            {/* Notification bell */}
            {userProfile && (
              <button
                id="notification-bell-btn"
                onClick={onOpenNotifications}
                className={`relative p-2.5 rounded-xl transition-all duration-200 ${
                  darkMode 
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-white' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center animate-bounce">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* Direct Admin Panel Shortcut Link */}
            {userProfile && userProfile.isAdmin && (
              <button
                id="direct-admin-link-btn"
                onClick={() => setActiveTab('admin')}
                className={`p-2.5 rounded-xl transition-all duration-200 flex items-center justify-center border ${
                  activeTab === 'admin'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-transparent shadow-md'
                    : darkMode
                      ? 'border-purple-900/40 text-purple-400 hover:bg-purple-950/20 hover:text-purple-300'
                      : 'border-purple-200 text-purple-600 hover:bg-purple-50 hover:text-purple-700'
                }`}
                title="Admin Panel"
              >
                <Shield className="h-5 w-5" />
              </button>
            )}

            {/* Dark/Light mode toggle */}
            <button
              id="theme-toggle-btn"
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2.5 rounded-xl transition-all duration-200 ${
                darkMode 
                  ? 'text-yellow-400 hover:bg-slate-800 hover:text-yellow-300' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* Sign Out Button */}
            {userProfile && (
              <button
                id="sign-out-btn"
                onClick={onLogout}
                className={`hidden sm:flex items-center space-x-1 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  darkMode 
                    ? 'text-rose-400 hover:bg-rose-950/20 hover:text-rose-300' 
                    : 'text-slate-600 hover:bg-rose-50 hover:text-rose-600'
                }`}
              >
                <LogOut className="h-4.5 w-4.5" />
                <span>Logout</span>
              </button>
            )}
          </div>

        </div>
      </div>
    </header>
  );
}
