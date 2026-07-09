import React, { useEffect } from 'react';
import { AppNotification } from '../types';
import { markNotificationsAsRead } from '../lib/db';
import { 
  X, 
  Bell, 
  Trash2, 
  Calendar, 
  Mail, 
  Award, 
  Wallet, 
  Coins, 
  CheckCircle,
  Gift,
  BellRing
} from 'lucide-react';

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  setNotifications: React.Dispatch<React.SetStateAction<AppNotification[]>>;
  uid: string;
  darkMode: boolean;
}

export default function NotificationsPanel({
  isOpen,
  onClose,
  notifications,
  setNotifications,
  uid,
  darkMode
}: NotificationsPanelProps) {
  
  // Mark all unread as read when panel is opened
  useEffect(() => {
    if (isOpen && notifications.length > 0) {
      const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
      if (unreadIds.length > 0) {
        markNotificationsAsRead(unreadIds);
        setNotifications(prev => prev.map(n => unreadIds.includes(n.id) ? { ...n, read: true } : n));
      }
    }
  }, [isOpen, notifications.length]);

  if (!isOpen) return null;

  const getNotifIcon = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes('reward') || t.includes('earned')) return <Award className="h-5 w-5 text-emerald-400" />;
    if (t.includes('welcome')) return <Gift className="h-5 w-5 text-blue-400 animate-pulse" />;
    if (t.includes('withdrawal') || t.includes('withdrawn')) return <Wallet className="h-5 w-5 text-orange-400" />;
    if (t.includes('referral') || t.includes('bonus')) return <Gift className="h-5 w-5 text-yellow-400" />;
    return <BellRing className="h-5 w-5 text-slate-400" />;
  };

  return (
    <div id="notifications-overlay" className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      {/* Click outside to close */}
      <div className="absolute inset-0 cursor-default" onClick={onClose}></div>

      {/* Slide pane */}
      <div className={`relative w-full max-w-md h-full shadow-2xl flex flex-col border-l transition-transform duration-300 ${
        darkMode 
          ? 'glass-dark bg-slate-900/95 border-slate-800' 
          : 'glass-light bg-white/95 border-blue-100'
      }`}>
        {/* Panel Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Bell className="h-5 w-5 text-blue-500" />
            <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
              Notification Center ({notifications.length})
            </h3>
          </div>
          
          <button
            id="close-notifications-btn"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Panel List container */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {notifications.length === 0 ? (
            <div className="py-24 text-center">
              <Bell className="h-10 w-10 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">No notifications yet.</p>
            </div>
          ) : (
            notifications.map((n) => {
              let timeLabel = 'Recent';
              if (n.createdAt) {
                const date = typeof n.createdAt.toDate === 'function' ? n.createdAt.toDate() : new Date(n.createdAt);
                timeLabel = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + ' - ' + date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
              }
              return (
                <div
                  id={`notif-card-${n.id}`}
                  key={n.id}
                  className={`p-4 rounded-2xl border transition-all duration-200 flex items-start gap-3.5 relative overflow-hidden ${
                    !n.read
                      ? darkMode
                        ? 'bg-blue-600/5 border-blue-500/25'
                        : 'bg-blue-50/40 border-blue-200/50'
                      : darkMode
                        ? 'bg-slate-950/40 border-slate-800/60'
                        : 'bg-slate-50 border-slate-200/50'
                  }`}
                >
                  {/* Unread indicator badge dot */}
                  {!n.read && (
                    <span className="absolute top-4 right-4 h-2 w-2 rounded-full bg-blue-500"></span>
                  )}

                  {/* Icon */}
                  <div className="h-9 w-9 rounded-xl bg-slate-900 flex items-center justify-center shrink-0 border border-slate-800">
                    {getNotifIcon(n.title)}
                  </div>

                  {/* Content */}
                  <div className="space-y-1.5 flex-1">
                    <h4 className={`text-xs sm:text-sm font-semibold text-slate-900 dark:text-white`}>
                      {n.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal">
                      {n.message}
                    </p>
                    <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> {timeLabel}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
