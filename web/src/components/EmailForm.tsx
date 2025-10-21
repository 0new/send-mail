import React, { useState } from 'react';
import { apiService, EmailData } from '../services/api';

interface EmailFormProps {
  onEmailSent?: (success: boolean, message: string) => void;
}

const EmailForm: React.FC<EmailFormProps> = ({ onEmailSent }) => {
  const [formData, setFormData] = useState<EmailData>({
    to_email: '',
    subject: '',
    body: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [emailType, setEmailType] = useState<'standard' | 'professional'>('professional');
  const [errors, setErrors] = useState<Partial<EmailData>>({});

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

  const emailTemplates = [
    {
      name: 'Cold Outreach',
      subject: 'Quick question about {{company}}',
      body: `Hi {{name}},

I hope this email finds you well. I came across {{company}} and was impressed by your recent work on {{topic}}.

I have a quick question that I believe could be valuable for your team: {{question}}

Would you be open to a brief 15-minute call this week to discuss?

Best regards,
{{your_name}}`
    },
    {
      name: 'Follow-up',
      subject: 'Following up on {{previous_topic}}',
      body: `Hi {{name}},

I wanted to follow up on my previous email about {{previous_topic}}.

I understand you're busy, but I believe this could be genuinely helpful for {{company}}.

Would you prefer a quick call or would you like me to send over some additional information?

Best regards,
{{your_name}}`
    },
    {
      name: 'Meeting Request',
      subject: 'Meeting request: {{topic}}',
      body: `Hi {{name}},

I hope you're doing well. I'd like to schedule a brief meeting to discuss {{topic}} and how it might benefit {{company}}.

I'm available:
- Tuesday 2-3 PM
- Wednesday 10-11 AM
- Thursday 3-4 PM

Please let me know what works best for you.

Best regards,
{{your_name}}`
    }
  ];

  const applyTemplate = (template: typeof emailTemplates[0]) => {
    setFormData(prev => ({
      ...prev,
      subject: template.subject,
      body: template.body,
    }));
  };

  return (
    <div className="bg-l-bg-2 dark:bg-d-bg-2 rounded-lg border border-border-l dark:border-border-d p-8 shadow-lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Email Type Selection */}
        <div>
          <label className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-3 tracking-tight">
            Email Type
          </label>
          <div className="flex space-x-6">
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                value="professional"
                checked={emailType === 'professional'}
                onChange={(e) => setEmailType(e.target.value as 'professional')}
                className="mr-2"
              />
              <span className="text-base font-medium text-l-text-2 dark:text-d-text-2">Professional</span>
            </label>
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                value="standard"
                checked={emailType === 'standard'}
                onChange={(e) => setEmailType(e.target.value as 'standard')}
                className="mr-2"
              />
              <span className="text-base font-medium text-l-text-2 dark:text-d-text-2">Standard</span>
            </label>
          </div>
        </div>

        {/* Email Templates */}
        <div>
          <label className="block text-base font-bold text-l-text-1 dark:text-d-text-1 mb-4 tracking-tight">
            Quick Templates
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {emailTemplates.map((template, index) => (
              <button
                key={index}
                type="button"
                onClick={() => applyTemplate(template)}
                className="text-left p-5 bg-l-bg-1 dark:bg-d-bg-1 hover:bg-l-bg-3 dark:hover:bg-d-bg-3 rounded-lg border border-border-l dark:border-border-d transition-colors group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-base text-l-text-1 dark:text-d-text-1 group-hover:text-accent-1 tracking-tight">
                    {template.name}
                  </span>
                  <svg className="w-4 h-4 text-l-text-3 dark:text-d-text-3 group-hover:text-accent-1 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-l-text-3 dark:text-d-text-3">Click to apply</p>
              </button>
            ))}
          </div>
        </div>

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
