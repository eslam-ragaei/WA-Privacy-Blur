/**
 * @fileoverview Shared API contracts, endpoints, and default configuration
 * for the WA Privacy Blur microservices.
 */

(function initContracts(globalScope) {
  'use strict';

  /**
   * Microservice API endpoints routed through the Background API Gateway.
   * @readonly
   * @enum {string}
   */
  const ENDPOINTS = Object.freeze({
    SETTINGS_GET: 'api/v1/settings/get',
    SETTINGS_UPDATE: 'api/v1/settings/update',
    TAB_STATE_GET: 'api/v1/tab/state/get',
    TAB_STATE_UPDATE: 'api/v1/tab/state/update',
    BLUR_POLICY_COMPUTE: 'api/v1/blur-policy/compute',
    HEALTH_CHECK: 'api/v1/health',
    EVENT_SETTINGS_CHANGED: 'events/v1/settings-changed'
  });

  /**
   * Blur mode for the sidebar chat list items.
   * - 'combined': Entire chat row (avatar, username, message) unblurs together on hover.
   * - 'separate': Avatar + username unblur independently from the message preview underneath.
   * @readonly
   * @enum {string}
   */
  const CHAT_LIST_MODES = Object.freeze({
    COMBINED: 'combined',
    SEPARATE: 'separate'
  });

  /**
   * Default extension settings.
   * @typedef {Object} BlurSettings
   * @property {boolean} enabled - Master switch for blurring.
   * @property {boolean} blurChatScreen - Blur the active conversation pane as one area.
   * @property {boolean} blurChatList - Blur each chat item in the sidebar.
   * @property {'combined'|'separate'} chatListMode - Whether username/avatar and message blur separately.
   * @property {number} hoverRevealDelayMs - Time in milliseconds before blur is gone on hover (0 - 3000ms).
   * @property {number} blurRadiusPx - Blur intensity in pixels (2 - 20px).
   */

  /** @type {BlurSettings} */
  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    blurChatScreen: true,
    blurChatList: true,
    chatListMode: CHAT_LIST_MODES.SEPARATE,
    hoverRevealDelayMs: 150,
    blurRadiusPx: 8,
    sections: Object.freeze({
      chats: true,
      calls: true,
      channels: true,
      communities: true
    })
  });

  const LIMITS = Object.freeze({
    MIN_HOVER_DELAY_MS: 0,
    MAX_HOVER_DELAY_MS: 3000,
    MIN_BLUR_RADIUS_PX: 2,
    MAX_BLUR_RADIUS_PX: 24
  });

  globalScope.WAPrivacy = globalScope.WAPrivacy || {};
  globalScope.WAPrivacy.contracts = {
    ENDPOINTS,
    CHAT_LIST_MODES,
    DEFAULT_SETTINGS,
    LIMITS
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
