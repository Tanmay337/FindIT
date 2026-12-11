/**
 * FindIT Backend API Client
 * Module to communicate with the FindIT Vercel Serverless + PostgreSQL API
 */

(function () {
  'use strict';

  function getDefaultBaseUrl() {
    if (
      typeof window !== 'undefined' &&
      window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:')
    ) {
      return '/api';
    }
    return 'http://localhost:3000/api';
  }

  let currentUserId = 'USR-101';
  let currentAuthToken = '';

  class FindITApiClient {
    constructor(baseUrl = getDefaultBaseUrl()) {
      this.baseUrl = baseUrl;
      this.currentUserId = currentUserId;
      this.authToken = currentAuthToken;
    }

    setCurrentUser(userId) {
      this.currentUserId = userId;
      currentUserId = userId;
    }

    setAuthToken(token) {
      this.authToken = typeof token === 'string' ? token.trim() : '';
      currentAuthToken = this.authToken;
    }

    getAuthToken() {
      return this.authToken;
    }

    getCurrentUser() {
      return this.currentUserId;
    }

    async request(endpoint, options = {}) {
      const url = `${this.baseUrl}${endpoint}`;
      const authHeaders = this.authToken
        ? { Authorization: `Bearer ${this.authToken}` }
        : {};
      const config = {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
          ...(options.headers || {}),
        },
      };

      const response = await fetch(url, config);
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const message =
          (payload && payload.error) || `HTTP error! status: ${response.status}`;
        const err = new Error(message);
        err.status = response.status;
        throw err;
      }

      return payload;
    }

    // ==================== USERS ====================

    async getUsers(filters = {}) {
      const params = new URLSearchParams(filters).toString();
      const query = params ? `?${params}` : '';
      const response = await this.request(`/users${query}`);
      return response.data || [];
    }

    async getModeratorUsers(requesterId = this.currentUserId, filters = {}) {
      const effectiveRequester = requesterId || this.currentUserId || '';
      const params = new URLSearchParams({
        moderator: 'true',
        requesterId: effectiveRequester,
        limit: '500',
        ...filters,
      }).toString();
      const response = await this.request(`/users?${params}`, {
        headers: effectiveRequester ? { 'X-User-Id': effectiveRequester } : {},
      });
      return response.data || [];
    }

    async getUser(userId = this.currentUserId) {
      const response = await this.request(`/users/${encodeURIComponent(userId)}`);
      if (response.success && response.data && response.data.user) {
        return response.data.user;
      }
      return null;
    }

    async getProfile(userId = this.currentUserId) {
      const response = await this.request(`/users/${encodeURIComponent(userId)}`);
      return response.success ? response.data : null;
    }

    async updateUser(userId, updates) {
      return this.request(`/users/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
    }

    async deleteUser(userId, requesterId = this.currentUserId) {
      const effectiveRequester = requesterId || this.currentUserId || '';
      const query = effectiveRequester
        ? `?requesterId=${encodeURIComponent(effectiveRequester)}`
        : '';
      return this.request(`/users/${encodeURIComponent(userId)}${query}`, {
        method: 'DELETE',
        headers: effectiveRequester ? { 'X-User-Id': effectiveRequester } : {},
      });
    }

    // ==================== ITEMS ====================

    async getItems(filters = {}) {
      const params = new URLSearchParams(filters).toString();
      const query = params ? `?${params}` : '';
      const response = await this.request(`/items${query}`);
      return response.data || [];
    }

    async getItem(itemId) {
      const response = await this.request(`/items/${encodeURIComponent(itemId)}`);
      return response.success ? response.data : null;
    }

    async createItem(itemData) {
      return this.request('/items', {
        method: 'POST',
        body: JSON.stringify(itemData),
      });
    }

    async updateItem(itemId, updates) {
      return this.request(`/items/${encodeURIComponent(itemId)}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
    }

    async deleteItem(itemId, requesterId = this.currentUserId) {
      const effectiveRequester = requesterId || this.currentUserId || '';
      const query = effectiveRequester
        ? `?requesterId=${encodeURIComponent(effectiveRequester)}`
        : '';
      return this.request(`/items/${encodeURIComponent(itemId)}${query}`, {
        method: 'DELETE',
        headers: effectiveRequester ? { 'X-User-Id': effectiveRequester } : {},
      });
    }

    // ==================== CLAIMS ====================

    async getClaims(filters = {}) {
      const params = new URLSearchParams(filters).toString();
      const query = params ? `?${params}` : '';
      const response = await this.request(`/claims${query}`);
      return response.data || [];
    }

    async getClaimsForItem(itemId) {
      return this.getClaims({ itemId });
    }

    async getClaimsByUser(claimantId) {
      return this.getClaims({ claimantId });
    }

    async getClaim(claimId) {
      const response = await this.request(`/claims/${encodeURIComponent(claimId)}`);
      return response.success ? response.data : null;
    }

    async createClaim(claimData) {
      return this.request('/claims', {
        method: 'POST',
        body: JSON.stringify({
          ...claimData,
          claimantId: claimData.claimantId || this.currentUserId,
        }),
      });
    }

    async reviewClaim(claimId, { status, handover, reviewerNotes }) {
      return this.request(`/claims/${encodeURIComponent(claimId)}`, {
        method: 'PUT',
        body: JSON.stringify({ status, handover, reviewerNotes }),
      });
    }

    async withdrawClaim(claimId) {
      return this.request(`/claims/${encodeURIComponent(claimId)}`, {
        method: 'DELETE',
      });
    }

    async markItemRecovered(itemId, handoverCode = '') {
      return this.updateItem(itemId, {
        status: 'recovered',
        recoveredAt: new Date().toISOString(),
        ...(handoverCode ? { handoverCode } : {}),
      });
    }

    // ==================== NOTIFICATIONS ====================

    async getNotifications(userId = this.currentUserId, options = {}) {
      const params = new URLSearchParams({
        userId,
        ...options,
      }).toString();
      const response = await this.request(`/notifications?${params}`);
      return response.data || [];
    }

    async markNotificationRead(notifId, read = true) {
      return this.request(`/notifications/${encodeURIComponent(notifId)}`, {
        method: 'PUT',
        body: JSON.stringify({ read }),
      });
    }

    async markAllNotificationsRead(userId = this.currentUserId) {
      return this.request(
        `/notifications?userId=${encodeURIComponent(userId)}&markAllRead=true`,
        {
          method: 'PUT',
          body: JSON.stringify({ userId, markAllRead: true }),
        }
      );
    }

    // ==================== AUTH ====================

    async login(studentId, password) {
      const response = await this.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ studentId, password }),
      });

      if (response.success && response.data) {
        this.setCurrentUser(response.data.user.id);
        this.setAuthToken(response.data.token || '');
        return response.data;
      }
      return null;
    }

    async signup({ studentId, email, otp, password }) {
      const response = await this.request('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ studentId, email, otp, password }),
      });

      if (response.success && response.data) {
        this.setCurrentUser(response.data.user.id);
        this.setAuthToken(response.data.token || '');
        return response.data;
      }
      return null;
    }

    async sendEmailOtp({ studentId, email = '', purpose = 'login' }) {
      const response = await this.request('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ studentId, ...(email ? { email } : {}), purpose }),
      });
      return (response && response.data) || null;
    }

    async loginWithOtp({ studentId, otp }) {
      const response = await this.request('/auth/login-otp', {
        method: 'POST',
        body: JSON.stringify({ studentId, otp }),
      });

      if (response.success && response.data) {
        this.setCurrentUser(response.data.user.id);
        this.setAuthToken(response.data.token || '');
        return response.data;
      }
      return null;
    }

    async lookupRosterStudent(studentId) {
      const response = await this.request(
        `/auth/roster?studentId=${encodeURIComponent(String(studentId || '').trim())}`
      );
      return (response && response.data) || { found: false, claimed: false, student: null };
    }

    logout() {
      this.currentUserId = null;
      currentUserId = null;
      this.setAuthToken('');
    }

    // ==================== TRAFFIC ====================

    async fetchTrafficStats() {
      const response = await this.request('/traffic');
      if (response.success) {
        return { success: true, data: response.data };
      }
      return { success: false, error: response.error };
    }

    async recordPageView(page) {
      return this.request('/traffic', {
        method: 'POST',
        body: JSON.stringify({ page, userId: this.currentUserId }),
      });
    }

    // ==================== PASSWORD RESET ====================

    async resetPassword(data) {
      return this.request('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    }
  }

  if (typeof window !== 'undefined') {
    window.FindITApi = FindITApiClient;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FindITApiClient;
  }
})();
