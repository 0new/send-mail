import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { User, Save, AlertCircle, CheckCircle } from 'lucide-react';

interface ProfileSettingsProps {
  onProfileUpdated?: () => void;
}

const ProfileSettings: React.FC<ProfileSettingsProps> = ({ onProfileUpdated }) => {
  const { user } = useAuth();
  const [profileName, setProfileName] = useState('');
  const [profileDescription, setProfileDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Load existing profile on mount
  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setIsFetching(true);
      const response = await fetch('http://localhost:5000/api/user/profile', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setProfileName(data.profile_name || user?.name || '');
        setProfileDescription(data.profile_description || '');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      // Set default from user if available
      setProfileName(user?.name || '');
    } finally {
      setIsFetching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!profileName.trim()) {
      setMessage({ type: 'error', text: 'Please enter your name' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append('profile_name', profileName.trim());
      formData.append('profile_description', profileDescription.trim());

      const response = await fetch('http://localhost:5000/api/user/profile', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setMessage({ type: 'success', text: data.message || 'Profile updated successfully!' });
        onProfileUpdated?.();
      } else {
        const errorData = await response.json();
        setMessage({ type: 'error', text: errorData.detail || 'Failed to update profile' });
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="bg-l-bg-2 dark:bg-d-bg-2 rounded-lg border border-border-l dark:border-border-d p-8 shadow-lg">
        <div className="flex items-center justify-center space-x-2 text-l-text-3 dark:text-d-text-3">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-accent-1"></div>
          <span className="text-base">Loading profile...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-l-bg-2 dark:bg-d-bg-2 rounded-lg border border-border-l dark:border-border-d p-8 shadow-lg">
      <div className="flex items-center mb-6">
        <User className="w-6 h-6 text-accent-1 mr-3" />
        <h3 className="text-2xl font-bold text-l-text-1 dark:text-d-text-1 tracking-tight">
          Your Profile
        </h3>
      </div>

      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md">
        <p className="text-sm font-medium text-blue-900 dark:text-blue-200">
          💡 This information will be used by the AI to write personalized emails on your behalf.
          Describe who you are, what you do, and what value you offer to make your outreach more effective.
        </p>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-md border flex items-start ${
          message.type === 'success' 
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mr-2 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-2 flex-shrink-0 mt-0.5" />
          )}
          <p className={`text-sm font-medium ${
            message.type === 'success'
              ? 'text-green-900 dark:text-green-200'
              : 'text-red-900 dark:text-red-200'
          }`}>
            {message.text}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Name */}
        <div>
          <label htmlFor="profile_name" className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
            Your Name *
          </label>
          <input
            type="text"
            id="profile_name"
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            className="w-full px-4 py-3 border border-border-l dark:border-border-d bg-l-bg-1 dark:bg-d-bg-1 text-l-text-1 dark:text-d-text-1 rounded-md focus:outline-none focus:ring-2 focus:ring-accent-1 text-base font-medium"
            placeholder="e.g., John Smith"
          />
          <p className="mt-2 text-sm text-l-text-3 dark:text-d-text-3">
            The name that will appear in your outreach emails
          </p>
        </div>

        {/* Profile Description */}
        <div>
          <label htmlFor="profile_description" className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
            About You
          </label>
          <textarea
            id="profile_description"
            rows={6}
            value={profileDescription}
            onChange={(e) => setProfileDescription(e.target.value)}
            className="w-full px-4 py-3 border border-border-l dark:border-border-d bg-l-bg-1 dark:bg-d-bg-1 text-l-text-1 dark:text-d-text-1 rounded-md focus:outline-none focus:ring-2 focus:ring-accent-1 resize-vertical text-base font-medium leading-relaxed"
            placeholder="Example: I'm a Sales Development Representative at TechCorp, specializing in helping B2B SaaS companies streamline their customer acquisition process. I have 5 years of experience in enterprise sales and a proven track record of helping companies increase their conversion rates by 40%."
          />
          <p className="mt-2 text-sm text-l-text-3 dark:text-d-text-3">
            Describe your role, expertise, and what value you bring. The AI will use this to write emails from your perspective.
          </p>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-4 border-t border-border-l dark:border-border-d">
          <button
            type="submit"
            disabled={isLoading}
            className="px-8 py-3 bg-accent-1 hover:bg-accent-2 disabled:bg-l-bg-3 dark:disabled:bg-d-bg-3 disabled:text-l-text-3 dark:disabled:text-d-text-3 text-white text-base font-bold rounded-md focus:outline-none focus:ring-2 focus:ring-accent-1 transition-colors duration-200 flex items-center tracking-tight"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 mr-2" />
                Save Profile
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfileSettings;

