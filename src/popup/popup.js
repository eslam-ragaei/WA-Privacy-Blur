/**
 * @fileoverview Popup UI Controller.
 * Communicates with the Background API Gateway via `ENDPOINTS.SETTINGS_GET` and `ENDPOINTS.SETTINGS_UPDATE`.
 */

(function initPopup(globalScope) {
  'use strict';

  const { browserAdapter, contracts } = globalScope.WAPrivacy;
  const { ENDPOINTS, CHAT_LIST_MODES } = contracts;

  const elements = {
    enabled: document.getElementById('enabled'),
    tabGroup: document.getElementById('tabGroup'),
    tabEnabled: document.getElementById('tabEnabled'),
    blurChatScreen: document.getElementById('blurChatScreen'),
    blurChatList: document.getElementById('blurChatList'),
    separateMode: document.getElementById('separateMode'),
    secChats: document.getElementById('secChats'),
    secCalls: document.getElementById('secCalls'),
    secChannels: document.getElementById('secChannels'),
    secCommunities: document.getElementById('secCommunities'),
    hoverRevealDelayMs: document.getElementById('hoverRevealDelayMs'),
    hoverDelayValue: document.getElementById('hoverDelayValue'),
    blurRadiusPx: document.getElementById('blurRadiusPx'),
    blurRadiusValue: document.getElementById('blurRadiusValue'),
    statusText: document.getElementById('statusText')
  };

  /**
   * Renders settings into the popup controls.
   * @param {import('../shared/contracts.js').BlurSettings} settings
   */
  function render(settings) {
    elements.enabled.checked = Boolean(settings.enabled);
    elements.blurChatScreen.checked = Boolean(settings.blurChatScreen);
    elements.blurChatList.checked = Boolean(settings.blurChatList);
    elements.separateMode.checked = settings.chatListMode === CHAT_LIST_MODES.SEPARATE;
    const sections = settings.sections || {};
    elements.secChats.checked = sections.chats !== false;
    elements.secCalls.checked = sections.calls !== false;
    elements.secChannels.checked = sections.channels !== false;
    elements.secCommunities.checked = sections.communities !== false;
    elements.hoverRevealDelayMs.value = String(settings.hoverRevealDelayMs);
    elements.hoverDelayValue.textContent = `${settings.hoverRevealDelayMs} ms`;
    elements.blurRadiusPx.value = String(settings.blurRadiusPx);
    elements.blurRadiusValue.textContent = `${settings.blurRadiusPx} px`;
  }

  /**
   * Sends a partial settings update to the API Gateway.
   * @param {Object} patch
   */
  async function updateSettings(patch) {
    elements.statusText.textContent = 'Saving...';
    try {
      const response = await browserAdapter.runtime.sendMessage({
        endpoint: ENDPOINTS.SETTINGS_UPDATE,
        payload: patch
      });
      if (response?.ok && response.data?.settings) {
        render(response.data.settings);
        elements.statusText.textContent = 'Saved';
      } else {
        elements.statusText.textContent = 'Save failed';
      }
    } catch {
      elements.statusText.textContent = 'Connection error';
    }
  }

  async function init() {
    let activeTabId = null;

    try {
      const tabs = await browserAdapter.tabs.query({ active: true, currentWindow: true });
      const activeTab = tabs[0];
      if (activeTab?.id && activeTab.url?.startsWith('https://web.whatsapp.com/')) {
        activeTabId = activeTab.id;
        elements.tabGroup.hidden = false;
        const tabRes = await browserAdapter.runtime.sendMessage({
          endpoint: ENDPOINTS.TAB_STATE_GET,
          payload: { tabId: activeTabId }
        });
        if (tabRes?.ok) {
          elements.tabEnabled.checked = Boolean(tabRes.data?.tabEnabled);
        }
      }

      const response = await browserAdapter.runtime.sendMessage({
        endpoint: ENDPOINTS.SETTINGS_GET
      });
      if (response?.ok && response.data?.settings) {
        render(response.data.settings);
      }
    } catch {
      elements.statusText.textContent = 'Gateway offline';
    }

    elements.tabEnabled.addEventListener('change', async () => {
      if (typeof activeTabId !== 'number') return;
      elements.statusText.textContent = 'Saving...';
      try {
        const res = await browserAdapter.runtime.sendMessage({
          endpoint: ENDPOINTS.TAB_STATE_UPDATE,
          payload: { tabId: activeTabId, tabEnabled: elements.tabEnabled.checked }
        });
        elements.statusText.textContent = res?.ok ? 'Saved' : 'Save failed';
      } catch {
        elements.statusText.textContent = 'Connection error';
      }
    });

    elements.enabled.addEventListener('change', () => {
      updateSettings({ enabled: elements.enabled.checked });
    });

    elements.blurChatScreen.addEventListener('change', () => {
      updateSettings({ blurChatScreen: elements.blurChatScreen.checked });
    });

    elements.blurChatList.addEventListener('change', () => {
      updateSettings({ blurChatList: elements.blurChatList.checked });
    });

    elements.separateMode.addEventListener('change', () => {
      updateSettings({
        chatListMode: elements.separateMode.checked
          ? CHAT_LIST_MODES.SEPARATE
          : CHAT_LIST_MODES.COMBINED
      });
    });

    const updateSections = () => {
      updateSettings({
        sections: {
          chats: elements.secChats.checked,
          calls: elements.secCalls.checked,
          channels: elements.secChannels.checked,
          communities: elements.secCommunities.checked
        }
      });
    };
    elements.secChats.addEventListener('change', updateSections);
    elements.secCalls.addEventListener('change', updateSections);
    elements.secChannels.addEventListener('change', updateSections);
    elements.secCommunities.addEventListener('change', updateSections);

    elements.hoverRevealDelayMs.addEventListener('input', () => {
      elements.hoverDelayValue.textContent = `${elements.hoverRevealDelayMs.value} ms`;
    });
    elements.hoverRevealDelayMs.addEventListener('change', () => {
      updateSettings({ hoverRevealDelayMs: Number(elements.hoverRevealDelayMs.value) });
    });

    elements.blurRadiusPx.addEventListener('input', () => {
      elements.blurRadiusValue.textContent = `${elements.blurRadiusPx.value} px`;
    });
    elements.blurRadiusPx.addEventListener('change', () => {
      updateSettings({ blurRadiusPx: Number(elements.blurRadiusPx.value) });
    });
  }

  init();
})(typeof globalThis !== 'undefined' ? globalThis : self);
