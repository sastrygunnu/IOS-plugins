'use client';

export default function LocationMap({ data }: { data: any[] }) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Users by Location</h2>
      <div className="space-y-3">
        {data?.slice(0, 10).map((location, i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="flex-1">
              <p className="font-medium">
                {location._id.city || 'Unknown'}, {location._id.state}
              </p>
              <p className="text-sm text-gray-500">{location._id.country}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold">{location.count.toLocaleString()}</p>
              <div className="w-32 bg-gray-200 rounded-full h-2 mt-1">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{
                    width: `${(location.count / Math.max(...data.map(d => d.count))) * 100}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
