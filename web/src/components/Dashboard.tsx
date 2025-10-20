import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import EmailForm from './EmailForm';
import { LogOut, Mail, CheckCircle, Clock, User, Check, X } from 'lucide-react';

interface NotificationState {
  show: boolean;
  type: 'success' | 'error';
  message: string;
}

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [notification, setNotification] = useState<NotificationState>({
    show: false,
    type: 'success',
    message: '',
  });

  const handleEmailSent = (success: boolean, message: string) => {
    setNotification({
      show: true,
      type: success ? 'success' : 'error',
      message,
    });

    // Auto-hide notification after 5 seconds
    setTimeout(() => {
      setNotification(prev => ({ ...prev, show: false }));
    }, 5000);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-l-bg-1 dark:bg-d-bg-1">
      {/* Header */}
      <header className="bg-l-bg-2 dark:bg-d-bg-2 border-b border-border-l dark:border-border-d">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pr-16">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className=" ml-8 text-xl font-bold text-l-text-1 dark:text-d-text-1">
                  Sales Outreach Platform
                </h1>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-accent-1 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 mr-8 text-l-text-2 dark:text-d-text-2 hover:text-l-text-1 dark:hover:text-d-text-1 hover:bg-l-bg-3 dark:hover:bg-d-bg-3 rounded-md transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-l-text-1 dark:text-d-text-1 mb-2">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h2>
          <p className="text-l-text-2 dark:text-d-text-2">
            Ready to send some professional emails? Use the form below to compose and send your outreach messages.
          </p>
        </div>

        {/* Email Form */}
        <div className="mb-8">
          <EmailForm onEmailSent={handleEmailSent} />
        </div>

        {/* Quick Tips */}
        <div className="bg-l-bg-2 dark:bg-d-bg-2 rounded-lg border border-border-l dark:border-border-d p-6">
          <h3 className="text-lg font-semibold text-l-text-1 dark:text-d-text-1 mb-4">
            💡 Quick Tips for Better Email Outreach
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium text-l-text-1 dark:text-d-text-1">Subject Lines</h4>
              <ul className="text-sm text-l-text-2 dark:text-d-text-2 space-y-1">
                <li>• Keep them under 50 characters</li>
                <li>• Use action words and numbers</li>
                <li>• Avoid spam trigger words</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium text-l-text-1 dark:text-d-text-1">Email Content</h4>
              <ul className="text-sm text-l-text-2 dark:text-d-text-2 space-y-1">
                <li>• Personalize the opening line</li>
                <li>• Keep it concise and scannable</li>
                <li>• Include a clear call-to-action</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* Notification */}
      {notification.show && (
        <div className="fixed top-4 right-4 z-50">
          <div
            className={`max-w-sm w-full shadow-lg rounded-lg pointer-events-auto ring-1 ring-black ring-opacity-5 overflow-hidden ${notification.type === 'success'
              ? 'bg-accent-success text-white'
              : 'bg-accent-danger text-white'
              }`}
          >
            <div className="p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  {notification.type === 'success' ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <X className="h-5 w-5" />
                  )}
                </div>
                <div className="ml-3 w-0 flex-1">
                  <p className="text-sm font-medium">{notification.message}</p>
                </div>
                <div className="ml-4 flex-shrink-0 flex">
                  <button
                    onClick={() => setNotification(prev => ({ ...prev, show: false }))}
                    className="inline-flex text-white hover:text-gray-200 focus:outline-none"
                  >
                    <span className="sr-only">Close</span>
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
