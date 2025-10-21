import React, { useState, useEffect } from 'react';
import { apiService, EmailData } from '../services/api';

interface Profile {
  name: string;
  company: string;
  title: string;
  email: string;
  location: string;
  headline: string;
  experience: any[];
}

interface EmailFormProps {
  onEmailSent?: (success: boolean, message: string) => void;
}

const EmailForm: React.FC<EmailFormProps> = ({ onEmailSent }) => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [category, setCategory] = useState<'fun' | 'professional' | 'casual'>('professional');
  const [formData, setFormData] = useState<EmailData>({
    to_email: '',
    subject: '',
    body: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [emailType, setEmailType] = useState<'standard' | 'professional'>('professional');
  const [errors, setErrors] = useState<Partial<EmailData>>({});
  const [showGenerated, setShowGenerated] = useState(false);

  // Load profiles on component mount
  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    try {
      setLoadingProfiles(true);
      const response = await fetch('http://localhost:5000/api/profiles');
      const data = await response.json();
      setProfiles(data.profiles || []);
    } catch (error) {
      console.error('Error loading profiles:', error);
    } finally {
      setLoadingProfiles(false);
    }
  };

  const handleProfileSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const profileName = e.target.value;
    const profile = profiles.find(p => p.name === profileName);
    setSelectedProfile(profile || null);
    if (profile) {
      setFormData(prev => ({
        ...prev,
        to_email: profile.email,
      }));
      setShowGenerated(false);
    }
  };

  const generateEmail = async () => {
    if (!selectedProfile) {
      alert('Please select a profile first');
      return;
    }

    setIsGenerating(true);
    setErrors({});

    try {
      const formDataObj = new FormData();
      formDataObj.append('name', selectedProfile.name);
      formDataObj.append('company', selectedProfile.company);
      formDataObj.append('title', selectedProfile.title);
      formDataObj.append('email', selectedProfile.email);
      formDataObj.append('category', category);
      formDataObj.append('headline', selectedProfile.headline);
      formDataObj.append('experience', JSON.stringify(selectedProfile.experience));

      const response = await fetch('http://localhost:5000/api/generate-email', {
        method: 'POST',
        credentials: 'include',
        body: formDataObj,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to generate email');
      }

      const data = await response.json();
      
      setFormData({
        to_email: data.recipient_email,
        subject: data.subject,
        body: data.body,
      });
      setShowGenerated(true);
    } catch (error) {
      console.error('Email generation error:', error);
      alert(error instanceof Error ? error.message : 'Failed to generate email');
    } finally {
      setIsGenerating(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<EmailData> = {};

    if (!formData.to_email.trim()) {
      newErrors.to_email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.to_email)) {
      newErrors.to_email = 'Please enter a valid email address';
    }

    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    }

    if (!formData.body.trim()) {
      newErrors.body = 'Message body is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const response = emailType === 'professional' 
        ? await apiService.sendProfessionalEmail(formData)
        : await apiService.sendEmail(formData);

      if (response.status === 'success') {
        setFormData({ to_email: '', subject: '', body: '' });
        onEmailSent?.(true, response.message || 'Email sent successfully!');
      } else {
        onEmailSent?.(false, response.message || 'Failed to send email');
      }
    } catch (error) {
      console.error('Email sending error:', error);
      onEmailSent?.(false, error instanceof Error ? error.message : 'Failed to send email');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof EmailData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="bg-l-bg-2 dark:bg-d-bg-2 rounded-lg border border-border-l dark:border-border-d p-8 shadow-lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Selection */}
        <div>
          <label className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
            Select Profile
          </label>
          {loadingProfiles ? (
            <div className="flex items-center space-x-2 text-l-text-3 dark:text-d-text-3">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-accent-1"></div>
              <span className="text-sm">Loading profiles...</span>
            </div>
          ) : (
            <select
              value={selectedProfile?.name || ''}
              onChange={handleProfileSelect}
              className="w-full px-4 py-3 border border-border-l dark:border-border-d bg-l-bg-1 dark:bg-d-bg-1 text-l-text-1 dark:text-d-text-1 rounded-md focus:outline-none focus:ring-2 focus:ring-accent-1 text-base font-medium"
            >
              <option value="">-- Select a profile --</option>
              {profiles.map((profile, index) => (
                <option key={index} value={profile.name}>
                  {profile.name} - {profile.title} at {profile.company}
                </option>
              ))}
            </select>
          )}
          {selectedProfile && (
            <div className="mt-3 p-4 bg-l-bg-1 dark:bg-d-bg-1 rounded-md border border-border-l dark:border-border-d">
              <p className="text-sm font-medium text-l-text-2 dark:text-d-text-2">
                <span className="font-bold">Email:</span> {selectedProfile.email}
              </p>
              <p className="text-sm font-medium text-l-text-2 dark:text-d-text-2">
                <span className="font-bold">Location:</span> {selectedProfile.location}
              </p>
            </div>
          )}
        </div>

        {/* Email Category Selection */}
        <div>
          <label className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
            Email Category
          </label>
          <div className="flex space-x-4">
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                value="fun"
                checked={category === 'fun'}
                onChange={(e) => setCategory(e.target.value as 'fun')}
                className="mr-2"
              />
              <span className="text-base font-medium text-l-text-2 dark:text-d-text-2">🎉 Fun Outreach</span>
            </label>
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                value="professional"
                checked={category === 'professional'}
                onChange={(e) => setCategory(e.target.value as 'professional')}
                className="mr-2"
              />
              <span className="text-base font-medium text-l-text-2 dark:text-d-text-2">💼 Professional Outreach</span>
            </label>
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                value="casual"
                checked={category === 'casual'}
                onChange={(e) => setCategory(e.target.value as 'casual')}
                className="mr-2"
              />
              <span className="text-base font-medium text-l-text-2 dark:text-d-text-2">😊 Casual Outreach</span>
            </label>
          </div>
        </div>

        {/* Generate Email Button */}
        <div>
          <button
            type="button"
            onClick={generateEmail}
            disabled={!selectedProfile || isGenerating}
            className="w-full px-6 py-3 bg-accent-2 hover:bg-accent-1 disabled:bg-l-bg-3 dark:disabled:bg-d-bg-3 disabled:text-l-text-3 dark:disabled:text-d-text-3 text-white text-base font-bold rounded-md focus:outline-none focus:ring-2 focus:ring-accent-1 transition-colors duration-200 flex items-center justify-center tracking-tight"
          >
            {isGenerating ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Generating Email with Gemini AI...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Generate Personalized Email
              </>
            )}
          </button>
        </div>

        {showGenerated && (
          <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
            <p className="text-sm font-bold text-green-800 dark:text-green-200 mb-2">
              ✓ Email Generated! Review and edit before sending.
            </p>
          </div>
        )}

        {/* To Email */}
        <div>
          <label htmlFor="to_email" className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
            To Email *
          </label>
          <input
            type="email"
            id="to_email"
            value={formData.to_email}
            onChange={(e) => handleInputChange('to_email', e.target.value)}
            className={`w-full px-4 py-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-accent-1 text-base font-medium ${
              errors.to_email
                ? 'border-accent-danger'
                : 'border-border-l dark:border-border-d bg-l-bg-1 dark:bg-d-bg-1 text-l-text-1 dark:text-d-text-1'
            }`}
            placeholder="recipient@example.com"
          />
          {errors.to_email && (
            <p className="mt-1 text-sm text-accent-danger">{errors.to_email}</p>
          )}
        </div>

        {/* Subject */}
        <div>
          <label htmlFor="subject" className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
            Subject *
          </label>
          <input
            type="text"
            id="subject"
            value={formData.subject}
            onChange={(e) => handleInputChange('subject', e.target.value)}
            className={`w-full px-4 py-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-accent-1 text-base font-medium ${
              errors.subject
                ? 'border-accent-danger'
                : 'border-border-l dark:border-border-d bg-l-bg-1 dark:bg-d-bg-1 text-l-text-1 dark:text-d-text-1'
            }`}
            placeholder="Email subject line"
          />
          {errors.subject && (
            <p className="mt-1 text-sm text-accent-danger">{errors.subject}</p>
          )}
        </div>

        {/* Body */}
        <div>
          <label htmlFor="body" className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
            Message *
          </label>
          <textarea
            id="body"
            rows={8}
            value={formData.body}
            onChange={(e) => handleInputChange('body', e.target.value)}
            className={`w-full px-4 py-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-accent-1 resize-vertical text-base font-medium leading-relaxed ${
              errors.body
                ? 'border-accent-danger'
                : 'border-border-l dark:border-border-d bg-l-bg-1 dark:bg-d-bg-1 text-l-text-1 dark:text-d-text-1'
            }`}
            placeholder="Write your message here..."
          />
          {errors.body && (
            <p className="mt-1 text-sm text-accent-danger">{errors.body}</p>
          )}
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
                Sending Email...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                Send Email
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EmailForm;
