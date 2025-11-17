import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './config/firebase';
import { isAdmin } from './utils/auth';
import { GreetingData } from './types';
import { PublicView } from './components/PublicView';
import { AdminPanel } from './components/AdminPanel';
import { Login } from './components/Login';

/**
 * Main App component with routing and authentication
 */
function App() {
  const [user, setUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [greetingData, setGreetingData] = useState<GreetingData | null>(null);

  // Monitor auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const adminStatus = await isAdmin(user);
        setAdmin(adminStatus);
      } else {
        setAdmin(false);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Load greeting data
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'greeting', 'main'),
      (snapshot) => {
        if (snapshot.exists()) {
          setGreetingData(snapshot.data() as GreetingData);
        }
      },
      (error) => {
        console.error('Error loading greeting data:', error);
      }
    );

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            greetingData ? (
              <PublicView data={greetingData} />
            ) : (
              <div className="min-h-screen flex items-center justify-center">
                <div className="text-xl text-gray-500">
                  No greeting data found. Please set up the greeting/main document in Firestore.
                </div>
              </div>
            )
          }
        />
        <Route
          path="/admin"
          element={
            admin ? (
              <AdminPanel />
            ) : user ? (
              <div className="min-h-screen flex items-center justify-center">
                <div className="text-xl text-red-500">
                  Access denied. You are not an admin.
                </div>
              </div>
            ) : (
              <Login
                onLoginSuccess={() => {
                  // Auth state will update automatically
                }}
              />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

