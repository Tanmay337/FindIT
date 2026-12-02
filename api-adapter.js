/**
 * FindIT Script Adapter
 * This file patches the existing frontend to use the backend API
 *
 * Include this AFTER script.js but BEFORE the app initializes
 */

(function() {
  'use strict';

  // API base URL - Set to your Vercel deployment URL
  const API_BASE_URL = 'https://findit-ii43vhnyy-tanmay-05d5.vercel.app/api';
  // or for local dev: 'http://localhost:3000/api'

  // Create a global API client instance
  const api = new window.FindITApi(API_BASE_URL);

  /**
   * Patch functions to use API instead of localStorage
   */
  function patchScriptToApi() {
    // Store original functions if they exist
    const originalLoadState = window.loadStateFromStorage;
    const originalPersistState = window.saveStateToStorage;

    // Patched load function - fetches all data from API
    window.loadStateFromStorage = async function() {
      try {
        // Fetch all items
        const items = await api.getItems({ limit: 1000 });

        // Fetch all claims
        const claims = await api.getClaims({ limit: 1000 });

        // Get current user
        const user = await api.getUser();

        // Build state object
        const state = {
          version: 3,
          currentUserId: api.getCurrentUser(),
          items: items,
          claims: claims,
          notifications: [], // Will be fetched separately if needed
          users: [], // Will be fetched separately if needed
          settings: { demoMode: true }
        };

        return state;
      } catch (error) {
        console.error('Failed to load state from API:', error);
        // Return empty state as fallback
        return {
          version: 3,
          currentUserId: api.getCurrentUser(),
          items: [],
          claims: [],
          notifications: [],
          users: [],
          settings: { demoMode: true }
        };
      }
    };

    // Patched save function - updates through API
    window.saveStateToStorage = async function(data) {
      // In a real app, you would sync local changes to the server
      // For now, just return true as a placeholder
      console.log('State would be synced to API:', data);
      return true;
    };

    // Helper function to create item
    window.apiCreateItem = function(itemData) {
      return api.createItem({
        title: itemData.title,
        category: itemData.category,
        description: itemData.description,
        zone: itemData.zone,
        locationDetail: itemData.locationDetail,
        dateFound: itemData.dateFound,
        custodyStatus: itemData.custodyStatus,
        finderId: api.getCurrentUser(),
        finderName: itemData.finderName,
        secretQuestion: itemData.secretQuestion,
        secretAnswer: itemData.secretAnswer,
        handoverNote: itemData.handoverNote,
        privatePhoto: itemData.privatePhoto || ''
      });
    };

    // Helper function to create claim
    window.apiCreateClaim = function(claimData) {
      return api.createClaim({
        itemId: claimData.itemId,
        answer: claimData.answer,
        note: claimData.note
      });
    };

    // Helper function to review claim
    window.apiReviewClaim = async function(claimId, decision) {
      const claim = await api.getClaim(claimId);
      if (!claim) return null;

      const updates = { status: decision };

      if (decision === 'approved' && claim.handover) {
        updates.handover = {
          pickupLocation: claim.handover.pickupLocation,
          date: claim.handover.date,
          time: claim.handover.time,
          instructions: claim.handover.instructions
        };
      }

      return await api.reviewClaim(claimId, updates);
    };

    console.log('FindIT API Adapter loaded - API base:', API_BASE_URL);
  }

  // Run the patch when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', patchScriptToApi);
  } else {
    patchScriptToApi();
  }

})();