
import React, { useState, useEffect, useMemo } from 'react';
import ChartIcon from './icons/ChartIcon';
import UsersIcon from './icons/UsersIcon';
import ShareIcon from './icons/ShareIcon';
import HeartIcon from './icons/HeartIcon';
import FireIcon from './icons/FireIcon';
import CrownIcon from './icons/CrownIcon';
import { JournalEntry } from '../types';

// --- Types & Mock Data Generators ---

interface CommunityPost {
  id: number;
  author: string;
  text: string;
  likes: number;
  isLiked: boolean;
  gradient: string;
}

const mockCommunityPosts = (): Promise<CommunityPost[]> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        { id: 1, author: 'Sarah_W', text: 'I am learning to trust the journey, even when I do not understand it.', likes: 124, isLiked: false, gradient: 'from-green-400 to-cyan-500' },
        { id: 2, author: 'PeaceSeeker', text: 'My peace is my priority.', likes: 89, isLiked: true, gradient: 'from-purple-400 to-pink-500' },
        { id: 3, author: 'DailyZen', text: 'I breathe in confidence and exhale fear.', likes: 256, isLiked: false, gradient: 'from-orange-400 to-red-500' },
        { id: 4, author: 'AlexJ', text: 'Small steps are still progress.', likes: 45, isLiked: false, gradient: 'from-blue-400 to-indigo-500' },
      ]);
    }, 1500); // Simulate network delay
  });
};

// --- Components ---

const Badge: React.FC<{ label: string; icon: React.ReactNode; color: string; glowing?: boolean }> = ({ label, icon, color, glowing }) => (
  <div className={`relative flex flex-col items-center justify-center p-3 rounded-xl bg-white/50 dark:bg-gray-800/50 border border-white/20 shadow-sm transition-all duration-500 ${glowing ? 'animate-pulse ring-2 ring-offset-2 ring-offset-transparent ' + color : ''}`}>
    <div className={`mb-2 p-2 rounded-full ${glowing ? 'bg-white/20' : 'bg-transparent'}`}>
        {icon}
    </div>
    <span className="text-xs font-bold text-center text-slate-700 dark:text-slate-300">{label}</span>
    {glowing && (
      <div className="absolute inset-0 rounded-xl bg-gradient-to-tr from-transparent via-white/10 to-transparent animate-shimmer pointer-events-none" />
    )}
  </div>
);

// Simple SVG Pie Chart
const PieChart: React.FC<{ data: { label: string; value: number; color: string }[] }> = ({ data }) => {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let currentAngle = 0;
  
  // If no data, show a placeholder
  if (total === 0) {
      return (
          <div className="w-32 h-32 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs text-gray-400">
              No Data
          </div>
      );
  }

  return (
    <div className="relative w-32 h-32">
      <svg viewBox="0 0 32 32" className="transform -rotate-90 w-full h-full">
        {data.map((item, index) => {
          const sliceAngle = (item.value / total) * 360;
          const x1 = 16 + 16 * Math.cos((Math.PI / 180) * currentAngle);
          const y1 = 16 + 16 * Math.sin((Math.PI / 180) * currentAngle);
          const x2 = 16 + 16 * Math.cos((Math.PI / 180) * (currentAngle + sliceAngle));
          const y2 = 16 + 16 * Math.sin((Math.PI / 180) * (currentAngle + sliceAngle));
          
          const largeArcFlag = sliceAngle > 180 ? 1 : 0;
          
          const pathData = `M 16 16 L ${x1} ${y1} A 16 16 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
          
          const path = (
             <path
              key={index}
              d={pathData}
              fill={item.color}
              className="transition-all duration-300 hover:opacity-80 cursor-pointer"
            >
                <title>{item.label}: {item.value}</title>
            </path>
          );
          currentAngle += sliceAngle;
          return path;
        })}
        <circle cx="16" cy="16" r="8" className="fill-gray-50 dark:fill-gray-900" />
      </svg>
       <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{total} Entries</span>
       </div>
    </div>
  );
};

// Simple SVG Line Chart
const LineChart: React.FC<{ points: number[] }> = ({ points }) => {
    const height = 60;
    const width = 200;
    const max = Math.max(...points, 5);
    const min = 0;
    
    const polylinePoints = points.map((p, i) => {
        const x = (i / (points.length - 1)) * width;
        const y = height - ((p - min) / (max - min)) * height;
        return `${x},${y}`;
    }).join(' ');

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
            <polyline
                fill="none"
                stroke="#06b6d4"
                strokeWidth="3"
                points={polylinePoints}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="drop-shadow-md"
            />
            {points.map((p, i) => {
                const x = (i / (points.length - 1)) * width;
                const y = height - ((p - min) / (max - min)) * height;
                return (
                     <circle key={i} cx={x} cy={y} r="3" className="fill-cyan-100 stroke-cyan-500 stroke-2" />
                );
            })}
        </svg>
    );
};

// --- Main Widget ---

const InsightsWidget: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'analytics' | 'community'>('analytics');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [showPrivacyToast, setShowPrivacyToast] = useState(false);
  const [journalData, setJournalData] = useState<JournalEntry[]>([]);

  // Check for privacy toast on mount
  useEffect(() => {
    const hasSeen = sessionStorage.getItem('hasSeenPrivacyToast');
    if (!hasSeen) {
      setShowPrivacyToast(true);
      sessionStorage.setItem('hasSeenPrivacyToast', 'true');
      setTimeout(() => setShowPrivacyToast(false), 4000);
    }
  }, []);

  // Load Journal Data for Analytics
  useEffect(() => {
    const saved = localStorage.getItem('journal_entries');
    if (saved) {
        setJournalData(JSON.parse(saved));
    }
  }, []);

  // Fetch Community Posts when tab changes
  useEffect(() => {
    if (activeTab === 'community' && posts.length === 0) {
      setLoadingPosts(true);
      mockCommunityPosts().then(data => {
        setPosts(data);
        setLoadingPosts(false);
      });
    }
  }, [activeTab, posts.length]);

  // Process Analytics Data
  const moodChartData = useMemo(() => {
      const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      journalData.forEach(e => {
          if(e.moodScore) counts[e.moodScore] = (counts[e.moodScore] || 0) + 1;
      });
      return [
          { label: 'Happy', value: counts[5] + counts[4], color: '#34d399' }, // green-400
          { label: 'Neutral', value: counts[3], color: '#94a3b8' }, // slate-400
          { label: 'Sad', value: counts[2] + counts[1], color: '#f87171' }, // red-400
      ].filter(d => d.value > 0);
  }, [journalData]);

  // Mock Streak Data (would normally come from db history)
  const streakData = [2, 3, 5, 4, 7, 8, 12];

  const handleShare = async (post: CommunityPost) => {
    const shareData = {
        title: 'AffirmFlow',
        text: `"${post.text}" - Shared via AffirmFlow`,
        url: 'https://affirmflow.app'
    };

    if (navigator.share) {
        try {
            await navigator.share(shareData);
        } catch (err) {
            console.log('Share canceled');
        }
    } else {
        alert('Sharing is not supported on this browser environment.\n\nCopied to clipboard!');
        navigator.clipboard.writeText(shareData.text);
    }
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 rounded-3xl shadow-xl overflow-hidden border border-white/20 w-full min-h-[400px] flex flex-col">
      
      {/* Custom Tab Bar */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex-1 py-4 text-sm font-bold flex items-center justify-center space-x-2 transition-all relative ${activeTab === 'analytics' ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-400'}`}
        >
          <ChartIcon className="w-5 h-5" />
          <span>Analytics</span>
          {activeTab === 'analytics' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-500 rounded-t-full" />}
        </button>
        <button
          onClick={() => setActiveTab('community')}
          className={`flex-1 py-4 text-sm font-bold flex items-center justify-center space-x-2 transition-all relative ${activeTab === 'community' ? 'text-green-500' : 'text-gray-400'}`}
        >
          <UsersIcon className="w-5 h-5" />
          <span>Community</span>
           {activeTab === 'community' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-500 rounded-t-full" />}
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-grow p-4 overflow-y-auto bg-gray-50 dark:bg-gray-900/50">
        
        {/* ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <div className="space-y-6 animate-slide-up">
            
            {/* Mood Trends */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center justify-between">
                    Mood Distribution
                    <span className="text-xs font-normal bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">All Time</span>
                </h3>
                <div className="flex items-center justify-around">
                    <PieChart data={moodChartData} />
                    <div className="space-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                         <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-green-400 mr-2"></span>Positive</div>
                         <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-slate-400 mr-2"></span>Neutral</div>
                         <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-red-400 mr-2"></span>Challenging</div>
                    </div>
                </div>
            </div>

            {/* Streak Chart */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Streak History</h3>
                <div className="h-24 w-full flex items-center">
                    <LineChart points={streakData} />
                </div>
                <div className="flex justify-between text-xs text-gray-400 mt-2 px-1">
                    <span>7 days ago</span>
                    <span>Today</span>
                </div>
            </div>

            {/* Badges */}
            <div>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-3 px-1">Achievements</h3>
                <div className="grid grid-cols-3 gap-3">
                    <Badge label="100 Plays" icon={<ShareIcon className="w-6 h-6 text-cyan-500" />} color="ring-cyan-400" glowing={true} />
                    <Badge label="7 Day Streak" icon={<FireIcon className="w-6 h-6 text-orange-500" />} color="ring-orange-400" glowing={true} />
                    <Badge label="Premium" icon={<CrownIcon className="w-6 h-6 text-yellow-500" />} color="ring-yellow-400" />
                </div>
            </div>
          </div>
        )}

        {/* COMMUNITY TAB */}
        {activeTab === 'community' && (
          <div className="space-y-4 animate-slide-up">
            {loadingPosts ? (
               <div className="space-y-4">
                   {[1,2,3].map(i => (
                       <div key={i} className="h-32 bg-gray-200 dark:bg-gray-800 rounded-2xl animate-pulse" />
                   ))}
               </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {posts.map(post => (
                        <div key={post.id} className={`relative rounded-2xl p-5 shadow-lg text-white bg-gradient-to-br ${post.gradient} flex flex-col justify-between min-h-[160px] transition-transform hover:scale-[1.02]`}>
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center space-x-2">
                                    <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">
                                        {post.author[0]}
                                    </div>
                                    <span className="text-xs font-bold opacity-90">@{post.author}</span>
                                </div>
                            </div>
                            
                            <p className="text-lg font-medium leading-snug shadow-black/10 drop-shadow-md">"{post.text}"</p>
                            
                            <div className="flex justify-between items-center mt-4 pt-3 border-t border-white/20">
                                <div className="flex items-center space-x-1 text-sm font-medium">
                                    <HeartIcon className="w-5 h-5" isFilled={post.isLiked} />
                                    <span>{post.likes}</span>
                                </div>
                                <button 
                                    onClick={() => handleShare(post)}
                                    className="flex items-center space-x-1 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full text-xs font-bold transition-colors"
                                >
                                    <ShareIcon className="w-4 h-4" />
                                    <span>Share as Reel</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            
             {/* Disclaimer */}
             <p className="text-center text-xs text-gray-400 mt-4 pb-2">
                 Community posts are anonymized for your privacy.
             </p>
          </div>
        )}
      </div>

      {/* Privacy Toast */}
      {showPrivacyToast && (
        <div className="absolute bottom-4 left-4 right-4 bg-slate-800 text-white text-xs p-4 rounded-xl shadow-2xl flex justify-between items-center animate-slide-up z-50">
           <span>🔒 Your data is stored locally on your device. Community insights are fully anonymized.</span>
           <button onClick={() => setShowPrivacyToast(false)} className="ml-3 text-cyan-400 font-bold">OK</button>
        </div>
      )}
    </div>
  );
};

export default InsightsWidget;
