'use client';

export default function PerformanceMetrics({ data }: { data: any[] }) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Performance Metrics</h2>
      <div className="space-y-4">
        {data?.map((metric, i) => (
          <div key={i} className="border-b pb-3 last:border-0">
            <div className="flex justify-between items-start mb-2">
              <p className="font-medium">{metric._id}</p>
              <span className="text-sm text-gray-500">avg: {metric.avg.toFixed(2)}ms</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
              <div>
                <span className="text-gray-500">Min:</span> {metric.min.toFixed(2)}ms
              </div>
              <div>
                <span className="text-gray-500">Max:</span> {metric.max.toFixed(2)}ms
              </div>
            </div>
          </div>
        ))}
        {(!data || data.length === 0) && (
          <p className="text-gray-500 text-center py-4">No performance data yet</p>
        )}
      </div>
    </div>
  );
}
