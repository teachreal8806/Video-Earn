import React, { useState, useEffect, useRef } from 'react';
import { 
  getAllVideos, 
  claimVideoReward,
  seedDefaultVideos 
} from '../lib/db';
import { Video, UserProfile } from '../types';
import { 
  Tv, 
  Clock, 
  Award, 
  Play, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles,
  Search,
  Eye,
  Loader2
} from 'lucide-react';

interface WatchEarnProps {
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  darkMode: boolean;
}

export default function WatchEarn({ userProfile, setUserProfile, darkMode }: WatchEarnProps) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  
  // Player state
  const [countdown, setCountdown] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load videos
  useEffect(() => {
    async function fetchVideos() {
      try {
        setLoading(true);
        // Ensure default videos are seeded first if none exist
        await seedDefaultVideos();
        const videoList = await getAllVideos();
        setVideos(videoList);
      } catch (err) {
        console.error("Error loading videos", err);
      } finally {
        setLoading(false);
      }
    }
    fetchVideos();
  }, []);

  // Countdown timer logic for active video
  useEffect(() => {
    if (activeVideo && countdown > 0 && !isFinished) {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsFinished(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeVideo, countdown, isFinished]);

  const handleStartWatching = (video: Video) => {
    setActiveVideo(video);
    setCountdown(video.duration);
    setIsFinished(false);
    setClaimSuccess(false);
    setErrorMsg('');
  };

  const handleClosePlayer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setActiveVideo(null);
    setCountdown(0);
    setIsFinished(false);
    setClaimSuccess(false);
    setErrorMsg('');
  };

  const handleClaimReward = async () => {
    if (!activeVideo) return;
    setClaiming(true);
    setErrorMsg('');

    try {
      const result = await claimVideoReward(userProfile.uid, activeVideo.id);
      if (result.success) {
        setClaimSuccess(true);
        // Update user state
        setUserProfile((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            walletBalance: prev.walletBalance + result.reward,
            todayEarnings: prev.todayEarnings + result.reward,
            totalEarnings: prev.totalEarnings + result.reward
          };
        });

        // Increment local video views
        setVideos(prev => prev.map(v => v.id === activeVideo.id ? { ...v, views: v.views + 1 } : v));
      } else {
        setErrorMsg(result.message);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to claim reward. Try again.");
    } finally {
      setClaiming(false);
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

  // Categories extraction
  const categories = ['All', ...Array.from(new Set(videos.map(v => v.category || 'General')))];

  // Filtering
  const filteredVideos = videos.filter((video) => {
    const categoryMatch = selectedCategory === 'All' || (video.category || 'General') === selectedCategory;
    const searchMatch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        (video.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return categoryMatch && searchMatch;
  });

  return (
    <div id="watch-earn-container" className="space-y-8 animate-fade-in">
      
      {/* Search and Filters Header Banner */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${
        darkMode 
          ? 'bg-slate-900/60 border-slate-800/85 backdrop-blur-md' 
          : 'bg-white border-slate-100 shadow-sm'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
              Watch Premium Videos & Earn Cash
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select any premium eligible video clip. Let the timer complete to load rewards directly to your UPI/Bank-ready wallet.
            </p>
          </div>

          {/* Search box */}
          <div className="relative max-w-sm w-full">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Search className="h-4.5 w-4.5" />
            </span>
            <input
              id="search-videos-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search premium videos..."
              className={`w-full pl-10 pr-4 py-2 rounded-xl text-sm placeholder-slate-400 focus:outline-none border ${
                darkMode
                  ? 'bg-slate-900/60 border-slate-800 text-white focus:border-blue-500'
                  : 'bg-slate-50 border-blue-100 text-slate-800 focus:border-blue-500'
              }`}
            />
          </div>
        </div>

        {/* Categories Tab selector */}
        <div className="flex flex-wrap items-center gap-2 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800/40">
          {categories.map((cat) => (
            <button
              id={`filter-cat-${cat}`}
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                  : darkMode
                    ? 'bg-slate-900/80 text-slate-400 border border-slate-800 hover:text-white hover:border-slate-700'
                    : 'bg-slate-100 text-slate-600 border border-slate-200/50 hover:bg-slate-200/50 hover:text-blue-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Video Gallery Grid */}
      {loading ? (
        <div className="py-24 text-center space-y-4">
          <Loader2 className="h-10 w-10 animate-spin text-blue-500 mx-auto" />
          <p className="text-sm text-slate-500">Loading premium videos. Please wait...</p>
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-800 rounded-3xl">
          <Tv className="h-12 w-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">No premium videos found in this category.</p>
        </div>
      ) : (
        <div id="video-gallery-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVideos.map((video) => (
            <div
              id={`video-card-${video.id}`}
              key={video.id}
              className={`group flex flex-col rounded-3xl overflow-hidden border transition-all duration-300 ${
                darkMode 
                  ? 'bg-slate-900/60 border-slate-800/85 hover:bg-slate-900/80 bg-slate-950/40 hover:shadow-md' 
                  : 'bg-white border-slate-100 shadow-sm hover:shadow-md hover:bg-slate-50/35'
              }`}
            >
              {/* Thumbnail Container */}
              <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-slate-950/40 group-hover:bg-slate-950/20 transition-colors flex items-center justify-center">
                  <div className="h-12 w-12 rounded-full bg-blue-600/90 border border-white/20 text-white flex items-center justify-center shadow-lg transform translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                    <Play className="h-5.5 w-5.5 fill-white ml-0.5" />
                  </div>
                </div>

                {/* Reward Tag */}
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-bold font-mono tracking-wide shadow-md flex items-center gap-1">
                  <Award className="h-3.5 w-3.5" />
                  <span>+{formatCurrency(video.reward)}</span>
                </div>

                {/* Duration Tag */}
                <div className="absolute bottom-3 left-3 px-2 py-0.5 rounded-md bg-slate-950/80 text-[10px] font-mono font-semibold text-white tracking-wide border border-slate-800">
                  {video.duration}s
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-blue-500 font-semibold bg-blue-500/10 px-2 py-0.5 rounded-md">
                    {video.category || 'General'}
                  </span>
                  <h3 className="text-sm sm:text-base font-display font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                    {video.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {video.description || 'Watch completely to earn flat rewards deposited instantly into your balance.'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800/40">
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Eye className="h-4 w-4" /> {video.views} watched
                  </span>

                  <button
                    id={`btn-watch-${video.id}`}
                    onClick={() => handleStartWatching(video)}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs tracking-wide transition-all shadow-md shadow-blue-500/10 hover:shadow-blue-500/15"
                  >
                    Watch Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Theater Mode Video Player Modal (Glassmorphism) */}
      {activeVideo && (
        <div id="video-theater-modal" className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-4xl glass-dark border border-slate-800/80 rounded-3xl overflow-hidden shadow-2xl relative">
            
            {/* Header controls */}
            <div className="p-4 sm:p-5 border-b border-slate-800/80 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 animate-pulse">
                  <Tv className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-display font-bold text-white line-clamp-1">
                    {activeVideo.title}
                  </h3>
                  <p className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                    <Clock className="h-3.5 w-3.5" /> Complete reward window: {activeVideo.duration}s
                  </p>
                </div>
              </div>

              <button
                id="close-theater-btn"
                onClick={handleClosePlayer}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                aria-label="Close Player"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Video Canvas Sandbox */}
            <div className="aspect-video w-full bg-slate-950 flex items-center justify-center relative">
              <iframe
                id="theater-video-iframe"
                src={`${activeVideo.videoUrl}?autoplay=1&controls=1&rel=0&modestbranding=1`}
                title={activeVideo.title}
                className="w-full h-full border-0 absolute inset-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              ></iframe>

              {/* Progress/Countdown floating overlay */}
              {!isFinished && !claimSuccess && (
                <div className="absolute top-4 left-4 glass-dark px-3.5 py-1.5 rounded-xl border border-blue-500/30 flex items-center gap-2 text-white font-mono text-sm tracking-wide shadow-xl select-none">
                  <span className="h-2 w-2 rounded-full bg-blue-500 animate-ping"></span>
                  <span>Rewarding in: {countdown}s</span>
                </div>
              )}
            </div>

            {/* Footer Claim Rewards Controls */}
            <div className="p-5 sm:p-6 bg-slate-900/60 border-t border-slate-800/80">
              {/* Countdown Progress Slider */}
              {!isFinished && !claimSuccess && (
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between items-center text-xs font-mono font-medium text-slate-400">
                    <span>Video Completion Track</span>
                    <span>{Math.round(((activeVideo.duration - countdown) / activeVideo.duration) * 100)}% Complete</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-1000 ease-linear" 
                      style={{ width: `${((activeVideo.duration - countdown) / activeVideo.duration) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Main Actions Box */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono tracking-wider uppercase text-emerald-400 font-bold">Reward Pool</span>
                  <div className="text-xl sm:text-2xl font-mono font-bold text-white flex items-center gap-1.5">
                    <Award className="h-6 w-6 text-emerald-400" />
                    <span>{formatCurrency(activeVideo.reward)} Payout</span>
                  </div>
                </div>

                <div>
                  {claimSuccess ? (
                    <div className="flex items-center gap-2 py-2 px-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-sm font-semibold">
                      <CheckCircle2 className="h-5 w-5" />
                      <span>Rupees credited to wallet!</span>
                    </div>
                  ) : errorMsg ? (
                    <div className="flex items-center gap-2 py-2 px-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-sm font-semibold">
                      <AlertCircle className="h-5 w-5 animate-pulse" />
                      <span>{errorMsg}</span>
                    </div>
                  ) : isFinished ? (
                    <button
                      id="claim-video-reward-btn"
                      disabled={claiming}
                      onClick={handleClaimReward}
                      className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 active:scale-[0.98] text-white font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/35 flex items-center justify-center gap-2 animate-bounce"
                    >
                      {claiming ? (
                        <>
                          <Loader2 className="h-4.5 w-4.5 animate-spin" />
                          <span>Crediting balance...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4.5 w-4.5 text-yellow-300 animate-pulse" />
                          <span>Claim {formatCurrency(activeVideo.reward)} Reward</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="text-xs text-slate-500 border border-slate-800/80 px-4 py-2.5 rounded-xl bg-slate-950/40">
                      🔒 Earn button unlocks when timer hits 0s. Keep watching!
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
