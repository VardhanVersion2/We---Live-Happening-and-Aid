import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ApiService, ResourcePoint, DistributionPost } from '../services/ApiService';
import { useApp } from '../context/AppContext';
import { Navigation, X } from 'lucide-react';

const createUserIcon = () => new L.DivIcon({
  className: 'bg-transparent border-none',
  html: `<div class="w-12 h-12 bg-blue-600 rounded-full border-4 border-white flex items-center justify-center shadow-xl ml-[-24px] mt-[-24px]"><div class="w-3 h-3 bg-white rounded-full animate-pulse"></div></div>`,
  iconSize: [0, 0]
});

const createResourceIcon = (type: string, name: string) => new L.DivIcon({
  className: 'bg-transparent border-none',
  html: `<div class="bg-white dark:bg-slate-800 px-3 py-2 rounded-2xl flex items-center gap-2 m3-shadow whitespace-nowrap ml-[-50%] mt-[-50%]"><div class="w-4 h-4 rounded-full ${type === 'medical' ? 'bg-red-500' : 'bg-orange-500'}"></div><span class="text-xs font-medium text-slate-800 dark:text-slate-100">${name}</span></div>`,
  iconSize: [0, 0]
});

const createDestIcon = () => new L.DivIcon({
  className: 'bg-transparent border-none',
  html: `<div class="w-8 h-8 bg-green-500 rounded-full border-2 border-white shadow-lg ml-[-16px] mt-[-16px] flex items-center justify-center"><div class="w-2 h-2 bg-white rounded-full"></div></div>`,
  iconSize: [0, 0]
});

export function MapScreen() {
  const { location, deviceId, followedDestination, setFollowedDestination } = useApp();
  const [resources, setResources] = useState<ResourcePoint[]>([]);
  const [distributions, setDistributions] = useState<DistributionPost[]>([]);
  const [routeCoordinates, setRouteCoordinates] = useState<[number, number][]>([]);
  const [routeDistance, setRouteDistance] = useState<number | null>(null);
  const [routeDuration, setRouteDuration] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      ApiService.getResources('medical'),
      ApiService.getDistributions('5km')
    ]).then(([meds, dists]) => {
      if (mounted) {
        setResources(meds);
        setDistributions(dists);
      }
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (location && followedDestination) {
      // Fetch route from OSRM API for accurate navigation paths
      const fetchRoute = async () => {
        try {
          const url = `https://router.project-osrm.org/route/v1/driving/${location.lng},${location.lat};${followedDestination.lng},${followedDestination.lat}?overview=full&geometries=geojson`;
          const response = await fetch(url);
          const data = await response.json();
          if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            // OSRM returns coordinates as [lon, lat], leaflet polyline needs [lat, lon]
            const route = data.routes[0];
            const coords = route.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]] as [number, number]);
            setRouteCoordinates(coords);
            setRouteDistance(route.distance);
            setRouteDuration(route.duration);
          } else {
            setRouteCoordinates([[location.lat, location.lng], [followedDestination.lat, followedDestination.lng]]);
            setRouteDistance(null);
            setRouteDuration(null);
          }
        } catch (err) {
          console.error("Routing error:", err);
          setRouteCoordinates([[location.lat, location.lng], [followedDestination.lat, followedDestination.lng]]);
          setRouteDistance(null);
          setRouteDuration(null);
        }
      };
      fetchRoute();
    } else {
      setRouteCoordinates([]);
      setRouteDistance(null);
      setRouteDuration(null);
    }
  }, [location, followedDestination]);

  useEffect(() => {
    if (!location || !deviceId) return;
    ApiService.updateLocation(location.lat, location.lng, deviceId);
    const intervalId = setInterval(() => {
      ApiService.updateLocation(location.lat, location.lng, deviceId);
    }, 20000);
    return () => clearInterval(intervalId);
  }, [location, deviceId]);

  const defaultCenter = location || { lat: 37.42, lng: -122.08 };

  return (
    <div className="w-full h-full relative z-0 p-2 sm:p-4">
      <div className="w-full h-full rounded-3xl overflow-hidden relative shadow-2xl p-[3px] bg-gradient-to-br from-blue-500 via-white/50 to-orange-500 backdrop-blur-md">
        <div className="w-full h-full rounded-[21px] overflow-hidden bg-white/80 dark:bg-slate-800/80 relative">
          <MapContainer 
            center={[defaultCenter.lat, defaultCenter.lng]} 
            zoom={14} 
            style={{ width: '100%', height: '100%' }}
            zoomControl={false}
          >
        <ZoomControl position="bottomright" />
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {location && followedDestination && routeCoordinates.length > 0 && (
          <Polyline 
            positions={routeCoordinates}
            pathOptions={{ color: '#2563eb', weight: 5, opacity: 0.8, lineCap: 'round', lineJoin: 'round' }} 
          />
        )}

        {location && (
          <Marker position={[location.lat, location.lng]} icon={createUserIcon()} zIndexOffset={1000} />
        )}

        {followedDestination && (
          <Marker position={[followedDestination.lat, followedDestination.lng]} icon={createDestIcon()} zIndexOffset={900} />
        )}

        {resources.map((res) => (
          <Marker 
            key={res.id} 
            position={[res.latitude, res.longitude]} 
            icon={createResourceIcon('medical', res.name)} 
          >
            <Popup className="rounded-2xl border-none">
              <div className="p-1 min-w-[150px]">
                <h3 className="font-bold text-slate-800 dark:text-slate-100">{res.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Medical Point</p>
                <button 
                  onClick={() => setFollowedDestination({ lat: res.latitude, lng: res.longitude, name: res.name })}
                  className="w-full bg-blue-600 text-white text-xs py-1.5 rounded-lg flex justify-center items-center gap-1"
                >
                  <Navigation size={12}/> Follow
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {distributions.map((dist) => (
          <Marker 
            key={dist.id} 
            position={[dist.latitude, dist.longitude]} 
            icon={createResourceIcon('food', dist.providerName)} 
          >
            <Popup className="rounded-2xl border-none">
              <div className="p-1 min-w-[180px]">
                <h3 className="font-bold text-slate-800 dark:text-slate-100">{dist.providerName}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 italic line-clamp-3 my-2 bg-slate-50 dark:bg-slate-700/50 p-2 rounded-lg">"{dist.message}"</p>
                <button 
                  onClick={() => setFollowedDestination({ lat: dist.latitude, lng: dist.longitude, name: dist.providerName })}
                  className="w-full bg-blue-600 text-white text-xs py-1.5 rounded-lg flex justify-center items-center gap-1"
                >
                  <Navigation size={12}/> Follow
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Overlays */}
      {followedDestination && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-white dark:bg-slate-800 px-5 py-4 rounded-2xl shadow-xl border border-blue-200 dark:border-blue-900 flex flex-col gap-2 z-[1000] min-w-[280px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-pulse"></div>
              <span className="text-sm font-bold text-slate-800 dark:text-slate-100">Navigating to {followedDestination.name}</span>
            </div>
            <button 
              onClick={() => setFollowedDestination(null)}
              className="w-7 h-7 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
          </div>
          {routeDistance !== null && routeDuration !== null && (
            <div className="flex items-center gap-4 mt-1 border-t border-slate-100 dark:border-slate-700 pt-2">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Distance</span>
                <span className="text-sm font-bold text-slate-800 dark:text-white">
                  {routeDistance > 1000 ? (routeDistance / 1000).toFixed(1) + ' km' : Math.round(routeDistance) + ' m'}
                </span>
              </div>
              <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-700"></div>
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Est. Time</span>
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                  {routeDuration > 3600 ? Math.floor(routeDuration / 3600) + ' hr ' + Math.round((routeDuration % 3600) / 60) + ' min' : (routeDuration < 60 ? '< 1 min' : Math.round(routeDuration / 60) + ' min')}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
      </div>
      </div>

    </div>
  );
}
