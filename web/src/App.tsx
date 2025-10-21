import React from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import ThemeToggle from './components/ThemeToggle';

function AppContent() {
  const { authenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-l-bg-1 dark:bg-d-bg-1 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-1 mx-auto mb-4"></div>
          <p className="text-l-text-2 dark:text-d-text-2">Loading...</p>
        </div>
      </div>
    );
  }

  return authenticated ? <Dashboard /> : <LoginPage />;
}

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-l-bg-1 dark:bg-d-bg-1 text-l-text-1 dark:text-d-text-1">
        {/* Theme Toggle - Fixed Position */}
        <div className="fixed top-6.5 bottom-0.5 right-4 z-50">
          <ThemeToggle />
        </div>

        {/* Main App Content */}
        <AppContent />
      </div>
    </AuthProvider>
  );
}

export default App;
