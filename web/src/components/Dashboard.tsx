import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import EmailForm from './EmailForm';
import ProfileSettings from './ProfileSettings';
import { LogOut, Mail, CheckCircle, Clock, User, Check, X, Settings } from 'lucide-react';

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
  const [activeTab, setActiveTab] = useState<'email' | 'profile'>('profile');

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
      <header className="bg-l-bg-1 dark:bg-d-bg-1 border-b border-border-l dark:border-border-d sticky top-0 z-40">
        <div className="container mx-auto px-6 py-5 pr-16">
          <div className="flex justify-between items-center">
            <div className="flex items-center h-12">
              <img src="/sbl.so.png" alt="sbl.so" className="h-22 mix-blend-multiply dark:mix-blend-lighten" />
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3 px-4 py-2 bg-l-bg-2 dark:bg-d-bg-2 rounded-md border border-border-l dark:border-border-d">
                <User className="w-4 h-4 text-l-text-3 dark:text-d-text-3" />
                <span className="text-sm font-semibold text-l-text-2 dark:text-d-text-2">
                  {user?.name || 'User'}
                </span>
              </div>

              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-semibold text-l-text-2 dark:text-d-text-2 hover:text-l-text-1 dark:hover:text-d-text-1 hover:bg-l-bg-2 dark:hover:bg-d-bg-2 rounded-md transition-colors border border-border-l dark:border-border-d flex items-center space-x-2"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-16">
        {/* Welcome Hero Section */}
        <section className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-l-text-1 dark:text-d-text-1 leading-tight tracking-tight">
            Welcome back, <span className="text-accent-1 font-extrabold">{user?.name?.split(' ')[0]}</span>!
          </h2>
          <p className="mt-6 max-w-2xl mx-auto text-xl md:text-2xl font-medium text-l-text-2 dark:text-d-text-2 leading-relaxed">
            Ready to send professional emails that convert? Use your AI-powered platform to reach prospects and close deals.
          </p>
        </section>

        {/* Stats Section */}

        {/* Tab Navigation */}
        <section className="mb-8 max-w-5xl mx-auto">
          <div className="flex justify-center space-x-4">
            <button
              onClick={() => setActiveTab('profile')}
              className={`px-6 py-3 text-base font-bold rounded-md transition-colors duration-200 flex items-center space-x-2 ${
                activeTab === 'profile'
                  ? 'bg-accent-1 text-white'
                  : 'bg-l-bg-2 dark:bg-d-bg-2 text-l-text-2 dark:text-d-text-2 hover:bg-l-bg-3 dark:hover:bg-d-bg-3 border border-border-l dark:border-border-d'
              }`}
            >
              <Settings className="w-5 h-5" />
              <span>Profile Settings</span>
            </button>
            <button
              onClick={() => setActiveTab('email')}
              className={`px-6 py-3 text-base font-bold rounded-md transition-colors duration-200 flex items-center space-x-2 ${
                activeTab === 'email'
                  ? 'bg-accent-1 text-white'
                  : 'bg-l-bg-2 dark:bg-d-bg-2 text-l-text-2 dark:text-d-text-2 hover:bg-l-bg-3 dark:hover:bg-d-bg-3 border border-border-l dark:border-border-d'
              }`}
            >
              <Mail className="w-5 h-5" />
              <span>Compose Email</span>
            </button>
          </div>
        </section>

        {/* Profile Settings Section */}
        {activeTab === 'profile' && (
          <section className="mb-16 max-w-5xl mx-auto">
            <div className="text-center mb-8">
              <h3 className="text-4xl font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
                Set Up Your Profile
              </h3>
              <p className="text-lg md:text-xl font-medium text-l-text-2 dark:text-d-text-2 leading-relaxed">
                Tell us about yourself so the AI can write personalized emails on your behalf
              </p>
            </div>
            <ProfileSettings onProfileUpdated={() => {
              setNotification({
                show: true,
                type: 'success',
                message: 'Profile updated! Now you can compose personalized emails.',
              });
              setTimeout(() => setNotification(prev => ({ ...prev, show: false })), 5000);
            }} />
          </section>
        )}

        {/* Email Form Section */}
        {activeTab === 'email' && (
          <section className="mb-16 max-w-5xl mx-auto">
            <div className="text-center mb-8">
              <h3 className="text-4xl font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
                Compose Your Message
              </h3>
              <p className="text-lg md:text-xl font-medium text-l-text-2 dark:text-d-text-2 leading-relaxed">
                Use the form below to send professional emails through Gmail
              </p>
            </div>
            <EmailForm onEmailSent={handleEmailSent} />
          </section>
        )}

        {/* Tips & Best Practices Section */}
        <section className="max-w-5xl mx-auto">
          <h3 className="text-4xl md:text-5xl font-bold text-center mb-3 tracking-tight">
            Best Practices for Email Outreach
          </h3>
          <p className="text-center text-lg md:text-xl font-medium text-l-text-2 dark:text-d-text-2 mb-12 leading-relaxed">
            Follow these proven strategies to maximize your response rates
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-8 rounded-lg border border-border-l dark:border-border-d">
              <h4 className="text-xl font-bold text-l-text-1 dark:text-d-text-1 mb-4 tracking-tight">Subject Lines</h4>
              <ul className="text-base font-medium text-l-text-2 dark:text-d-text-2 space-y-3">
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Keep them under 50 characters</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Use action words and numbers</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Avoid spam trigger words</span>
                </li>
              </ul>
            </div>
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-8 rounded-lg border border-border-l dark:border-border-d">
              <h4 className="text-xl font-bold text-l-text-1 dark:text-d-text-1 mb-4 tracking-tight">Email Content</h4>
              <ul className="text-base font-medium text-l-text-2 dark:text-d-text-2 space-y-3">
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Personalize the opening line</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Keep it concise and scannable</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Include a clear call-to-action</span>
                </li>
              </ul>
            </div>
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-8 rounded-lg border border-border-l dark:border-border-d">
              <h4 className="text-xl font-bold text-l-text-1 dark:text-d-text-1 mb-4 tracking-tight">Follow-up Strategy</h4>
              <ul className="text-base font-medium text-l-text-2 dark:text-d-text-2 space-y-3">
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Wait 3-5 days before following up</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Add new value in each message</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 text-accent-success mr-2 mt-0.5 flex-shrink-0" />
                  <span>Maximum 3-4 follow-up attempts</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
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
