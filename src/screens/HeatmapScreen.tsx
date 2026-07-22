import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ApiService } from '../services/ApiService';
import { useApp } from '../context/AppContext';
import { Radio } from 'lucide-react';

export function HeatmapScreen() {
  const { location } = useApp();
  const [heatmapData, setHeatmapData] = useState<{ lat: number; lng: number; weight: number; type: string }[]>([]);
  const [stats, setStats] = useState({ sos: 0, supply: 0, users: 0 });

  useEffect(() => {
    let mounted = true;
    const fetchHeatmap = async () => {
      try {
        const data = await ApiService.getHeatmapData();
        if (mounted) {
          setHeatmapData(data);
          setStats({
            sos: data.filter(d => d.type === 'sos').length,
            supply: data.filter(d => d.type === 'supply').length,
            users: data.filter(d => d.type === 'user').length
          });
        }
      } catch (err) {
        console.error('Error fetching heatmap:', err);
      }
    };
    
    fetchHeatmap();
    const interval = setInterval(fetchHeatmap, 15000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const defaultCenter = location || { lat: 37.42, lng: -122.08 };

  const getColor = (type: string) => {
    if (type === 'sos') return '#ef4444'; // Red
    if (type === 'supply') return '#3b82f6'; // Blue for general/medical supply
    if (type === 'user') return '#8b4513'; // Brown for user density
    return '#3b82f6';
  };

  return (
    <div className="w-full h-full relative z-0 p-2 sm:p-4">
      <div className="w-full h-full rounded-3xl overflow-hidden relative shadow-2xl p-[3px] bg-gradient-to-br from-blue-500 via-white/50 to-orange-500 backdrop-blur-md">
        <div className="w-full h-full rounded-[21px] overflow-hidden bg-white/80 dark:bg-slate-800/80 relative">
          
          {/* Stats Overlay */}
          <div className="absolute top-4 left-4 right-4 z-[1000] flex flex-wrap gap-2 pointer-events-none">
            <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 flex items-center gap-2 pointer-events-auto">
              <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></div>
              <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{stats.sos} SOS</span>
            </div>
            <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 flex items-center gap-2 pointer-events-auto">
              <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></div>
              <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{stats.supply} Supplies</span>
            </div>
            <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 flex items-center gap-2 pointer-events-auto">
              <div className="w-3 h-3 rounded-full bg-[#8b4513] shadow-[0_0_8px_rgba(139,69,19,0.6)]"></div>
              <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{stats.users} Users</span>
            </div>
            
            <div className="ml-auto bg-emerald-50 dark:bg-emerald-900/30 px-4 py-2 rounded-2xl shadow-lg border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 pointer-events-auto">
              <Radio size={16} className="text-emerald-600 dark:text-emerald-400 animate-pulse" />
              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">Live</span>
            </div>
          </div>

          <MapContainer 
            center={[defaultCenter.lat, defaultCenter.lng]} 
            zoom={13} 
            style={{ width: '100%', height: '100%' }}
            zoomControl={false}
          >
            <ZoomControl position="bottomright" />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {/* Heatmap Layer Architecture Prepared */}
            {/* Displaying simple radius circles for now to visualize weights until a dedicated leaflet.heat plugin is integrated */}
            {heatmapData.map((point, idx) => (
              <CircleMarker
                key={idx}
                center={[point.lat, point.lng]}
                radius={point.weight * (point.type === 'user' ? 8 : 15)}
                pathOptions={{ 
                  color: 'transparent', 
                  fillColor: getColor(point.type), 
                  fillOpacity: point.type === 'user' ? 0.2 : 0.4 
                }}
              />
            ))}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
