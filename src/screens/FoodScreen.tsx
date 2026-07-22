import React, { useEffect, useState } from 'react';
import { MessageSquare, Plus, Navigation, X } from 'lucide-react';
import { ApiService, DistributionPost } from '../services/ApiService';
import { useApp } from '../context/AppContext';

export function FoodScreen() {
  const { username, location, setFollowedDestination, setActiveTab } = useApp();
  const [distributions, setDistributions] = useState<DistributionPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('500m');
  const [showModal, setShowModal] = useState(false);
  const [postMessage, setPostMessage] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchDist = async () => {
      setLoading(true);
      try {
        const data = await ApiService.getDistributions(range);
        if (mounted) setDistributions(data);
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchDist();
    return () => { mounted = false; };
  }, [range]);

  const handlePost = async () => {
    if (!postMessage.trim() || !location || !username) return;
    setPosting(true);
    try {
      await ApiService.postDistribution({
        message: postMessage.trim(),
        lat: location.lat,
        lng: location.lng,
        username
      });
      const data = await ApiService.getDistributions(range);
      setDistributions(data);
      setShowModal(false);
      setPostMessage('');
    } catch (err) {
      console.error(err);
    } finally {
      setPosting(false);
    }
  };

  const handleFollow = (dist: DistributionPost) => {
    setFollowedDestination({ lat: dist.latitude, lng: dist.longitude, name: dist.providerName });
    setActiveTab('map');
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    const words = text.trim().split(/\s+/);
    if (words.length <= 100) {
      setPostMessage(text);
    }
  };

  return (
    <div className="w-full h-full p-4 md:p-6 pb-24 overflow-y-auto bg-slate-50 dark:bg-slate-900 relative z-0 transition-colors duration-300">
      <div className="max-w-xl mx-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight" style={{ fontFamily: "'Playfair Display', serif" }}>Supplies</h2>
          <button className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center m3-shadow text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors">
            <MessageSquare size={20} />
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 mb-6">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Range:</span>
          <div className="flex bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-xl">
            {['100m', '200m', '500m', '1km'].map(r => (
              <button 
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${range === r ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 m3-shadow' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex flex-col gap-4">
            {[1, 2].map((i) => <div key={i} className="w-full h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />)}
          </div>
        ) : distributions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500 dark:text-slate-400">No distributions in this range.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {distributions.map((dist) => (
              <div key={dist.id} className="p-5 rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 m3-shadow flex flex-col gap-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-700 dark:text-blue-400 font-bold">
                      {dist.providerName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-white">{dist.providerName}</h3>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">{dist.timestamp} • {dist.distance} away</p>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                  {dist.message}
                </p>
                <div className="flex gap-2 mt-1">
                  <button 
                    onClick={() => handleFollow(dist)}
                    className="flex-1 bg-blue-600 dark:bg-blue-500 text-white py-2 rounded-xl text-xs font-semibold hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
                  >
                    <Navigation size={14} /> Follow Route
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button 
        onClick={() => setShowModal(true)}
        className="fixed bottom-24 right-6 w-14 h-14 bg-blue-600 dark:bg-blue-500 rounded-2xl shadow-[0_8px_16px_rgba(37,99,235,0.3)] flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-transform z-40"
      >
        <Plus size={28} />
      </button>

      {/* Post Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 glass-effect dark:bg-slate-900/80">
          <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl p-6 m3-shadow border border-slate-200 dark:border-slate-700 flex flex-col relative">
            <button 
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Announce Supply</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Sharing food or supplies? Let others nearby know. (Max 100 words)</p>
            
            <textarea
              value={postMessage}
              onChange={handleMessageChange}
              placeholder="E.g. We have hot meals and blankets available for the next 3 hours..."
              className="w-full h-32 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
            />
            <div className="text-[10px] text-right text-slate-400 mb-4">
              {postMessage.trim().split(/\s+/).filter(Boolean).length}/100 words
            </div>
            
            <button
              onClick={handlePost}
              disabled={!postMessage.trim() || posting}
              className="w-full bg-blue-600 dark:bg-blue-500 disabled:bg-blue-300 dark:disabled:bg-blue-800 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {posting ? 'Posting...' : 'Post Distribution'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
