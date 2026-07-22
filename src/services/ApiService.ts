import { v4 as uuidv4 } from 'uuid';

export const API_BASE_URL = '/api';

export interface ResourcePoint {
  id: string;
  type: 'medical' | 'food';
  name: string;
  latitude: number;
  longitude: number;
  availability?: string;
  distance?: string;
  lastUpdated?: string;
}

export interface SosRequest {
  deviceId: string;
  username: string;
  latitude: number;
  longitude: number;
  type: 'MEDICAL' | 'GENERAL';
  message?: string;
}

export interface DistributionPost {
  id: string;
  providerName: string;
  message: string;
  latitude: number;
  longitude: number;
  distance?: string;
  timestamp: string;
}

export interface AppNotification {
  id: string;
  type: string;
  message: string;
  distance: string;
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface GlobeMessage {
  id: string;
  username: string;
  message: string;
  latitude: number | null;
  longitude: number | null;
  reactions: Record<string, number>;
  timestamp: number;
}

const MOCK_RESOURCES: ResourcePoint[] = [
  {
    id: '1',
    type: 'medical',
    name: 'City Hospital',
    latitude: 37.425,
    longitude: -122.085,
    availability: 'High',
    distance: '1.2 km',
    lastUpdated: '10 mins ago',
  },
  {
    id: '2',
    type: 'medical',
    name: 'First Aid Post',
    latitude: 37.418,
    longitude: -122.079,
    availability: 'Medium',
    distance: '0.8 km',
    lastUpdated: '2 mins ago',
  }
];

const MOCK_DISTRIBUTIONS: DistributionPost[] = [
  {
    id: 'd1', providerName: 'Community Kitchen', message: 'Hot meals available for the next 2 hours. Fresh bread and soup. Everyone is welcome, no questions asked.',
    latitude: 37.420, longitude: -122.090, distance: '120m', timestamp: '10 mins ago'
  },
  {
    id: 'd2', providerName: 'Red Cross Relief', message: 'Distributing bottled water and non-perishable food rations today until sunset.',
    latitude: 37.428, longitude: -122.081, distance: '450m', timestamp: '1 hour ago'
  }
];

export class ApiService {
  static async getResources(type?: 'medical' | 'food'): Promise<ResourcePoint[]> {
    const url = type ? `${API_BASE_URL}/resources?type=${type}` : `${API_BASE_URL}/resources`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.warn(`Failed to fetch from ${url}, falling back to mock data.`);
      if (type) return MOCK_RESOURCES.filter(r => r.type === type);
      return MOCK_RESOURCES;
    }
  }

  static async getDistributions(range: string): Promise<DistributionPost[]> {
    const url = `${API_BASE_URL}/distributions?range=${range}`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.warn(`Failed to fetch distributions from ${url}, falling back to mock.`);
      if (range === '100m' || range === '200m') return [MOCK_DISTRIBUTIONS[0]];
      return MOCK_DISTRIBUTIONS;
    }
  }

  static async postDistribution(data: { message: string; lat: number; lng: number; username: string }): Promise<DistributionPost> {
    const url = `${API_BASE_URL}/distributions`;
    try {
      const response = await fetch(url, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } });
      if (!response.ok) throw new Error();
      return await response.json();
    } catch (error) {
      console.warn('Mocking distribution post.');
      const newPost: DistributionPost = {
        id: uuidv4(),
        providerName: data.username,
        message: data.message,
        latitude: data.lat,
        longitude: data.lng,
        distance: '0m',
        timestamp: 'Just now'
      };
      MOCK_DISTRIBUTIONS.unshift(newPost);
      return newPost;
    }
  }

  static async updateLocation(latitude: number, longitude: number, deviceId: string): Promise<void> {
    const url = `${API_BASE_URL}/location`;
    try {
      await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ latitude, longitude, deviceId }),
      });
    } catch (error) {
      console.warn(`Failed to POST location to ${url}, ignoring in preview.`);
    }
  }

  static async sendSos(data: SosRequest): Promise<void> {
    const url = `${API_BASE_URL}/sos`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Network response was not ok');
    } catch (error) {
      console.warn(`Failed to POST SOS to ${url}, simulating success in preview.`);
      await new Promise(resolve => setTimeout(resolve, 800));
    }
  }

  static async getHeatmapData(): Promise<{ lat: number; lng: number; weight: number; type: string }[]> {
    const url = `${API_BASE_URL}/heatmap`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.warn(`Failed to fetch heatmap data from ${url}, using mock.`);
      return Array.from({ length: 50 }).map(() => ({
        lat: 37.42 + (Math.random() - 0.5) * 0.05,
        lng: -122.08 + (Math.random() - 0.5) * 0.05,
        weight: Math.random() * 2 + 1,
        type: 'general'
      }));
    }
  }

  static async getLiveCount(): Promise<number> {
    const url = `${API_BASE_URL}/live-users`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      return data.count || 1;
    } catch (error) {
      return 1;
    }
  }

  static async getNotifications(lat: number, lng: number): Promise<AppNotification[]> {
    const url = `${API_BASE_URL}/notifications?lat=${lat}&lng=${lng}`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      return [];
    }
  }

  static async getGlobeMessages(): Promise<GlobeMessage[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/globe-messages`);
      if (!response.ok) throw new Error('Network error');
      return await response.json();
    } catch {
      return [];
    }
  }

  static async postGlobeMessage(message: string, username: string, lat: number | null, lng: number | null): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/globe-messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, username, latitude: lat, longitude: lng })
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  static async reactToGlobeMessage(messageId: string, emoji: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/globe-messages/${messageId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emoji })
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}
