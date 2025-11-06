import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from './store';
import { authAPI } from './services/api';

// Pages
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import AuthError from './pages/AuthError';
import Settings from './pages/Settings';

function App() {
  const { user, setUser } = useAppStore();

  useEffect(() => {
    // Check if user is authenticated on mount
    const checkAuth = async () => {
      try {
        const { user } = await authAPI.getMe();
        setUser(user);
      } catch (error) {
        // User is not authenticated
        console.log('Not authenticated');
      }
    };

    checkAuth();
  }, [setUser]);

  return (
    <div className="min-h-screen bg-background">
      <Routes>
        <Route path="/" element={user ? <Navigate to="/dashboard" /> : <LandingPage />} />
        <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/" />} />
        <Route path="/settings" element={user ? <Settings /> : <Navigate to="/" />} />
        <Route path="/auth/error" element={<AuthError />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default App;
