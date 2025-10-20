const API_BASE_URL = 'http://localhost:5000';

export interface EmailData {
  to_email: string;
  subject: string;
  body: string;
}

export interface ApiResponse<T = any> {
  status: string;
  message?: string;
  data?: T;
}

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  async checkAuthStatus() {
    return this.request<{
      authenticated: boolean;
      user?: {
        user_id: string;
        name: string;
        email: string;
        provider: string;
      };
    }>('/api/auth/status');
  }

  async getUser() {
    return this.request<{
      user_id: string;
      name: string;
      email: string;
      provider: string;
    }>('/api/user');
  }

  async logout() {
    return this.request<{ message: string }>('/api/logout', {
      method: 'POST',
    });
  }

  async sendEmail(emailData: EmailData) {
    const formData = new FormData();
    formData.append('to_email', emailData.to_email);
    formData.append('subject', emailData.subject);
    formData.append('body', emailData.body);

    return this.request<ApiResponse>('/api/send-email', {
      method: 'POST',
      headers: {}, // Remove Content-Type to let browser set it for FormData
      body: formData,
    });
  }

  async sendProfessionalEmail(emailData: EmailData) {
    const formData = new FormData();
    formData.append('to_email', emailData.to_email);
    formData.append('subject', emailData.subject);
    formData.append('body', emailData.body);

    return this.request<ApiResponse>('/api/send-email-professional', {
      method: 'POST',
      headers: {}, // Remove Content-Type to let browser set it for FormData
      body: formData,
    });
  }
}

export const apiService = new ApiService();
