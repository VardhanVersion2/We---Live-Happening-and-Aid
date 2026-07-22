import React, { useEffect, useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { MapScreen } from './MapScreen';
import { SosScreen } from './SosScreen';
import { FoodScreen } from './FoodScreen';
import { HeatmapScreen } from './HeatmapScreen';
import { GlobeScreen } from './GlobeScreen';
import { useApp } from '../context/AppContext';
import { ApiService, AppNotification } from '../services/ApiService';
import { Radio, AlertTriangle, Navigation, X, Share2, Moon, Sun, Download, MessageCircle, Bell } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

export function HomeScreen() {
  const { locationError, activeTab, setActiveTab, location, setFollowedDestination, isDarkMode, toggleDarkMode } = useApp();
  const [liveCount, setLiveCount] = useState<number>(1);
  const [alertHistory, setAlertHistory] = useState<AppNotification[]>([]);
  const [activePopups, setActivePopups] = useState<AppNotification[]>([]);
  const [seenNotifIds, setSeenNotifIds] = useState<Set<string>>(new Set());
  const [showShareModal, setShowShareModal] = useState(false);
  const [showAlertBox, setShowAlertBox] = useState(false);

  useEffect(() => {
    // Request Notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const playAlertSound = (type: 'sos' | 'supply') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      if (type === 'sos') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
        oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
      } else {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
        oscillator.frequency.linearRampToValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
        gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      }
      
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + (type === 'sos' ? 0.5 : 0.3));
    } catch (e) {
      console.warn('Audio play failed', e);
    }
  };

  const showPushNotification = (notif: AppNotification) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('We Alert', {
        body: notif.message,
        icon: '/logo.png'
      });
    }
  };

  useEffect(() => {
    let mounted = true;
    const fetchRealtimeData = async () => {
      try {
        const count = await ApiService.getLiveCount();
        if (mounted) setLiveCount(count);

        if (location) {
          const notifs = await ApiService.getNotifications(location.lat, location.lng);
          if (mounted) {
            // Update history with all currently active ones
            setAlertHistory(notifs);
            
            // Check for new notifications
            const newNotifs = notifs.filter(n => !seenNotifIds.has(n.id));
            if (newNotifs.length > 0) {
              const hasSos = newNotifs.some(n => n.type === 'SOS');
              playAlertSound(hasSos ? 'sos' : 'supply');
              newNotifs.forEach(showPushNotification);
              
              setSeenNotifIds(prev => {
                const updated = new Set(prev);
                newNotifs.forEach(n => updated.add(n.id));
                return updated;
              });

              setActivePopups(prev => [...prev, ...newNotifs]);

              // Automatically remove from popups after 60 seconds (1 minute)
              newNotifs.forEach(notif => {
                setTimeout(() => {
                  if (mounted) {
                    setActivePopups(prev => prev.filter(p => p.id !== notif.id));
                  }
                }, 60000);
              });
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchRealtimeData();
    const intervalId = setInterval(fetchRealtimeData, 10000);
    return () => {
      mounted = false;
      clearInterval(intervalId);
    };
  }, [location, seenNotifIds]);

  const handleFollowAlert = (notif: AppNotification) => {
    setFollowedDestination({
      lat: notif.latitude,
      lng: notif.longitude,
      name: 'Emergency SOS'
    });
    setActiveTab('map');
    setShowAlertBox(false);
  };

  const handleDismissNotification = (id: string) => {
    setActivePopups(prev => prev.filter(n => n.id !== id));
  };

  const handleShare = () => {
    setShowShareModal(true);
  };

  const handleDownloadQR = () => {
    const canvas = document.getElementById('qr-code') as HTMLCanvasElement;
    if (canvas) {
      const pngUrl = canvas.toDataURL('image/png').replace('image/png', 'image/octet-stream');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = 'We-App-QR.png';
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Saved to Gallery', {
          body: 'QR Code saved to your device.',
          icon: '/logo.png'
        });
      } else {
        alert('QR Code saved to gallery!');
      }
    }
  };

  const handleWhatsAppShare = () => {
    const url = window.location.href;
    const text = encodeURIComponent(`Join me on We, the emergency and resource mapping app: ${url}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-50 overflow-hidden relative transition-colors duration-300">
      {/* Header */}
      <header className="h-16 flex items-center justify-between px-6 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 z-50 shrink-0 transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#0B2149] flex items-center justify-center relative shadow-sm">
            <img 
              src="/logo.png" 
              alt="Logo"
              className="w-full h-full object-cover z-10"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextElementSibling?.classList.remove('hidden');
              }}
            />
            {/* Fallback SVG */}
            <div className="hidden absolute inset-0 bg-[#0B2149] flex items-center justify-center">
               <div className="relative w-full h-full scale-[0.6]">
                 <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
                    <defs>
                      <linearGradient id="tricolor_home" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#25A5F5" />
                        <stop offset="50%" stopColor="#FFFFFF" />
                        <stop offset="100%" stopColor="#68B936" />
                      </linearGradient>
                    </defs>
                    {/* W shape */}
                    <path d="M 20 30 L 35 70 L 50 40 L 65 70 L 80 30" fill="none" stroke="url(#tricolor_home)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
                 </svg>
               </div>
            </div>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-800 dark:text-white" style={{ fontFamily: "'Playfair Display', serif" }}>We</h1>
          {locationError && (
            <span className="ml-4 px-3 py-1 bg-red-50 text-red-700 text-xs font-medium rounded-full uppercase tracking-wider hidden sm:inline-block">Location Error</span>
          )}
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-full text-xs font-semibold border border-emerald-200 dark:border-emerald-500/30">
            <Radio size={14} className="animate-pulse" />
            <span>{liveCount} Live</span>
          </div>
          <button 
            onClick={() => setShowAlertBox(true)}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors relative"
            title="Alerts"
          >
            <Bell size={18} />
            {alertHistory.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
            )}
          </button>
          <button 
            onClick={handleShare}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
            title="Share App"
          >
            <Share2 size={18} />
          </button>
          <button 
            onClick={toggleDarkMode}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
            title="Toggle Theme"
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="text-right hidden sm:block ml-2">
            <p className="text-sm font-medium">{useApp().username}</p>
            <p className="text-[10px] text-slate-500 font-mono">ID: {useApp().deviceId?.slice(0, 8) || '...'}</p>
          </div>
        </div>
      </header>

      {/* Notifications Overlay on Home Screen */}
      {activePopups.length > 0 && (
        <div className="absolute top-16 left-0 right-0 z-40 p-4 pointer-events-none flex gap-3 overflow-x-auto snap-x snap-mandatory hide-scrollbar">
          {activePopups.map(notif => (
            <div key={notif.id} className="min-w-[85vw] sm:min-w-[400px] snap-center snap-always bg-white/80 dark:bg-slate-800/90 backdrop-blur-md border-l-4 border-red-500 p-4 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] pointer-events-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in slide-in-from-top-4 fade-in duration-300">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-full mt-1 sm:mt-0 ${notif.type === 'SOS' ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'}`}>
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{notif.message}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{notif.distance} away • {notif.timestamp}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleFollowAlert(notif)}
                  className="flex-1 sm:flex-none bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Navigation size={14} /> Navigate
                </button>
                <button 
                  onClick={() => handleDismissNotification(notif.id)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 relative flex flex-col sm:flex-row overflow-hidden">
        <div className="flex-1 relative overflow-y-auto sm:overflow-hidden flex flex-col">
          {activeTab === 'map' && <MapScreen />}
          {activeTab === 'sos' && <SosScreen />}
          {activeTab === 'food' && <FoodScreen />}
          {activeTab === 'heatmap' && <HeatmapScreen />}
          {activeTab === 'globe' && <GlobeScreen />}
        </div>
      </main>

      <div className="shrink-0 z-50 relative">
        <BottomNav currentTab={activeTab} onChange={setActiveTab} />
      </div>

      {showAlertBox && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center px-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col relative animate-in fade-in zoom-in duration-200 max-h-[80vh]">
            <button 
              onClick={() => setShowAlertBox(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
            >
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6" style={{ fontFamily: "'Playfair Display', serif" }}>Alert History</h3>
            
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
              {alertHistory.length === 0 ? (
                <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">No recent alerts.</p>
              ) : (
                alertHistory.map(notif => (
                  <div key={notif.id} className="bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/50 p-4 rounded-2xl flex flex-col gap-2">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-full shrink-0 ${notif.type === 'SOS' ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'}`}>
                        <AlertTriangle size={16} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{notif.message}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{notif.distance} away • {notif.timestamp}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleFollowAlert(notif)}
                      className="w-full mt-2 bg-blue-600 dark:bg-blue-500 hover:bg-blue-700 dark:hover:bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Navigation size={14} /> Show on Map
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showShareModal && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center px-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setShowShareModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
            >
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>Share We</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center mb-6">Scan this QR code to join the emergency network.</p>
            
            <div className="bg-white p-4 rounded-2xl shadow-sm mb-6 border border-slate-100">
              <QRCodeCanvas 
                id="qr-code"
                value={window.location.href} 
                size={200}
                level="H"
                includeMargin={true}
              />
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={handleWhatsAppShare}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <MessageCircle size={18} /> WhatsApp
              </button>
              <button
                onClick={handleDownloadQR}
                className="flex-1 bg-blue-600 dark:bg-blue-500 hover:bg-blue-700 dark:hover:bg-blue-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <Download size={18} /> Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
