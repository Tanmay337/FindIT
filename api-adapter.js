/**
 * FindIT Script Adapter
 * Instantiates the shared FindITApi client for script.js before initialization.
 */

(function () {
  'use strict';

  const isHttp =
    typeof window !== 'undefined' &&
    window.location &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:');

  const API_BASE_URL = isHttp ? '/api' : 'http://localhost:3000/api';
  const api = new window.FindITApi(API_BASE_URL);

  window.findITApi = api;
  window.api = api;

  /**
   * Load full application state from the PostgreSQL-backed API.
   */
  window.loadStateFromBackend = async function (preferredUserId) {
    const activeUserId = preferredUserId || api.getCurrentUser() || 'USR-101';
    api.setCurrentUser(activeUserId);

    const [users, items, claims, notifications] = await Promise.all([
      api.getUsers({ limit: 100 }),
      api.getItems({ status: 'all', limit: 1000 }),
      api.getClaims({ limit: 1000 }),
      api.getNotifications(activeUserId, { limit: 50 }),
    ]);

    const resolvedUserId = activeUserId;

    return {
      version: 3,
      currentUserId: resolvedUserId,
      users: Array.isArray(users) ? users : [],
      items: Array.isArray(items) ? items : [],
      claims: Array.isArray(claims) ? claims : [],
      notifications: Array.isArray(notifications) ? notifications : [],
      settings: { demoMode: false },
    };
  };

  window.apiCreateItem = function (itemData) {
    return api.createItem({
      title: itemData.title,
      category: itemData.category,
      description: itemData.description,
      zone: itemData.zone,
      locationDetail: itemData.locationDetail,
      dateFound: itemData.dateFound,
      custodyStatus: itemData.custodyStatus,
      finderId: itemData.finderId || api.getCurrentUser(),
      finderName: itemData.finderName,
      secretQuestion: itemData.secretQuestion,
      secretAnswer: itemData.secretAnswer,
      handoverNote: itemData.handoverNote,
      privatePhoto: itemData.privatePhoto || '',
    });
  };

  window.apiCreateClaim = function (claimData) {
    return api.createClaim({
      itemId: claimData.itemId,
      claimantId: claimData.claimantId || api.getCurrentUser(),
      claimantName: claimData.claimantName,
      answer: claimData.answer,
      note: claimData.note,
    });
  };

  window.apiReviewClaim = function (claimId, decision, handover) {
    return api.reviewClaim(claimId, { status: decision, handover });
  };

  window.apiSendOTP = function (data) {
    return api.sendOTP(data);
  };

  window.apiVerifyOTP = function (data) {
    return api.verifyOTP(data);
  };

  window.apiResetPassword = function (data) {
    return api.resetPassword(data);
  };
})();
