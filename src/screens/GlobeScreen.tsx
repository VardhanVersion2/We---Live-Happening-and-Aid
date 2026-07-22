import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import { useApp } from '../context/AppContext';
import { ApiService, GlobeMessage } from '../services/ApiService';
import { Send, MapPin, Smile } from 'lucide-react';

const createGlobeIcon = () => new L.DivIcon({
  className: 'bg-transparent border-none',
  html: `<div class="w-8 h-8 bg-purple-600 rounded-full border-2 border-white shadow-lg ml-[-16px] mt-[-16px] flex items-center justify-center"><div class="w-2 h-2 bg-white rounded-full"></div></div>`,
  iconSize: [0, 0]
});

export function GlobeScreen() {
  const { location, username } = useApp();
  const [messages, setMessages] = useState<GlobeMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [includeLocation, setIncludeLocation] = useState(false);

  const fetchMessages = async () => {
    const data = await ApiService.getGlobeMessages();
    setMessages(data);
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSend = async () => {
    if (!newMessage.trim() || !username) return;
    const lat = includeLocation && location ? location.lat : null;
    const lng = includeLocation && location ? location.lng : null;
    await ApiService.postGlobeMessage(newMessage, username, lat, lng);
    setNewMessage('');
    setIncludeLocation(false);
    fetchMessages();
  };

  const handleReact = async (id: string, emoji: string) => {
    await ApiService.reactToGlobeMessage(id, emoji);
    fetchMessages();
  };

  const mapCenter = location || { lat: 20, lng: 0 };

  return (
    <div className="w-full h-full relative z-0 flex flex-col md:flex-row p-2 sm:p-4 gap-4">
      {/* Map Section */}
      <div className="w-full md:w-1/2 h-1/2 md:h-full rounded-3xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-700 relative">
        <MapContainer 
          center={[mapCenter.lat, mapCenter.lng]} 
          zoom={2} 
          style={{ width: '100%', height: '100%' }}
          zoomControl={false}
        >
          <ZoomControl position="bottomright" />
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {messages.map((msg) => msg.latitude && msg.longitude ? (
            <Marker key={msg.id} position={[msg.latitude, msg.longitude]} icon={createGlobeIcon()}>
              <Popup className="rounded-2xl border-none">
                <div className="p-2 min-w-[150px]">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100">{msg.username}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{msg.message}</p>
                </div>
              </Popup>
            </Marker>
          ) : null)}
        </MapContainer>
      </div>

      {/* Chat Section */}
      <div className="w-full md:w-1/2 h-1/2 md:h-full bg-white dark:bg-slate-800 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-700">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white" style={{ fontFamily: "'Playfair Display', serif" }}>Global Community</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Share your thoughts and connect worldwide.</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {messages.map((msg) => (
            <div key={msg.id} className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/50">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">{msg.username}</span>
                  {msg.latitude && <MapPin size={12} className="text-blue-500" />}
                </div>
                <span className="text-[10px] text-slate-400">{new Date(msg.timestamp).toLocaleTimeString()}</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 mb-3">{msg.message}</p>
              
              <div className="flex flex-wrap gap-2">
                {['👍', '❤️', '🙏', '👀'].map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => handleReact(msg.id, emoji)}
                    className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded-full text-xs hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    <span>{emoji}</span>
                    {msg.reactions && msg.reactions[emoji] > 0 && (
                      <span className="text-slate-500 font-semibold">{msg.reactions[emoji]}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2 mb-2">
            <button
              onClick={() => setIncludeLocation(!includeLocation)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${includeLocation ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}
            >
              <MapPin size={14} /> Include Location
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Share an update or opinion..."
              className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={handleSend}
              disabled={!newMessage.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-3 rounded-xl transition-colors flex items-center justify-center"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
