/**
 * FindIT Backend API Client
 * A module to replace localStorage with API calls
 *
 * Usage:
 * import apiClient from './api-client.js'
 *
 * Or use directly with script tags:
 * <script src="api-client.js"></script>
 */

(function() {
  'use strict';

  // API base URL - configure this for your deployment
  const API_BASE_URL = 'http://localhost:3000/api'; // Change to your Vercel URL in production

  // Current authenticated user ID (set via login)
  let currentUserId = 'USR-101'; // Default demo user

  /**
   * API Client class for FindIT backend
   */
  class FindITApiClient {
    constructor(baseUrl = API_BASE_URL) {
      this.baseUrl = baseUrl;
      this.currentUserId = currentUserId;
    }

    /**
     * Set the current authenticated user ID
     */
    setCurrentUser(userId) {
      this.currentUserId = userId;
    }

    /**
     * Get the current user ID
     */
    getCurrentUser() {
      return this.currentUserId;
    }

    /**
     * Make an API request
     */
    async request(endpoint, options = {}) {
      const url = `${this.baseUrl}${endpoint}`;
      const config = {
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        },
        ...options
      };

      try {
        const response = await fetch(url, config);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
      } catch (error) {
        console.error('API request failed:', error);
        throw error;
      }
    }

    // ==================== USERS ====================

    /**
     * Get user by ID
     */
    async getUser(userId = this.currentUserId) {
      const response = await this.request(`/users?id=${userId}`);
      if (response.success && response.data.user) {
        return response.data.user;
      }
      return null;
    }

    /**
     * Get user profile with items and claims
     */
    async getProfile(userId = this.currentUserId) {
      const response = await this.request(`/users/${userId}`);
      if (response.success) {
        return response.data;
      }
      return null;
    }

    // ==================== ITEMS ====================

    /**
     * Get all items with optional filters
     */
    async getItems(filters = {}) {
      const params = new URLSearchParams(filters).toString();
      const response = await this.request(`/items?${params}`);
      return response.data || [];
    }

    /**
     * Get single item by ID
     */
    async getItem(itemId) {
      const response = await this.request(`/items?id=${itemId}`);
      return response.success ? response.data : null;
    }

    /**
     * Create a new item (report found item)
     */
    async createItem(itemData) {
      return await this.request('/items', {
        method: 'POST',
        body: JSON.stringify(itemData)
      });
    }

    /**
     * Update an item
     */
    async updateItem(itemId, updates) {
      return await this.request(`/items/${itemId}?id=${itemId}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
    }

    /**
     * Delete an item
     */
    async deleteItem(itemId) {
      return await this.request(`/items/${itemId}?id=${itemId}`, {
        method: 'DELETE'
      });
    }

    // ==================== CLAIMS ====================

    /**
     * Get all claims with optional filters
     */
    async getClaims(filters = {}) {
      const params = new URLSearchParams(filters).toString();
      const response = await this.request(`/claims?${params}`);
      return response.data || [];
    }

    /**
     * Get claims for a specific item
     */
    async getClaimsForItem(itemId) {
      return await this.getClaims({ itemId });
    }

    /**
     * Get claims submitted by current user
     */
    async getClaimsByUser(claimantId) {
      return await this.getClaims({ claimantId });
    }

    /**
     * Get single claim by ID
     */
    async getClaim(claimId) {
      const response = await this.request(`/claims?id=${claimId}`);
      return response.success ? response.data : null;
    }

    /**
     * Submit a new claim
     */
    async createClaim(claimData) {
      return await this.request('/claims', {
        method: 'POST',
        body: JSON.stringify({
          ...claimData,
          claimantId: this.currentUserId
        })
      });
    }

    /**
     * Approve or reject a claim
     */
    async reviewClaim(claimId, { status, handover, reviewerNotes }) {
      return await this.request(`/claims?id=${claimId}`, {
        method: 'PUT',
        body: JSON.stringify({ status, handover, reviewerNotes })
      });
    }

    /**
     * Mark claim as recovered (for finders)
     */
    async markClaimRecovered(claimId) {
      return await this.request(`/claims?id=${claimId}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: 'recovered',
          handover: { recoveredAt: new Date().toISOString() }
        })
      });
    }

    // ==================== NOTIFICATIONS ====================

    /**
     * Get user notifications
     */
    async getNotifications(userId = this.currentUserId, options = {}) {
      const params = new URLSearchParams({
        userId,
        ...options
      }).toString();
      const response = await this.request(`/notifications?${params}`);
      return response.data || [];
    }

    /**
     * Mark notification as read
     */
    async markNotificationRead(notifId, read = true) {
      return await this.request(`/notifications?id=${notifId}`, {
        method: 'PUT',
        body: JSON.stringify({ read })
      });
    }

    /**
     * Mark all notifications as read
     */
    async markAllNotificationsRead(userId = this.currentUserId) {
      const notifications = await this.getNotifications(userId, { read: 'false' });
      await Promise.all(notifications.map(n => this.markNotificationRead(n.id)));
    }

    // ==================== AUTH ====================

    /**
     * Login with student ID (returns token and user info)
     */
    async login(studentId, name = null, department = null, email = null) {
      const response = await this.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ studentId, name, department, email })
      });

      if (response.success && response.data) {
        this.currentUserId = response.data.user.id;
        return response.data;
      }
      return null;
    }

    // ==================== TRAFFIC ====================

    /**
     * Fetch traffic statistics for the dashboard
     */
    async fetchTrafficStats() {
      const response = await this.request('/traffic');
      if (response.success) {
        return { success: true, data: response.data };
      }
      return { success: false, error: response.error };
    }

    /**
     * Record a page view
     */
    async recordPageView(page) {
      const response = await this.request('/traffic', {
        method: 'POST',
        body: JSON.stringify({ page, userId: this.currentUserId })
      });
      return response;
    }
  }

  // Expose as global for browser usage
  window.FindITApi = FindITApiClient;

  // Export for module usage (if modules are supported)
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FindITApiClient;
  }

})();