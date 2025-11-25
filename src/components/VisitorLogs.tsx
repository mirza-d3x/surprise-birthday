import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { VisitorLog } from '../utils/visitorTracking';

/**
 * Component to display visitor logs in admin panel
 */
export function VisitorLogs() {
  const [visitors, setVisitors] = useState<(VisitorLog & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const q = query(
        collection(db, 'greeting/visitors/logs'),
        orderBy('timestamp', 'desc'),
        limit(100) // Show last 100 visitors
      );

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const visitorData = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as (VisitorLog & { id: string })[];
          setVisitors(visitorData);
          setLoading(false);
        },
        (err) => {
          console.error('Error loading visitor logs:', err);
          setError(err.message);
          setLoading(false);
        }
      );

      return unsubscribe;
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }, []);

  const formatDate = (timestamp: Timestamp | any) => {
    if (!timestamp) return 'Unknown';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toLocaleString();
    } catch {
      return 'Invalid date';
    }
  };

  const getReferrerDisplay = (referrer: string) => {
    if (!referrer || referrer === 'direct') return 'Direct visit';
    try {
      const url = new URL(referrer);
      return url.hostname;
    } catch {
      return referrer;
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-semibold mb-4">Visitor Logs</h2>
        <p>Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-semibold mb-4">Visitor Logs</h2>
        <p className="text-red-500">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-semibold mb-4">Visitor Logs</h2>
      <p className="text-sm text-gray-600 mb-4">
        Total visitors: {visitors.length} (showing last 100)
      </p>

      {visitors.length === 0 ? (
        <p className="text-gray-500">No visitors yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date/Time
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Precise Location
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Referrer
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Device
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {visitors.map((visitor) => (
                <tr key={visitor.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {formatDate(visitor.timestamp)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {visitor.visitorName || '-'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {visitor.location?.city && visitor.location?.country
                      ? `${visitor.location.city}, ${visitor.location.country}`
                      : visitor.location?.country || visitor.location?.region || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {visitor.preciseLocation ? (
                      <div className="space-y-2">
                        <div className="font-semibold text-green-600">
                          📍 {visitor.preciseLocation.address || 'Address not available'}
                        </div>
                        <div className="bg-gray-100 p-2 rounded font-mono text-xs">
                          <div className="font-semibold text-gray-700">Coordinates:</div>
                          <div className="text-gray-600">
                            Lat: {visitor.preciseLocation.latitude.toFixed(6)}
                          </div>
                          <div className="text-gray-600">
                            Lng: {visitor.preciseLocation.longitude.toFixed(6)}
                          </div>
                        </div>
                        {/* Map Preview - OpenStreetMap (Free, no API key needed) */}
                        <div className="border rounded overflow-hidden bg-gray-100">
                          <iframe
                            width="100%"
                            height="200"
                            style={{ border: 0 }}
                            loading="lazy"
                            allowFullScreen
                            referrerPolicy="no-referrer-when-downgrade"
                            src={`https://www.openstreetmap.org/export/embed.html?bbox=${visitor.preciseLocation.longitude - 0.01},${visitor.preciseLocation.latitude - 0.01},${visitor.preciseLocation.longitude + 0.01},${visitor.preciseLocation.latitude + 0.01}&layer=mapnik&marker=${visitor.preciseLocation.latitude},${visitor.preciseLocation.longitude}`}
                          ></iframe>
                        </div>
                        <div className="flex gap-2">
                          <a
                            href={`https://www.google.com/maps?q=${visitor.preciseLocation.latitude},${visitor.preciseLocation.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-xs"
                          >
                            🗺️ Open in Google Maps
                          </a>
                          <button
                            onClick={() => {
                              if (visitor.preciseLocation) {
                                navigator.clipboard.writeText(
                                  `${visitor.preciseLocation.latitude},${visitor.preciseLocation.longitude}`
                                );
                                alert('Coordinates copied to clipboard!');
                              }
                            }}
                            className="text-blue-600 hover:underline text-xs"
                          >
                            📋 Copy Coordinates
                          </button>
                        </div>
                        {visitor.preciseLocation.accuracy && (
                          <div className="text-xs text-gray-400">
                            Accuracy: ±{Math.round(visitor.preciseLocation.accuracy)}m
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400">Not available</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {getReferrerDisplay(visitor.referrer)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {visitor.screenSize
                      ? `${visitor.screenSize.width}x${visitor.screenSize.height}`
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

