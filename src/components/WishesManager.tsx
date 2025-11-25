import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, deleteDoc, doc, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

interface Wish {
  id: string;
  name: string;
  message: string;
  timestamp: Timestamp | any;
  approved: boolean;
}

/**
 * Component for admin to manage wishes
 * Allows viewing and deleting wishes
 */
export function WishesManager() {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const q = query(
        collection(db, 'greeting/wishes/messages'),
        orderBy('timestamp', 'desc'),
        limit(100) // Show last 100 wishes
      );

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const wishesData = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as Wish[];
          setWishes(wishesData);
          setLoading(false);
        },
        (err) => {
          console.error('Error loading wishes:', err);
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

  const handleDelete = async (wishId: string) => {
    if (!confirm('Are you sure you want to delete this wish?')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'greeting/wishes/messages', wishId));
    } catch (error) {
      console.error('Error deleting wish:', error);
      alert('Failed to delete wish. Please try again.');
    }
  };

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
        <h2 className="text-2xl font-semibold mb-4">Wishes Management</h2>
        <p>Loading wishes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-semibold mb-4">Wishes Management</h2>
        <p className="text-red-500">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-semibold mb-4">Wishes Management</h2>
      <p className="text-sm text-gray-600 mb-4">
        Total wishes: {wishes.length} (showing last 100)
      </p>

      {wishes.length === 0 ? (
        <p className="text-gray-500">No wishes yet. Visitors can leave wishes when the feature is enabled.</p>
      ) : (
        <div className="space-y-4">
          {wishes.map((wish) => (
            <div
              key={wish.id}
              className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <p className="font-semibold text-pink-600">{wish.name}</p>
                    <span className="text-xs text-gray-500">
                      {formatDate(wish.timestamp)}
                    </span>
                  </div>
                  <p className="text-gray-700 leading-relaxed">{wish.message}</p>
                </div>
                <button
                  onClick={() => handleDelete(wish.id)}
                  className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm transition-colors whitespace-nowrap"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

