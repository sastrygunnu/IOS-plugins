'use client';

import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export default function EventsChart({ timeRange }: { timeRange: string }) {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    fetchTimeline();
  }, [timeRange]);

  const fetchTimeline = async () => {
    try {
      const hours = timeRange === 'hour' ? 1 : timeRange === 'day' ? 24 : timeRange === 'week' ? 168 : 720;
      const response = await axios.get(`${API_URL}/api/dashboard/charts/events-timeline`, {
        params: { hours }
      });

      const formatted = response.data.timeline.map((item: any) => ({
        time: new Date(item._id).toLocaleString(),
        events: item.count
      }));

      setData(formatted);
    } catch (error) {
      console.error('Failed to fetch timeline:', error);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Events Timeline</h2>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="time" />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="events" stroke="#3B82F6" strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
