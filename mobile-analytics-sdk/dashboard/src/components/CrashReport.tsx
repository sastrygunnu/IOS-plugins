'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { AlertTriangle } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export default function CrashReport() {
  const [crashes, setCrashes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCrashes();
  }, []);

  const fetchCrashes = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/dashboard/crashes`);
      setCrashes(response.data.crashes);
    } catch (error) {
      console.error('Failed to fetch crashes:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="w-5 h-5 text-red-500" />
        <h2 className="text-lg font-semibold">Recent Crashes</h2>
      </div>

      {loading ? (
        <div className="text-center py-4">Loading...</div>
      ) : crashes.length === 0 ? (
        <p className="text-gray-500 text-center py-4">No crashes reported! 🎉</p>
      ) : (
        <div className="space-y-4">
          {crashes.slice(0, 5).map((crash, i) => (
            <div key={i} className="border-l-4 border-red-500 pl-4 py-2">
              <div className="flex justify-between items-start mb-1">
                <p className="font-semibold text-red-600">{crash.exception}</p>
                <span className="text-xs text-gray-500">
                  {new Date(crash.timestamp).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-2">{crash.message}</p>
              {crash.aiAnalysis && (
                <div className="bg-blue-50 rounded p-2 mt-2">
                  <p className="text-xs font-medium text-blue-700">AI Analysis:</p>
                  <p className="text-xs text-blue-600">{crash.aiAnalysis.suggestedFix}</p>
                </div>
              )}
              <div className="flex gap-4 text-xs text-gray-500 mt-2">
                <span>Screen: {crash.currentScreen || 'Unknown'}</span>
                <span>Location: {crash.location?.city || 'Unknown'}</span>
                <span>App: v{crash.appVersion}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
