/**
 * @fileoverview Content Script Blur Engine.
 * Connects to the Background API Gateway, applies blur policy attributes
 * and CSS variables, and reacts to live settings updates.
 */

(function initBlurEngine(globalScope) {
  'use strict';

  const { browserAdapter, contracts, domObserver } = globalScope.WAPrivacy;
  const { ENDPOINTS } = contracts;

  /**
   * Applies the computed blur policy to the document root.
   * @param {Object} policy
   */
  function applyPolicy(policy) {
    if (!policy) return;
    const root = document.documentElement;

    root.setAttribute('data-wa-blur-chat-screen', String(Boolean(policy.blurChatScreen)));
    root.setAttribute('data-wa-blur-chat-list', String(Boolean(policy.blurChatList)));
    root.setAttribute('data-wa-blur-list-mode', String(policy.chatListMode || 'separate'));

    const sections = policy.sections || {};
    root.setAttribute('data-wa-blur-section-chats', String(sections.chats !== false));
    root.setAttribute('data-wa-blur-section-calls', String(sections.calls !== false));
    root.setAttribute('data-wa-blur-section-channels', String(sections.channels !== false));
    root.setAttribute('data-wa-blur-section-communities', String(sections.communities !== false));

    if (policy.cssVariables) {
      for (const [key, value] of Object.entries(policy.cssVariables)) {
        root.style.setProperty(key, value);
      }
    }
  }

  /**
   * Initializes the blur engine on WhatsApp Web.
   */
  async function bootstrap() {
    domObserver.start();

    try {
      const response = await browserAdapter.runtime.sendMessage({
        endpoint: ENDPOINTS.SETTINGS_GET
      });
      if (response?.ok && response.data?.policy) {
        applyPolicy(response.data.policy);
      }
    } catch {
      // Fallback: if background is waking up, retry once shortly
      setTimeout(async () => {
        try {
          const retry = await browserAdapter.runtime.sendMessage({
            endpoint: ENDPOINTS.SETTINGS_GET
          });
          if (retry?.ok && retry.data?.policy) {
            applyPolicy(retry.data.policy);
          }
        } catch {
          // Ignore if extension context was invalidated
        }
      }, 300);
    }

    if (browserAdapter.runtime.onMessage) {
      browserAdapter.runtime.onMessage.addListener((message) => {
        if (message?.endpoint === ENDPOINTS.EVENT_SETTINGS_CHANGED && message.payload?.policy) {
          applyPolicy(message.payload.policy);
        }
      });
    }
  }

  bootstrap();
})(typeof globalThis !== 'undefined' ? globalThis : self);
