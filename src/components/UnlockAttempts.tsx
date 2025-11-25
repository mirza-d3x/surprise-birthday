import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

interface UnlockAttempt {
  id: string;
  passcode: string;
  timestamp: Timestamp | any;
  ip?: string;
  isCorrect?: boolean | null; // true = correct, false = wrong, null = not set yet
  isPredictable?: boolean; // true if predictable pattern detected
}

/**
 * Component for admin to view unlock passcode attempts
 */
export function UnlockAttempts() {
  const [attempts, setAttempts] = useState<UnlockAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const q = query(
        collection(db, 'greeting/unlock/attempts'),
        orderBy('timestamp', 'desc'),
        limit(100) // Show last 100 attempts
      );

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const attemptsData = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as UnlockAttempt[];
          setAttempts(attemptsData);
          setLoading(false);
        },
        (err) => {
          console.error('Error loading unlock attempts:', err);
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

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-semibold mb-4">Unlock Passcode Attempts</h2>
        <p>Loading attempts...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-semibold mb-4">Unlock Passcode Attempts</h2>
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-semibold mb-4">Unlock Passcode Attempts</h2>
      <p className="text-sm text-gray-600 mb-4">
        Total attempts: {attempts.length}
      </p>
      {attempts.length === 0 ? (
        <p className="text-gray-500">No unlock attempts yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-4 py-2 text-left">Date & Time</th>
                <th className="border border-gray-300 px-4 py-2 text-left">Passcode (PIN)</th>
                <th className="border border-gray-300 px-4 py-2 text-left">Status</th>
                <th className="border border-gray-300 px-4 py-2 text-left">IP</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((attempt) => {
                let statusText = '';
                let statusColor = '';
                if (attempt.isCorrect === true) {
                  statusText = '✓ Correct';
                  statusColor = 'text-green-600 font-semibold';
                } else if (attempt.isCorrect === false) {
                  statusText = '✗ Incorrect';
                  statusColor = 'text-red-600 font-semibold';
                } else {
                  statusText = '⏳ Not Set';
                  statusColor = 'text-gray-500';
                }
                
                const isPredictable = attempt.isPredictable === true;
                
                return (
                  <tr key={attempt.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-2">
                      {formatDate(attempt.timestamp)}
                    </td>
                    <td className="border border-gray-300 px-4 py-2 font-mono text-lg">
                      {attempt.passcode}
                      {isPredictable && (
                        <span className="ml-2 text-xs text-orange-600" title="Predictable pattern detected">
                          ⚠️
                        </span>
                      )}
                    </td>
                    <td className={`border border-gray-300 px-4 py-2 text-sm ${statusColor}`}>
                      {statusText}
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-sm text-gray-600">
                      {attempt.ip || 'N/A'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

