import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const LoginPage: React.FC = () => {
  const { login, loading } = useAuth();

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

  return (
    <div className="min-h-screen bg-l-bg-1 dark:bg-d-bg-1">
      <div className="container mx-auto px-6 py-16">
        {/* Hero Section */}
        <section className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold text-l-text-1 dark:text-d-text-1 leading-tight tracking-tight">
            Professional Email <span className="text-accent-1 font-extrabold">Outreach</span> Made Simple
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-xl md:text-2xl font-medium text-l-text-2 dark:text-d-text-2 leading-relaxed">
            Connect with prospects and clients using AI-powered email automation. Send professional emails that convert—like a top 1% sales rep.
          </p>

          {/* Login Card */}
          <div className="mt-12 max-w-md mx-auto">
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-8 rounded-lg border border-border-l dark:border-border-d shadow-lg">
              <div className="text-center mb-6">
                <div className="mx-auto h-16 w-16 bg-accent-1/10 rounded-full flex items-center justify-center mb-4">
                  <svg className="h-8 w-8 text-accent-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-l-text-1 dark:text-d-text-1 mb-2 tracking-tight">
                  Get Started Today
                </h3>
                <p className="text-base font-medium text-l-text-2 dark:text-d-text-2 leading-relaxed">
                  Connect your Google account to start sending professional emails through Gmail
                </p>
              </div>

              <button
                onClick={login}
                className="w-full flex justify-center items-center px-6 py-3 border border-transparent font-semibold rounded-md text-white bg-accent-1 hover:bg-accent-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent-1 transition-colors duration-200"
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="mt-6 text-center">
                <p className="text-xs text-l-text-3 dark:text-d-text-3">
                  By signing in, you agree to our Terms of Service and Privacy Policy
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="mt-24 max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-6 rounded-lg border border-border-l dark:border-border-d">
              <div className="w-12 h-12 bg-accent-success/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-accent-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-bold text-l-text-1 dark:text-d-text-1 tracking-tight">Secure</p>
              <p className="text-sm font-medium text-l-text-2 dark:text-d-text-2 mt-1">OAuth 2.0 Protected</p>
            </div>
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-6 rounded-lg border border-border-l dark:border-border-d">
              <div className="w-12 h-12 bg-accent-1/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-accent-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <p className="font-bold text-l-text-1 dark:text-d-text-1 tracking-tight">Lightning Fast</p>
              <p className="text-sm font-medium text-l-text-2 dark:text-d-text-2 mt-1">Send in Seconds</p>
            </div>
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-6 rounded-lg border border-border-l dark:border-border-d">
              <div className="w-12 h-12 bg-accent-warning/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-accent-warning" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="font-bold text-l-text-1 dark:text-d-text-1 tracking-tight">99.9% Uptime</p>
              <p className="text-sm font-medium text-l-text-2 dark:text-d-text-2 mt-1">Always Available</p>
            </div>
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-6 rounded-lg border border-border-l dark:border-border-d">
              <div className="w-12 h-12 bg-accent-1/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-accent-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                </svg>
              </div>
              <p className="font-bold text-l-text-1 dark:text-d-text-1 tracking-tight">AI-Powered</p>
              <p className="text-sm font-medium text-l-text-2 dark:text-d-text-2 mt-1">Smart Templates</p>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="mt-24 max-w-5xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold text-center mb-3 tracking-tight">Why Choose Our Platform?</h2>
          <p className="text-center text-lg md:text-xl font-medium text-l-text-2 dark:text-d-text-2 mb-12 leading-relaxed">Everything you need for professional email outreach</p>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-8 rounded-lg border border-border-l dark:border-border-d">
              <h3 className="text-xl font-bold mb-3 text-l-text-1 dark:text-d-text-1 tracking-tight">Professional Templates</h3>
              <p className="text-base font-medium text-l-text-2 dark:text-d-text-2 leading-relaxed">
                Choose from pre-built email templates designed for maximum engagement and response rates.
              </p>
            </div>
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-8 rounded-lg border border-border-l dark:border-border-d">
              <h3 className="text-xl font-bold mb-3 text-l-text-1 dark:text-d-text-1 tracking-tight">Gmail Integration</h3>
              <p className="text-base font-medium text-l-text-2 dark:text-d-text-2 leading-relaxed">
                Send directly from your Gmail account with full OAuth 2.0 security and authentication.
              </p>
            </div>
            <div className="bg-l-bg-2 dark:bg-d-bg-2 p-8 rounded-lg border border-border-l dark:border-border-d">
              <h3 className="text-xl font-bold mb-3 text-l-text-1 dark:text-d-text-1 tracking-tight">Track Performance</h3>
              <p className="text-base font-medium text-l-text-2 dark:text-d-text-2 leading-relaxed">
                Monitor your email campaigns and see what's working with detailed analytics and insights.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default LoginPage;
