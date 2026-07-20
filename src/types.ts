export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  createdAt: any; // Firestore Timestamp
  walletBalance: number;
  todayEarnings: number;
  totalEarnings: number;
  totalReferrals: number;
  referralCode: string;
  referredBy?: string;
  referralEarnings: number;
  totalWithdrawn: number;
  pendingWithdrawal: number;
  isAdmin: boolean;
  lastCheckIn?: any; // Firestore Timestamp
  streak: number;
  lastSpin?: any; // Firestore Timestamp for Spin & Win
  claimedStreak7?: boolean; // Claimed 7-day streak reward
  claimedStreak30?: boolean; // Claimed 30-day streak reward
  unlockedBadges?: string[]; // E.g., ['bronze', 'silver', 'gold', 'diamond']
}

export interface Video {
  id: string;
  title: string;
  videoUrl: string; // Embed or video source
  duration: number; // in seconds
  reward: number; // in INR (₹)
  thumbnail: string;
  views: number;
  category?: string;
  description?: string;
}

export interface WatchedVideo {
  id: string;
  userId: string;
  videoId: string;
  watchedAt: any;
  reward: number;
}

export interface Withdrawal {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  type: 'upi' | 'bank';
  details: {
    fullName: string;
    upiId?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  resolvedAt?: any;
  feePaidTxnId?: string; // Storing PhonePe/UPI Transaction ID (UTR)
}

export interface Referral {
  id: string;
  referrerId: string;
  referredId: string;
  referredEmail: string;
  referredName: string;
  reward: number;
  createdAt: any;
}

export interface AppNotification {
  id: string;
  userId: string; // 'all' or specific uid
  title: string;
  message: string;
  read: boolean;
  createdAt: any;
}

export interface SystemSettings {
  dailyRewardAmount: number;
  referralRewardAmount: number;
  minWithdrawalAmount: number;
  withdrawalEnabled: boolean;
  adminUpiId?: string;
  paymentInstructions?: string;
  requireWithdrawalFee?: boolean;
  withdrawalFeeAmount?: number;
  withdrawalFeeUpiId?: string;
  withdrawalFeeInstructions?: string;
}
