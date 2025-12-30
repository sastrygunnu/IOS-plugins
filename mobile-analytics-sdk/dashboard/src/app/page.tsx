'use client';

import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import EventsChart from '@/components/EventsChart';
import LocationMap from '@/components/LocationMap';
import TopEvents from '@/components/TopEvents';
import PerformanceMetrics from '@/components/PerformanceMetrics';
import CrashReport from '@/components/CrashReport';
import AIQueryInterface from '@/components/AIQueryInterface';
import StatsCard from '@/components/StatsCard';
import { Activity, Users, Zap, AlertTriangle } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export default function Dashboard() {
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('day');
  const [realtimeEvents, setRealtimeEvents] = useState<any[]>([]);

  useEffect(() => {
    // Fetch initial data
    fetchOverview();

    // Connect to WebSocket for real-time updates
    const socket = io(API_URL);

    socket.on('connect', () => {
      console.log('Connected to analytics server');
    });

    socket.on('new_events', (events: any[]) => {
      setRealtimeEvents(prev => [...events, ...prev].slice(0, 100));
    });

    return () => {
      socket.disconnect();
    };
  }, [timeRange]);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/dashboard/overview`, {
        params: { range: timeRange }
      });
      setOverview(response.data);
    } catch (error) {
      console.error('Failed to fetch overview:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !overview) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">
              Mobile Analytics Dashboard
            </h1>
            <div className="flex gap-2">
              {['hour', 'day', 'week', 'month'].map(range => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-4 py-2 rounded-lg ${
                    timeRange === range
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {range.charAt(0).toUpperCase() + range.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Total Events"
            value={overview.overview.totalEvents.toLocaleString()}
            icon={<Activity className="w-6 h-6" />}
            trend="+12.5%"
            color="blue"
          />
          <StatsCard
            title="Unique Users"
            value={overview.overview.uniqueUsers.toLocaleString()}
            icon={<Users className="w-6 h-6" />}
            trend="+5.2%"
            color="green"
          />
          <StatsCard
            title="Sessions"
            value={overview.overview.totalSessions.toLocaleString()}
            icon={<Zap className="w-6 h-6" />}
            trend="+8.1%"
            color="purple"
          />
          <StatsCard
            title="Crashes"
            value={overview.overview.crashes.toString()}
            icon={<AlertTriangle className="w-6 h-6" />}
            trend={`${overview.overview.crashRate}%`}
            color="red"
          />
        </div>

        {/* AI Query Interface */}
        <div className="mb-8">
          <AIQueryInterface />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <EventsChart timeRange={timeRange} />
          <TopEvents data={overview.topEvents} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <LocationMap data={overview.usersByLocation} />
          <PerformanceMetrics data={overview.performanceMetrics} />
        </div>

        {/* Crash Reports */}
        <div className="mb-8">
          <CrashReport />
        </div>

        {/* Real-time Events Feed */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Real-time Events</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {realtimeEvents.map((event, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1">
                  <p className="font-medium">{event.eventName}</p>
                  <p className="text-sm text-gray-500">
                    {event.userId || 'Anonymous'} • {event.properties?.city}, {event.properties?.state}
                  </p>
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(event.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
