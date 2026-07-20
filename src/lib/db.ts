import { 
  db,
  firebaseConfig
} from './firebase';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  getDocs, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  increment, 
  serverTimestamp,
  deleteDoc,
  Timestamp,
  runTransaction,
  limit
} from 'firebase/firestore';
import { UserProfile, Video, Withdrawal, Referral, AppNotification, WatchedVideo, SystemSettings } from '../types';

// Helper to check if the app is currently running in local fallback sandbox mode
export function isLocalSandbox(): boolean {
  return localStorage.getItem('is_local_sandbox') === 'true';
}

// Dispatch custom events to keep the App.tsx reactive inside the single browser page
function dispatchProfileUpdate() {
  window.dispatchEvent(new Event('local-profile-updated'));
}

function dispatchNotificationsUpdate() {
  window.dispatchEvent(new Event('local-notifications-updated'));
}

// Ensure dates serialized in localStorage are restored with the Firestore Timestamp `.toDate()` method
function wrapDate(val: any): any {
  if (!val) return val;
  if (typeof val.toDate === 'function') return val;
  
  if (typeof val === 'object' && val.seconds !== undefined) {
    return {
      seconds: val.seconds,
      nanoseconds: val.nanoseconds || 0,
      toDate: () => new Date(val.seconds * 1000)
    };
  }
  
  const d = new Date(val);
  if (!isNaN(d.getTime())) {
    return {
      seconds: Math.floor(d.getTime() / 1000),
      nanoseconds: 0,
      toDate: () => d
    };
  }
  
  return val;
}

function formatLocalProfile(p: any): UserProfile {
  if (!p) return p;
  return {
    ...p,
    createdAt: wrapDate(p.createdAt),
    lastCheckIn: p.lastCheckIn ? wrapDate(p.lastCheckIn) : undefined
  };
}

function formatLocalNotification(n: any): AppNotification {
  if (!n) return n;
  return {
    ...n,
    createdAt: wrapDate(n.createdAt)
  };
}

function formatLocalWatchedVideo(w: any): any {
  if (!w) return w;
  return {
    ...w,
    watchedAt: wrapDate(w.watchedAt)
  };
}

function formatLocalWithdrawal(w: any): Withdrawal {
  if (!w) return w;
  return {
    ...w,
    createdAt: wrapDate(w.createdAt),
    resolvedAt: w.resolvedAt ? wrapDate(w.resolvedAt) : undefined
  } as any;
}

function formatLocalReferral(r: any): Referral {
  if (!r) return r;
  return {
    ...r,
    createdAt: wrapDate(r.createdAt)
  };
}

// Create or get user profile
export async function getOrCreateUserProfile(uid: string, email: string, displayName: string, referralCodeEntered?: string): Promise<UserProfile> {
  const settings = await getSystemSettings();
  const refReward = settings.referralRewardAmount ?? 50.00;

  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    if (localUsers[uid]) {
      return formatLocalProfile(localUsers[uid]);
    }

    // Create new profile locally
    const ownReferralCode = 'VE' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const isDefaultAdmin = email.toLowerCase() === 'techreal8806@gmail.com';

    const newProfile: UserProfile = {
      uid,
      email,
      displayName: displayName || email.split('@')[0],
      createdAt: Timestamp.now(),
      walletBalance: 0,
      todayEarnings: 0,
      totalEarnings: 0,
      totalReferrals: 0,
      referralCode: ownReferralCode,
      referralEarnings: 0,
      totalWithdrawn: 0,
      pendingWithdrawal: 0,
      isAdmin: isDefaultAdmin,
      streak: 0,
    };

    // Process referral code locally if any
    if (referralCodeEntered) {
      const refCodeClean = referralCodeEntered.trim().toUpperCase();
      const referrerId = Object.keys(localUsers).find(k => localUsers[k].referralCode === refCodeClean);
      
      if (referrerId && referrerId !== uid) {
        newProfile.referredBy = refCodeClean;
        // Give new user ₹25 signup bonus for using referral code
        newProfile.walletBalance = 25.00;
        newProfile.totalEarnings = 25.00;

        // Reward referrer with dynamic amount and increment referral counts
        const referrer = localUsers[referrerId];
        referrer.walletBalance = (referrer.walletBalance || 0) + refReward;
        referrer.totalEarnings = (referrer.totalEarnings || 0) + refReward;
        referrer.referralEarnings = (referrer.referralEarnings || 0) + refReward;
        referrer.totalReferrals = (referrer.totalReferrals || 0) + 1;
        localUsers[referrerId] = referrer;

        // Record the referral relationship
        const referrals = JSON.parse(localStorage.getItem('local_referrals') || '[]');
        referrals.push({
          id: 'ref_' + Math.random().toString(36).substring(2, 10),
          referrerId,
          referredId: uid,
          referredEmail: email,
          referredName: newProfile.displayName,
          reward: refReward,
          createdAt: Timestamp.now()
        });
        localStorage.setItem('local_referrals', JSON.stringify(referrals));

        // Notify referrer
        const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
        notifications.push({
          id: 'notif_' + Math.random().toString(36).substring(2, 10),
          userId: referrerId,
          title: 'Referral Bonus! 🎁',
          message: `${newProfile.displayName} joined using your code. You earned ₹${refReward.toFixed(2)}!`,
          read: false,
          createdAt: Timestamp.now()
        });
        localStorage.setItem('local_notifications', JSON.stringify(notifications));
      }
    }

    localUsers[uid] = newProfile;
    localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));

    // Send welcome notification
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      title: 'Welcome to Video Earn! 💸',
      message: 'Start watching videos, check-in daily, and invite friends to earn real money in ₹!',
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    dispatchProfileUpdate();
    dispatchNotificationsUpdate();
    return formatLocalProfile(newProfile);
  }

  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    const data = userSnap.data();
    return {
      uid,
      email: data.email || email,
      displayName: data.displayName || displayName,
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
    };
  }

  // Create new profile
  const ownReferralCode = 'VE' + Math.random().toString(36).substring(2, 8).toUpperCase();
  const isDefaultAdmin = email.toLowerCase() === 'techreal8806@gmail.com';

  const newProfile: UserProfile = {
    uid,
    email,
    displayName: displayName || email.split('@')[0],
    createdAt: Timestamp.now(),
    walletBalance: 0,
    todayEarnings: 0,
    totalEarnings: 0,
    totalReferrals: 0,
    referralCode: ownReferralCode,
    referralEarnings: 0,
    totalWithdrawn: 0,
    pendingWithdrawal: 0,
    isAdmin: isDefaultAdmin,
    streak: 0,
  };

  // Process referral code if any
  if (referralCodeEntered) {
    const referralQuery = query(collection(db, 'users'), where('referralCode', '==', referralCodeEntered.trim().toUpperCase()));
    const referralSnap = await getDocs(referralQuery);
    
    if (!referralSnap.empty) {
      const referrerDoc = referralSnap.docs[0];
      const referrerData = referrerDoc.data();
      const referrerId = referrerDoc.id;

      if (referrerId !== uid) {
        newProfile.referredBy = referralCodeEntered.trim().toUpperCase();
        // Give new user ₹25 signup bonus for using referral code
        newProfile.walletBalance = 25.00;
        newProfile.totalEarnings = 25.00;

        // Reward referrer with dynamic amount and increment referral counts
        await updateDoc(doc(db, 'users', referrerId), {
          walletBalance: increment(refReward),
          totalEarnings: increment(refReward),
          referralEarnings: increment(refReward),
          totalReferrals: increment(1)
        });

        // Record the referral relationship
        await addDoc(collection(db, 'referrals'), {
          referrerId,
          referredId: uid,
          referredEmail: email,
          referredName: newProfile.displayName,
          reward: refReward,
          createdAt: Timestamp.now()
        });

        // Notify referrer
        await addDoc(collection(db, 'notifications'), {
          userId: referrerId,
          title: 'Referral Bonus! 🎁',
          message: `${newProfile.displayName} joined using your code. You earned ₹${refReward.toFixed(2)}!`,
          read: false,
          createdAt: Timestamp.now()
        });
      }
    }
  }

  await setDoc(userRef, newProfile);
  
  // Send welcome notification
  await addDoc(collection(db, 'notifications'), {
    userId: uid,
    title: 'Welcome to Video Earn! 💸',
    message: 'Start watching videos, check-in daily, and invite friends to earn real money in ₹!',
    read: false,
    createdAt: Timestamp.now()
  });

  return newProfile;
}

// Check-in Daily
export async function claimDailyCheckIn(uid: string): Promise<{ success: boolean; reward: number; streak: number; message: string }> {
  const settings = await getSystemSettings();
  const rewardAmount = settings.dailyRewardAmount ?? 50.00;

  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    const user = localUsers[uid];
    if (!user) {
      return { success: false, reward: 0, streak: 0, message: "User profile not found." };
    }

    const rewardAmount = 10.00; // Daily reward amount: ₹10
    const now = new Date();
    let lastCheckInDate: Date | null = null;

    if (user.lastCheckIn) {
      const lastCheckInRaw = user.lastCheckIn;
      if (lastCheckInRaw && lastCheckInRaw.seconds) {
        lastCheckInDate = new Date(lastCheckInRaw.seconds * 1000);
      } else if (lastCheckInRaw) {
        lastCheckInDate = new Date(lastCheckInRaw);
      }
    }

    if (lastCheckInDate) {
      const isSameDay = lastCheckInDate.getDate() === now.getDate() &&
                        lastCheckInDate.getMonth() === now.getMonth() &&
                        lastCheckInDate.getFullYear() === now.getFullYear();

      if (isSameDay) {
        return { success: false, reward: 0, streak: user.streak || 0, message: "You have already claimed today's reward!" };
      }

      // Calculate streak
      let newStreak = user.streak || 0;
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const wasYesterday = lastCheckInDate.getDate() === yesterday.getDate() &&
                           lastCheckInDate.getMonth() === yesterday.getMonth() &&
                           lastCheckInDate.getFullYear() === yesterday.getFullYear();
      
      if (wasYesterday) {
        newStreak += 1;
      } else {
        newStreak = 1; // Streak broken, reset
      }
      
      user.streak = newStreak;
    } else {
      user.streak = 1; // First check-in
    }

    user.walletBalance = (user.walletBalance || 0) + rewardAmount;
    user.totalEarnings = (user.totalEarnings || 0) + rewardAmount;
    user.todayEarnings = (user.todayEarnings || 0) + rewardAmount;
    user.lastCheckIn = Timestamp.now();

    localUsers[uid] = user;
    localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));

    // Notification
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      title: 'Daily Check-in Reward 📅',
      message: `You earned ₹${rewardAmount.toFixed(2)} from Daily Check-In! Keep up the streak!`,
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    dispatchProfileUpdate();
    dispatchNotificationsUpdate();
    return { success: true, reward: rewardAmount, streak: user.streak, message: `Successfully claimed ₹${rewardAmount.toFixed(2)} Daily Check-In reward!` };
  }

  const userRef = doc(db, 'users', uid);

  try {
    const result = await runTransaction(db, async (transaction) => {
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) {
        throw new Error("User does not exist");
      }

      const user = userSnap.data() as UserProfile;
      const now = new Date();
      
      if (user.lastCheckIn) {
        const lastCheckInDate = user.lastCheckIn.toDate();
        const diffTime = Math.abs(now.getTime() - lastCheckInDate.getTime());
        const diffDays = diffTime / (1000 * 60 * 60 * 24);

        const isSameDay = lastCheckInDate.getDate() === now.getDate() &&
                          lastCheckInDate.getMonth() === now.getMonth() &&
                          lastCheckInDate.getFullYear() === now.getFullYear();

        if (isSameDay) {
          return { success: false, reward: 0, streak: user.streak, message: "You have already claimed today's reward!" };
        }

        // Calculate streak
        let newStreak = user.streak;
        const wasYesterday = lastCheckInDate.getDate() === (now.getDate() - 1) &&
                             lastCheckInDate.getMonth() === now.getMonth() &&
                             lastCheckInDate.getFullYear() === now.getFullYear();
        
        if (wasYesterday) {
          newStreak += 1;
        } else if (diffDays > 1.5) {
          newStreak = 1; // Streak broken, reset
        }
        
        transaction.update(userRef, {
          walletBalance: increment(rewardAmount),
          totalEarnings: increment(rewardAmount),
          todayEarnings: increment(rewardAmount),
          lastCheckIn: Timestamp.now(),
          streak: newStreak
        });

        return { success: true, reward: rewardAmount, streak: newStreak, message: `Successfully claimed ₹${rewardAmount.toFixed(2)} Daily Check-In reward!` };
      } else {
        // First check-in
        transaction.update(userRef, {
          walletBalance: increment(rewardAmount),
          totalEarnings: increment(rewardAmount),
          todayEarnings: increment(rewardAmount),
          lastCheckIn: Timestamp.now(),
          streak: 1
        });

        return { success: true, reward: rewardAmount, streak: 1, message: `Successfully claimed ₹${rewardAmount.toFixed(2)} Daily Check-In reward!` };
      }
    });

    if (result.success) {
      await addDoc(collection(db, 'notifications'), {
        userId: uid,
        title: 'Daily Check-in Reward 📅',
        message: `You earned ₹${rewardAmount.toFixed(2)} from Daily Check-In! Keep up the streak!`,
        read: false,
        createdAt: Timestamp.now()
      });
    }

    return result;
  } catch (error: any) {
    console.error("Check-in error:", error);
    return { success: false, reward: 0, streak: 0, message: error.message || "Failed to process check-in." };
  }
}

// Watch Video Complete Reward
export async function claimVideoReward(uid: string, videoId: string): Promise<{ success: boolean; reward: number; message: string }> {
  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    const user = localUsers[uid];
    if (!user) {
      return { success: false, reward: 0, message: "User profile not found." };
    }

    const localVideos = JSON.parse(localStorage.getItem('local_videos') || '[]');
    const videoIndex = localVideos.findIndex((v: any) => v.id === videoId);
    if (videoIndex === -1) {
      return { success: false, reward: 0, message: "Video not found" };
    }

    const video = localVideos[videoIndex];
    const reward = video.reward;

    // Update user profile
    user.walletBalance = (user.walletBalance || 0) + reward;
    user.totalEarnings = (user.totalEarnings || 0) + reward;
    user.todayEarnings = (user.todayEarnings || 0) + reward;
    localUsers[uid] = user;
    localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));

    // Update video views
    video.views = (video.views || 0) + 1;
    localStorage.setItem('local_videos', JSON.stringify(localVideos));

    // Record watch history
    const watched = JSON.parse(localStorage.getItem('local_watched_videos') || '[]');
    watched.push({
      id: 'watch_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      videoId,
      videoTitle: video.title,
      watchedAt: Timestamp.now(),
      reward
    });
    localStorage.setItem('local_watched_videos', JSON.stringify(watched));

    // Notification
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      title: 'Reward Received! 🎉',
      message: `You watched "${video.title}" completely and earned ₹${reward.toFixed(2)}!`,
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    dispatchProfileUpdate();
    dispatchNotificationsUpdate();
    return { success: true, reward, message: `Reward of ₹${reward.toFixed(2)} added to your wallet!` };
  }

  const userRef = doc(db, 'users', uid);
  const videoRef = doc(db, 'videos', videoId);

  try {
    const videoSnap = await getDoc(videoRef);
    if (!videoSnap.exists()) {
      return { success: false, reward: 0, message: "Video not found" };
    }

    const video = videoSnap.data() as Video;
    const reward = video.reward;

    await runTransaction(db, async (transaction) => {
      transaction.update(userRef, {
        walletBalance: increment(reward),
        totalEarnings: increment(reward),
        todayEarnings: increment(reward)
      });

      transaction.update(videoRef, {
        views: increment(1)
      });
    });

    // Record watch history
    await addDoc(collection(db, 'watched_videos'), {
      userId: uid,
      videoId,
      videoTitle: video.title,
      watchedAt: Timestamp.now(),
      reward
    });

    // Notification
    await addDoc(collection(db, 'notifications'), {
      userId: uid,
      title: 'Reward Received! 🎉',
      message: `You watched "${video.title}" completely and earned ₹${reward.toFixed(2)}!`,
      read: false,
      createdAt: Timestamp.now()
    });

    return { success: true, reward, message: `Reward of ₹${reward.toFixed(2)} added to your wallet!` };
  } catch (error: any) {
    console.error("Claim video reward error:", error);
    return { success: false, reward: 0, message: error.message || "Failed to claim video reward." };
  }
}

// Create Withdrawal Request
export async function createWithdrawalRequest(
  uid: string, 
  userEmail: string, 
  userName: string, 
  type: 'upi' | 'bank', 
  details: { fullName: string; upiId?: string; bankName?: string; accountNumber?: string; ifscCode?: string }, 
  amount: number,
  feePaidTxnId?: string
): Promise<{ success: boolean; message: string }> {
  const settings = await getSystemSettings();
  if (settings.withdrawalEnabled === false) {
    return { success: false, message: "Withdrawal requests are temporarily paused by administration." };
  }
  const minAmt = settings.minWithdrawalAmount ?? 200;

  if (isLocalSandbox()) {
    if (amount < minAmt) {
      return { success: false, message: `Minimum withdrawal amount is ₹${minAmt.toFixed(2)}` };
    }

    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    const user = localUsers[uid];
    if (!user) {
      return { success: false, message: "User profile not found." };
    }

    if (user.walletBalance < amount) {
      return { success: false, message: "Insufficient wallet balance for withdrawal." };
    }

    // Deduct and add to pending
    user.walletBalance = (user.walletBalance || 0) - amount;
    user.pendingWithdrawal = (user.pendingWithdrawal || 0) + amount;
    localUsers[uid] = user;
    localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));

    // Record withdrawal request
    const withdrawals = JSON.parse(localStorage.getItem('local_withdrawals') || '[]');
    const withdrawalId = 'withdraw_' + Math.random().toString(36).substring(2, 10);
    withdrawals.push({
      id: withdrawalId,
      userId: uid,
      userEmail,
      userName,
      type,
      details,
      amount,
      status: 'pending',
      feePaidTxnId: feePaidTxnId || null,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_withdrawals', JSON.stringify(withdrawals));

    // Notify user
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      title: 'Withdrawal Pending ⏳',
      message: `Your withdrawal request of ₹${amount.toFixed(2)} has been submitted. It will be reviewed shortly.`,
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    dispatchProfileUpdate();
    dispatchNotificationsUpdate();
    return { success: true, message: "Withdrawal request submitted successfully!" };
  }

  const userRef = doc(db, 'users', uid);

  if (amount < minAmt) {
    return { success: false, message: `Minimum withdrawal amount is ₹${minAmt.toFixed(2)}` };
  }

  try {
    const result = await runTransaction(db, async (transaction) => {
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) {
        throw new Error("User profile not found");
      }

      const user = userSnap.data() as UserProfile;
      if (user.walletBalance < amount) {
        throw new Error("Insufficient wallet balance for withdrawal.");
      }

      // Deduct balance and add to pending
      transaction.update(userRef, {
        walletBalance: increment(-amount),
        pendingWithdrawal: increment(amount)
      });

      const withdrawalData = {
        userId: uid,
        userEmail,
        userName,
        type,
        details,
        amount,
        status: 'pending',
        feePaidTxnId: feePaidTxnId || null,
        createdAt: Timestamp.now()
      };

      // Create withdrawal doc
      const withdrawalColRef = collection(db, 'withdrawals');
      const newWithdrawalDocRef = doc(withdrawalColRef);
      transaction.set(newWithdrawalDocRef, withdrawalData);

      return { success: true, message: "Withdrawal request submitted successfully!" };
    });

    if (result.success) {
      await addDoc(collection(db, 'notifications'), {
        userId: uid,
        title: 'Withdrawal Pending ⏳',
        message: `Your withdrawal request of ₹${amount.toFixed(2)} has been submitted. It will be reviewed shortly.`,
        read: false,
        createdAt: Timestamp.now()
      });
    }

    return result;
  } catch (error: any) {
    console.error("Withdrawal request error:", error);
    return { success: false, message: error.message || "Failed to submit withdrawal request." };
  }
}

// Retrieve watch history
export async function getWatchHistory(uid: string): Promise<any[]> {
  if (isLocalSandbox()) {
    const watched = JSON.parse(localStorage.getItem('local_watched_videos') || '[]');
    const userWatched = watched.filter((w: any) => w.userId === uid);
    userWatched.sort((a: any, b: any) => {
      const aTime = a.watchedAt?.seconds || 0;
      const bTime = b.watchedAt?.seconds || 0;
      return bTime - aTime;
    });
    return userWatched.map(formatLocalWatchedVideo);
  }

  try {
    const q = query(collection(db, 'watched_videos'), where('userId', '==', uid), orderBy('watchedAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (e) {
    console.error("Error fetching watch history:", e);
    return [];
  }
}

// Retrieve withdrawals
export async function getWithdrawalHistory(uid: string): Promise<Withdrawal[]> {
  if (isLocalSandbox()) {
    const withdrawals = JSON.parse(localStorage.getItem('local_withdrawals') || '[]');
    const userWithdrawals = withdrawals.filter((w: any) => w.userId === uid);
    userWithdrawals.sort((a: any, b: any) => {
      const aTime = a.createdAt?.seconds || 0;
      const bTime = b.createdAt?.seconds || 0;
      return bTime - aTime;
    });
    return userWithdrawals.map(formatLocalWithdrawal);
  }

  try {
    const q = query(collection(db, 'withdrawals'), where('userId', '==', uid), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Withdrawal));
  } catch (e) {
    console.error("Error fetching withdrawals:", e);
    return [];
  }
}

// Retrieve notifications
export async function getNotifications(uid: string): Promise<AppNotification[]> {
  if (isLocalSandbox()) {
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    const userNotifs = notifications.filter((n: any) => n.userId === uid || n.userId === 'all');
    userNotifs.sort((a: any, b: any) => {
      const aTime = a.createdAt?.seconds || 0;
      const bTime = b.createdAt?.seconds || 0;
      return bTime - aTime;
    });
    return userNotifs.map(formatLocalNotification);
  }

  try {
    const q = query(collection(db, 'notifications'), where('userId', 'in', [uid, 'all']), orderBy('createdAt', 'desc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AppNotification));
  } catch (e) {
    console.error("Error fetching notifications:", e);
    return [];
  }
}

// Mark notifications as read
export async function markNotificationsAsRead(notificationIds: string[]) {
  if (isLocalSandbox()) {
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    let updated = false;
    notifications.forEach((n: any) => {
      if (notificationIds.includes(n.id)) {
        n.read = true;
        updated = true;
      }
    });
    if (updated) {
      localStorage.setItem('local_notifications', JSON.stringify(notifications));
      dispatchNotificationsUpdate();
    }
    return;
  }

  try {
    for (const id of notificationIds) {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    }
  } catch (e) {
    console.error("Error marking notifications as read:", e);
  }
}

// Retrieve referrals
export async function getReferrals(uid: string): Promise<Referral[]> {
  if (isLocalSandbox()) {
    const referrals = JSON.parse(localStorage.getItem('local_referrals') || '[]');
    const userReferrals = referrals.filter((r: any) => r.referrerId === uid);
    userReferrals.sort((a: any, b: any) => {
      const aTime = a.createdAt?.seconds || 0;
      const bTime = b.createdAt?.seconds || 0;
      return bTime - aTime;
    });
    return userReferrals.map(formatLocalReferral);
  }

  try {
    const q = query(collection(db, 'referrals'), where('referrerId', '==', uid), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Referral));
  } catch (e) {
    console.error("Error fetching referrals:", e);
    return [];
  }
}

// --- ADMIN APIs ---

// Set Admin flag
export async function makeUserAdmin(uid: string, isAdmin: boolean) {
  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    if (localUsers[uid]) {
      localUsers[uid].isAdmin = isAdmin;
      localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));
      dispatchProfileUpdate();
    }
    return;
  }

  await updateDoc(doc(db, 'users', uid), { isAdmin });
}

// Get Admin Analytics
export async function getAdminAnalytics() {
  if (isLocalSandbox()) {
    const localUsers = Object.values(JSON.parse(localStorage.getItem('local_user_profiles') || '{}')) as any[];
    const withdrawals = JSON.parse(localStorage.getItem('local_withdrawals') || '[]') as any[];
    const videos = JSON.parse(localStorage.getItem('local_videos') || '[]') as any[];

    const totalUsers = localUsers.length;
    const totalEarnings = localUsers.reduce((acc, curr) => acc + (curr.totalEarnings || 0), 0);
    const totalWalletBalance = localUsers.reduce((acc, curr) => acc + (curr.walletBalance || 0), 0);
    const totalReferralEarnings = localUsers.reduce((acc, curr) => acc + (curr.referralEarnings || 0), 0);
    const totalWithdrawn = withdrawals.filter(w => w.status === 'approved').reduce((acc, curr) => acc + (curr.amount || 0), 0);
    const pendingWithdrawal = withdrawals.filter(w => w.status === 'pending').reduce((acc, curr) => acc + (curr.amount || 0), 0);
    const totalVideos = videos.length;

    return {
      totalUsers,
      totalEarnings,
      totalWalletBalance,
      totalReferralEarnings,
      totalWithdrawn,
      pendingWithdrawal,
      totalVideos
    };
  }

  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    const withdrawalsSnap = await getDocs(collection(db, 'withdrawals'));
    const videosSnap = await getDocs(collection(db, 'videos'));
    
    const users = usersSnap.docs.map(d => d.data());
    const withdrawals = withdrawalsSnap.docs.map(d => d.data() as Withdrawal);
    
    const totalUsers = users.length;
    const totalEarnings = users.reduce((acc, curr) => acc + (curr.totalEarnings || 0), 0);
    const totalWalletBalance = users.reduce((acc, curr) => acc + (curr.walletBalance || 0), 0);
    const totalReferralEarnings = users.reduce((acc, curr) => acc + (curr.referralEarnings || 0), 0);
    const totalWithdrawn = withdrawals.filter(w => w.status === 'approved').reduce((acc, curr) => acc + (curr.amount || 0), 0);
    const pendingWithdrawal = withdrawals.filter(w => w.status === 'pending').reduce((acc, curr) => acc + (curr.amount || 0), 0);
    const totalVideos = videosSnap.size;

    return {
      totalUsers,
      totalEarnings,
      totalWalletBalance,
      totalReferralEarnings,
      totalWithdrawn,
      pendingWithdrawal,
      totalVideos
    };
  } catch (e) {
    console.error("Error getting admin analytics:", e);
    return {
      totalUsers: 0,
      totalEarnings: 0,
      totalWalletBalance: 0,
      totalReferralEarnings: 0,
      totalWithdrawn: 0,
      pendingWithdrawal: 0,
      totalVideos: 0
    };
  }
}

// Get All Users for Admin
export async function getAllUsers(): Promise<UserProfile[]> {
  if (isLocalSandbox()) {
    const localUsers = Object.values(JSON.parse(localStorage.getItem('local_user_profiles') || '{}')) as UserProfile[];
    return localUsers.map(formatLocalProfile);
  }

  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
}

// Get All Withdrawals for Admin
export async function getAllWithdrawals(): Promise<Withdrawal[]> {
  if (isLocalSandbox()) {
    const withdrawals = JSON.parse(localStorage.getItem('local_withdrawals') || '[]') as Withdrawal[];
    withdrawals.sort((a: any, b: any) => {
      const aTime = a.createdAt?.seconds || 0;
      const bTime = b.createdAt?.seconds || 0;
      return bTime - aTime;
    });
    return withdrawals.map(formatLocalWithdrawal);
  }

  const snap = await getDocs(query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc')));
  return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Withdrawal));
}

// Resolve Withdrawal Request (Approve / Reject)
export async function resolveWithdrawal(withdrawalId: string, action: 'approve' | 'reject'): Promise<{ success: boolean; message: string }> {
  if (isLocalSandbox()) {
    const withdrawals = JSON.parse(localStorage.getItem('local_withdrawals') || '[]');
    const wIndex = withdrawals.findIndex((w: any) => w.id === withdrawalId);
    if (wIndex === -1) {
      return { success: false, message: "Withdrawal request not found" };
    }

    const w = withdrawals[wIndex];
    if (w.status !== 'pending') {
      return { success: false, message: `Withdrawal has already been ${w.status}` };
    }

    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    const user = localUsers[w.userId];

    if (action === 'approve') {
      if (user) {
        user.pendingWithdrawal = Math.max(0, (user.pendingWithdrawal || 0) - w.amount);
        user.totalWithdrawn = (user.totalWithdrawn || 0) + w.amount;
      }
      w.status = 'approved';
    } else {
      if (user) {
        user.walletBalance = (user.walletBalance || 0) + w.amount;
        user.pendingWithdrawal = Math.max(0, (user.pendingWithdrawal || 0) - w.amount);
      }
      w.status = 'rejected';
    }
    w.resolvedAt = Timestamp.now();

    withdrawals[wIndex] = w;
    localStorage.setItem('local_withdrawals', JSON.stringify(withdrawals));
    
    if (user) {
      localUsers[w.userId] = user;
      localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));
    }

    // Add notification
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_' + Math.random().toString(36).substring(2, 10),
      userId: w.userId,
      title: action === 'approve' ? 'Withdrawal Approved! ✅' : 'Withdrawal Rejected ❌',
      message: action === 'approve' 
        ? `Your withdrawal request of ₹${w.amount.toFixed(2)} was approved and processed successfully.` 
        : `Your withdrawal request of ₹${w.amount.toFixed(2)} was rejected. The funds have been refunded to your wallet.`,
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    dispatchProfileUpdate();
    dispatchNotificationsUpdate();
    return { success: true, message: `Withdrawal successfully ${action}d!` };
  }

  const withdrawalRef = doc(db, 'withdrawals', withdrawalId);
  
  try {
    const result = await runTransaction(db, async (transaction) => {
      const withdrawalSnap = await transaction.get(withdrawalRef);
      if (!withdrawalSnap.exists()) {
        throw new Error("Withdrawal request not found");
      }

      const w = withdrawalSnap.data() as Withdrawal;
      if (w.status !== 'pending') {
        throw new Error(`Withdrawal has already been ${w.status}`);
      }

      const userRef = doc(db, 'users', w.userId);

      if (action === 'approve') {
        // Approve: subtract from pendingWithdrawal, add to totalWithdrawn
        transaction.update(userRef, {
          pendingWithdrawal: increment(-w.amount),
          totalWithdrawn: increment(w.amount)
        });

        transaction.update(withdrawalRef, {
          status: 'approved',
          resolvedAt: serverTimestamp()
        });

        return { success: true, userId: w.userId, amount: w.amount, status: 'approved' };
      } else {
        // Reject: add back to walletBalance, subtract from pendingWithdrawal
        transaction.update(userRef, {
          walletBalance: increment(w.amount),
          pendingWithdrawal: increment(-w.amount)
        });

        transaction.update(withdrawalRef, {
          status: 'rejected',
          resolvedAt: serverTimestamp()
        });

        return { success: true, userId: w.userId, amount: w.amount, status: 'rejected' };
      }
    });

    if (result.success) {
      await addDoc(collection(db, 'notifications'), {
        userId: result.userId,
        title: result.status === 'approved' ? 'Withdrawal Approved! ✅' : 'Withdrawal Rejected ❌',
        message: result.status === 'approved' 
          ? `Your withdrawal request of ₹${result.amount.toFixed(2)} was approved and processed successfully.` 
          : `Your withdrawal request of ₹${result.amount.toFixed(2)} was rejected. The funds have been refunded to your wallet.`,
        read: false,
        createdAt: Timestamp.now()
      });
    }

    return { success: true, message: `Withdrawal successfully ${result.status}d!` };
  } catch (error: any) {
    console.error("Resolve withdrawal error:", error);
    return { success: false, message: error.message || "Failed to resolve withdrawal." };
  }
}

// Get All Videos
export async function getAllVideos(): Promise<Video[]> {
  if (isLocalSandbox()) {
    const videos = JSON.parse(localStorage.getItem('local_videos') || '[]');
    return videos;
  }

  const snap = await getDocs(collection(db, 'videos'));
  return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Video));
}

// Add New Video
export async function addVideo(videoData: Omit<Video, 'id' | 'views'>): Promise<string> {
  if (isLocalSandbox()) {
    const videos = JSON.parse(localStorage.getItem('local_videos') || '[]');
    const id = 'video_' + Math.random().toString(36).substring(2, 10);
    const newVideo: Video = {
      id,
      ...videoData,
      views: 0
    };
    videos.push(newVideo);
    localStorage.setItem('local_videos', JSON.stringify(videos));
    return id;
  }

  const docRef = await addDoc(collection(db, 'videos'), {
    ...videoData,
    views: 0
  });
  return docRef.id;
}

// Delete Video
export async function deleteVideo(videoId: string) {
  if (isLocalSandbox()) {
    const videos = JSON.parse(localStorage.getItem('local_videos') || '[]');
    const updated = videos.filter((v: any) => v.id !== videoId);
    localStorage.setItem('local_videos', JSON.stringify(updated));
    return;
  }

  await deleteDoc(doc(db, 'videos', videoId));
}

// Send Notification (Target specific user or all)
export async function sendNotification(userId: string, title: string, message: string) {
  if (isLocalSandbox()) {
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_' + Math.random().toString(36).substring(2, 10),
      userId,
      title,
      message,
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));
    dispatchNotificationsUpdate();
    return;
  }

  await addDoc(collection(db, 'notifications'), {
    userId,
    title,
    message,
    read: false,
    createdAt: Timestamp.now()
  });
}

// Check if Videos collection is empty and seed default videos
export async function seedDefaultVideos() {
  if (isLocalSandbox()) {
    const localVideos = localStorage.getItem('local_videos');
    if (!localVideos || JSON.parse(localVideos).length === 0) {
      const defaultVideos: Video[] = [
        {
          id: "video_default_1",
          title: "Earn money watching ads - Ultimate Tutorial",
          duration: 30,
          reward: 15.00,
          videoUrl: "https://www.youtube.com/embed/zpOULjyy-n8",
          thumbnail: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80",
          category: "Tutorial",
          description: "A quick tutorial explaining the core metrics of virtual advertising rewards and how simple watches accumulate payout rewards.",
          views: 120
        },
        {
          id: "video_default_2",
          title: "Unboxing Premium Smartphone & Features",
          duration: 45,
          reward: 25.00,
          videoUrl: "https://www.youtube.com/embed/gI8XF4k2O0U",
          thumbnail: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80",
          category: "Tech",
          description: "Full preview of the flagship handset design. Watch to earn direct rupees in your dashboard wallet.",
          views: 95
        },
        {
          id: "video_default_3",
          title: "Learn JavaScript Coding in 1 Minute!",
          duration: 60,
          reward: 35.00,
          videoUrl: "https://www.youtube.com/embed/W6NZfCO5SIk",
          thumbnail: "https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=400&q=80",
          category: "Education",
          description: "An ultra-fast JavaScript crash course for beginners. Finish the video to earn high rupees payouts.",
          views: 230
        },
        {
          id: "video_default_4",
          title: "Best Work-from-Home Jobs of 2026",
          duration: 40,
          reward: 20.00,
          videoUrl: "https://www.youtube.com/embed/Wf9zT8pY1-k",
          thumbnail: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=400&q=80",
          category: "Careers",
          description: "Exploring remote roles with active global vacancies and high pay grades.",
          views: 167
        },
        {
          id: "video_default_5",
          title: "Crypto Trading & Wallet Basics for Beginners",
          duration: 50,
          reward: 30.00,
          videoUrl: "https://www.youtube.com/embed/rYQgy8QDEBI",
          thumbnail: "https://images.unsplash.com/photo-1621761191319-c6fb62004040?auto=format&fit=crop&w=400&q=80",
          category: "Finance",
          description: "Understanding decentralization, hardware wallets, and order placements.",
          views: 142
        },
        {
          id: "video_default_6",
          title: "How to Build a Passive Income Stream Offline",
          duration: 35,
          reward: 18.00,
          videoUrl: "https://www.youtube.com/embed/zVjH0T_Wb-0",
          thumbnail: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=400&q=80",
          category: "Finance",
          description: "Simple systems that generate dividends and earnings with low maintenance hours.",
          views: 89
        }
      ];
      localStorage.setItem('local_videos', JSON.stringify(defaultVideos));
    }
    return;
  }

  const snap = await getDocs(collection(db, 'videos'));
  if (snap.empty) {
    const defaultVideos: Omit<Video, 'id' | 'views'>[] = [
      {
        title: "Earn money watching ads - Ultimate Tutorial",
        duration: 30,
        reward: 15.00,
        videoUrl: "https://www.youtube.com/embed/zpOULjyy-n8",
        thumbnail: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80",
        category: "Tutorial",
        description: "A quick tutorial explaining the core metrics of virtual advertising rewards and how simple watches accumulate payout rewards."
      },
      {
        title: "Unboxing Premium Smartphone & Features",
        duration: 45,
        reward: 25.00,
        videoUrl: "https://www.youtube.com/embed/gI8XF4k2O0U",
        thumbnail: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80",
        category: "Tech",
        description: "Full preview of the flagship handset design. Watch to earn direct rupees in your dashboard wallet."
      },
      {
        title: "Learn JavaScript Coding in 1 Minute!",
        duration: 60,
        reward: 35.00,
        videoUrl: "https://www.youtube.com/embed/W6NZfCO5SIk",
        thumbnail: "https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=400&q=80",
        category: "Education",
        description: "An ultra-fast JavaScript crash course for beginners. Finish the video to earn high rupees payouts."
      },
      {
        title: "Best Work-from-Home Jobs of 2026",
        duration: 40,
        reward: 20.00,
        videoUrl: "https://www.youtube.com/embed/Wf9zT8pY1-k",
        thumbnail: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=400&q=80",
        category: "Careers",
        description: "Exploring remote roles with active global vacancies and high pay grades."
      },
      {
        title: "Crypto Trading & Wallet Basics for Beginners",
        duration: 50,
        reward: 30.00,
        videoUrl: "https://www.youtube.com/embed/rYQgy8QDEBI",
        thumbnail: "https://images.unsplash.com/photo-1621761191319-c6fb62004040?auto=format&fit=crop&w=400&q=80",
        category: "Finance",
        description: "Understanding decentralization, hardware wallets, and order placements."
      },
      {
        title: "How to Build a Passive Income Stream Offline",
        duration: 35,
        reward: 18.00,
        videoUrl: "https://www.youtube.com/embed/zVjH0T_Wb-0",
        thumbnail: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=400&q=80",
        category: "Finance",
        description: "Simple systems that generate dividends and earnings with low maintenance hours."
      }
    ];

    for (const v of defaultVideos) {
      await addDoc(collection(db, 'videos'), {
        ...v,
        views: Math.floor(Math.random() * 200) + 50
      });
    }
  }
}

// Admin helper to fully edit any user profile's details
export async function updateUserProfileByAdmin(uid: string, updatedData: Partial<UserProfile>): Promise<void> {
  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    if (localUsers[uid]) {
      localUsers[uid] = {
        ...localUsers[uid],
        ...updatedData
      };
      localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));
      dispatchProfileUpdate();
    }
    return;
  }

  const userRef = doc(db, 'users', uid);
  // Clean values from undefined or unexpected objects
  const cleanData: any = {};
  Object.keys(updatedData).forEach(key => {
    const val = (updatedData as any)[key];
    if (val !== undefined) {
      cleanData[key] = val;
    }
  });
  await updateDoc(userRef, cleanData);
}

// Admin helper to create a demo account with pre-filled balance and details
export async function createDemoAccount(
  email: string, 
  displayName: string, 
  balance: number, 
  totalEarned: number,
  passwordVal: string
): Promise<UserProfile> {
  const cleanEmail = email.trim() || `${displayName.toLowerCase().replace(/\s+/g, '')}_demo@videoearn.com`;
  const cleanPassword = passwordVal || 'demo123';
  const referralCode = 'VE' + Math.random().toString(36).substring(2, 8).toUpperCase();
  
  // Set up initial profile. In local sandbox, uid is deterministic base64.
  // In firestore, we will overwrite it with the Firebase Auth UID.
  let uid = 'demo_' + Math.random().toString(36).substring(2, 12);
  if (isLocalSandbox()) {
    uid = 'local_' + btoa(cleanEmail.toLowerCase()).replace(/=/g, '').substring(0, 20);
  }

  const newProfile: any = {
    uid,
    email: cleanEmail,
    displayName: displayName || 'Demo User',
    createdAt: Timestamp.now(),
    walletBalance: Number(balance),
    todayEarnings: 0,
    totalEarnings: Number(totalEarned),
    totalReferrals: 0,
    referralCode,
    referralEarnings: 0,
    totalWithdrawn: 0,
    pendingWithdrawal: 0,
    isAdmin: false,
    streak: 0,
  };

  if (isLocalSandbox()) {
    newProfile.localPassword = cleanPassword;
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    localUsers[uid] = newProfile;
    localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));

    // Send demo user welcome notification
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      title: 'Demo Account Created 🧪',
      message: `Welcome, ${newProfile.displayName}! This is a simulated demo account.`,
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    dispatchProfileUpdate();
    dispatchNotificationsUpdate();
    return formatLocalProfile(newProfile);
  }

  // Firestore mode: Create the actual user in Firebase Authentication 
  // via a secondary firebase app to avoid logging out the current admin
  const appName = 'DemoApp_' + Math.random().toString(36).substring(2, 10);
  const secondaryApp = initializeApp(firebaseConfig, appName);
  const secondaryAuth = getAuth(secondaryApp);
  let finalUid = '';
  
  try {
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, cleanPassword);
    finalUid = userCredential.user.uid;
    await signOut(secondaryAuth);
    await deleteApp(secondaryApp);
  } catch (err: any) {
    try {
      await deleteApp(secondaryApp);
    } catch (_) {}
    throw new Error(`Authentication registration failed: ${err.message}`);
  }

  // Update profile with the real registered Auth UID
  newProfile.uid = finalUid;

  const userRef = doc(db, 'users', finalUid);
  await setDoc(userRef, newProfile);

  // Send notification
  await addDoc(collection(db, 'notifications'), {
    userId: finalUid,
    title: 'Demo Account Created 🧪',
    message: `Welcome, ${newProfile.displayName}! This is a simulated demo account.`,
    read: false,
    createdAt: Timestamp.now()
  });

  return newProfile;
}

// Fetch global system payment and withdrawal settings
export async function getSystemSettings(): Promise<SystemSettings> {
  const defaultSettings: SystemSettings = {
    dailyRewardAmount: 50,
    referralRewardAmount: 250,
    minWithdrawalAmount: 200,
    withdrawalEnabled: true,
    adminUpiId: "support@videoearn",
    paymentInstructions: "Note: Verification takes up to 24 hours. Enter correct UPI ID to avoid loss of funds.",
    requireWithdrawalFee: true,
    withdrawalFeeAmount: 2000,
    withdrawalFeeUpiId: "pay@phonepe",
    withdrawalFeeInstructions: "महत्वपूर्ण: निकासी को अनलॉक करने के लिए ₹2,000/- का भुगतान PhonePe / UPI पर करें और नीचे भुगतान संदर्भ संख्या (UTR / Txn ID) दर्ज करें।"
  };

  if (isLocalSandbox()) {
    const local = localStorage.getItem('local_system_settings');
    if (!local) {
      localStorage.setItem('local_system_settings', JSON.stringify(defaultSettings));
      return defaultSettings;
    }
    try {
      return { ...defaultSettings, ...JSON.parse(local) };
    } catch (_) {
      return defaultSettings;
    }
  }

  try {
    const settingsRef = doc(db, 'settings', 'global');
    const snap = await getDoc(settingsRef);
    if (!snap.exists()) {
      // Seed first time in database
      await setDoc(settingsRef, defaultSettings);
      return defaultSettings;
    }
    return { ...defaultSettings, ...snap.data() } as SystemSettings;
  } catch (e) {
    console.error("Error fetching system settings:", e);
    return defaultSettings;
  }
}

// Update global system payment and withdrawal settings
export async function updateSystemSettings(settings: Partial<SystemSettings>): Promise<void> {
  if (isLocalSandbox()) {
    const current = await getSystemSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem('local_system_settings', JSON.stringify(updated));
    window.dispatchEvent(new Event('local-settings-updated'));
    return;
  }

  const settingsRef = doc(db, 'settings', 'global');
  await setDoc(settingsRef, settings, { merge: true });
}

// --- SPIN & WIN REWARD ---
export async function claimSpinReward(uid: string, amount: number): Promise<{ success: boolean; message: string }> {
  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    const user = localUsers[uid];
    if (!user) {
      return { success: false, message: "User profile not found." };
    }

    const now = new Date();
    // Enforce 24 hour limit in sandbox
    if (user.lastSpin) {
      const lastSpinDate = new Date(user.lastSpin);
      const diffHrs = (now.getTime() - lastSpinDate.getTime()) / (1000 * 60 * 60);
      if (diffHrs < 24) {
        const remainingHours = Math.ceil(24 - diffHrs);
        return { success: false, message: `Next free spin available in ${remainingHours} hours.` };
      }
    }

    user.walletBalance = (user.walletBalance || 0) + amount;
    user.totalEarnings = (user.totalEarnings || 0) + amount;
    user.todayEarnings = (user.todayEarnings || 0) + amount;
    user.lastSpin = now.toISOString();

    localUsers[uid] = user;
    localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));

    // Add notification
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_spin_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      title: 'Spin & Win Reward! 🎁',
      message: `Congratulations! You won ₹${amount.toFixed(2)} from the daily lucky spin!`,
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    dispatchProfileUpdate();
    dispatchNotificationsUpdate();
    return { success: true, message: `Successfully claimed ₹${amount.toFixed(2)} reward!` };
  }

  // Real Firestore
  const userRef = doc(db, 'users', uid);
  try {
    const result = await runTransaction(db, async (transaction) => {
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) throw new Error("User does not exist");
      const user = userSnap.data() as UserProfile;
      const now = new Date();

      if (user.lastSpin) {
        const lastSpinDate = user.lastSpin.toDate();
        const diffHrs = (now.getTime() - lastSpinDate.getTime()) / (1000 * 60 * 60);
        if (diffHrs < 24) {
          const remainingHours = Math.ceil(24 - diffHrs);
          throw new Error(`Next free spin available in ${remainingHours} hours.`);
        }
      }

      transaction.update(userRef, {
        walletBalance: increment(amount),
        totalEarnings: increment(amount),
        todayEarnings: increment(amount),
        lastSpin: Timestamp.now()
      });

      return { success: true };
    });

    if (result.success) {
      // Record notification
      await addDoc(collection(db, 'notifications'), {
        userId: uid,
        title: 'Spin & Win Reward! 🎁',
        message: `Congratulations! You won ₹${amount.toFixed(2)} from the daily lucky spin!`,
        read: false,
        createdAt: Timestamp.now()
      });
      return { success: true, message: `Successfully claimed ₹${amount.toFixed(2)} reward!` };
    }
  } catch (error: any) {
    console.error(error);
    return { success: false, message: error.message || "Failed to process spin reward." };
  }
  return { success: false, message: "Failed to process spin reward." };
}

// --- CLAIM STREAK BONUS ---
export async function claimStreakBonus(uid: string, dayType: 7 | 30, rewardAmount: number): Promise<{ success: boolean; message: string }> {
  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    const user = localUsers[uid];
    if (!user) {
      return { success: false, message: "User profile not found." };
    }

    if (dayType === 7 && user.claimedStreak7) {
      return { success: false, message: "You have already claimed your 7-Day Streak bonus." };
    }
    if (dayType === 30 && user.claimedStreak30) {
      return { success: false, message: "You have already claimed your 30-Day Streak premium bonus." };
    }

    if (user.streak < dayType) {
      return { success: false, message: `You need a minimum ${dayType}-day check-in streak to unlock this reward. Current streak: ${user.streak || 0} days.` };
    }

    user.walletBalance = (user.walletBalance || 0) + rewardAmount;
    user.totalEarnings = (user.totalEarnings || 0) + rewardAmount;
    user.todayEarnings = (user.todayEarnings || 0) + rewardAmount;
    
    if (dayType === 7) user.claimedStreak7 = true;
    if (dayType === 30) user.claimedStreak30 = true;

    localUsers[uid] = user;
    localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));

    // Add notification
    const notifications = JSON.parse(localStorage.getItem('local_notifications') || '[]');
    notifications.push({
      id: 'notif_streak_' + Math.random().toString(36).substring(2, 10),
      userId: uid,
      title: `${dayType}-Day Streak Bonus! 🔥`,
      message: `Awesome! You claimed your ${dayType}-day check-in reward of ₹${rewardAmount.toFixed(2)}!`,
      read: false,
      createdAt: Timestamp.now()
    });
    localStorage.setItem('local_notifications', JSON.stringify(notifications));

    dispatchProfileUpdate();
    dispatchNotificationsUpdate();
    return { success: true, message: `Successfully claimed ₹${rewardAmount.toFixed(2)} streak reward!` };
  }

  // Real Firestore
  const userRef = doc(db, 'users', uid);
  try {
    const result = await runTransaction(db, async (transaction) => {
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) throw new Error("User does not exist");
      const user = userSnap.data() as UserProfile;

      if (dayType === 7 && user.claimedStreak7) {
        throw new Error("Already claimed 7-Day Streak bonus.");
      }
      if (dayType === 30 && user.claimedStreak30) {
        throw new Error("Already claimed 30-Day Streak premium bonus.");
      }

      if ((user.streak ?? 0) < dayType) {
        throw new Error(`Minimum ${dayType}-day check-in streak required.`);
      }

      const updates: any = {
        walletBalance: increment(rewardAmount),
        totalEarnings: increment(rewardAmount),
        todayEarnings: increment(rewardAmount),
      };

      if (dayType === 7) updates.claimedStreak7 = true;
      if (dayType === 30) updates.claimedStreak30 = true;

      transaction.update(userRef, updates);
      return { success: true };
    });

    if (result.success) {
      await addDoc(collection(db, 'notifications'), {
        userId: uid,
        title: `${dayType}-Day Streak Bonus! 🔥`,
        message: `Awesome! You claimed your ${dayType}-day check-in reward of ₹${rewardAmount.toFixed(2)}!`,
        read: false,
        createdAt: Timestamp.now()
      });
      return { success: true, message: `Successfully claimed ₹${rewardAmount.toFixed(2)} streak reward!` };
    }
  } catch (error: any) {
    console.error(error);
    return { success: false, message: error.message || "Failed to claim streak reward." };
  }
  return { success: false, message: "Failed to claim streak reward." };
}

// --- FETCH LEADERBOARD ---
export async function getLeaderboard(): Promise<{ uid: string; displayName: string; totalEarnings: number }[]> {
  const seedEarners = [
    { uid: "seed_1", displayName: "Aarav Sharma 🥇", totalEarnings: 15420.00 },
    { uid: "seed_2", displayName: "Priyan Roy 🥈", totalEarnings: 12150.00 },
    { uid: "seed_3", displayName: "Amit Patel 🥉", totalEarnings: 9800.00 },
    { uid: "seed_4", displayName: "Rohan Das", totalEarnings: 7450.00 },
    { uid: "seed_5", displayName: "Sneha Sen", totalEarnings: 6200.00 }
  ];

  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    const realEarners = Object.keys(localUsers).map(k => ({
      uid: k,
      displayName: localUsers[k].displayName,
      totalEarnings: localUsers[k].totalEarnings || 0
    }));

    // Merge real and seed, then sort
    const merged = [...realEarners, ...seedEarners];
    // De-duplicate by uid or name
    const unique: any[] = [];
    const names = new Set();
    merged.forEach(item => {
      if (!names.has(item.displayName)) {
        names.add(item.displayName);
        unique.push(item);
      }
    });

    return unique.sort((a, b) => b.totalEarnings - a.totalEarnings).slice(0, 10);
  }

  try {
    const usersQuery = query(collection(db, 'users'), orderBy('totalEarnings', 'desc'), limit(10));
    const querySnap = await getDocs(usersQuery);
    const realEarners = querySnap.docs.map(doc => ({
      uid: doc.id,
      displayName: doc.data().displayName || "User",
      totalEarnings: doc.data().totalEarnings ?? 0
    }));

    // If there are fewer than 5 real users, blend in seed earners for a rich, professional leaderboard
    const merged = [...realEarners];
    seedEarners.forEach(seed => {
      if (!merged.some(m => m.displayName.replace(/ [🥇🥈🥉]/g, '') === seed.displayName.replace(/ [🥇🥈🥉]/g, ''))) {
        merged.push(seed);
      }
    });

    return merged.sort((a, b) => b.totalEarnings - a.totalEarnings).slice(0, 10);
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return seedEarners;
  }
}

// --- UPDATE BADGES IN DB ---
export async function updateUnlockedBadges(uid: string, badges: string[]): Promise<void> {
  if (isLocalSandbox()) {
    const localUsers = JSON.parse(localStorage.getItem('local_user_profiles') || '{}');
    if (localUsers[uid]) {
      localUsers[uid].unlockedBadges = badges;
      localStorage.setItem('local_user_profiles', JSON.stringify(localUsers));
      dispatchProfileUpdate();
    }
    return;
  }

  try {
    await updateDoc(doc(db, 'users', uid), { unlockedBadges: badges });
  } catch (e) {
    console.error("Error updating badges:", e);
  }
}


