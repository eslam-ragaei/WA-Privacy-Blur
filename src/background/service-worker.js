/**
 * @fileoverview Background API Gateway (Service Worker).
 * Routes internal microservice endpoints and broadcasts state updates to WhatsApp Web tabs.
 */

import '../shared/browser-adapter.js';
import '../shared/contracts.js';
import { StorageService } from '../services/storage-service.js';
import { BlurPolicyService } from '../services/blur-policy-service.js';

const { browserAdapter, contracts } = globalThis.WAPrivacy;
const { ENDPOINTS } = contracts;

const storageService = new StorageService(browserAdapter, contracts);
const blurPolicyService = new BlurPolicyService(contracts);

/**
 * Computes the effective policy for a specific tab.
 * @param {Object} settings
 * @param {number|undefined} tabId
 * @returns {Promise<Object>}
 */
async function computePolicyForTab(settings, tabId) {
  const tabEnabled = await storageService.getTabEnabled(tabId);
  return blurPolicyService.computePolicy({
    ...settings,
    enabled: settings.enabled && tabEnabled
  });
}

/**
 * Broadcasts updated settings & per-tab computed policy to all WhatsApp Web tabs.
 * @param {Object} settings
 * @returns {Promise<void>}
 */
async function broadcastSettingsChanged(settings) {
  const tabs = await browserAdapter.tabs.query({ url: 'https://web.whatsapp.com/*' });
  await Promise.all(
    tabs.map(async (tab) => {
      const policy = await computePolicyForTab(settings, tab.id);
      return browserAdapter.tabs.sendMessage(tab.id, {
        endpoint: ENDPOINTS.EVENT_SETTINGS_CHANGED,
        payload: { settings, policy }
      });
    })
  );
}

/**
 * Central API Gateway router.
 * @param {Object} message
 * @returns {Promise<{ok: boolean, data?: any, error?: string}>}
 */
async function handleApiRequest(message, sender) {
  const { endpoint, payload } = message || {};
  const tabId = payload?.tabId ?? sender?.tab?.id;

  switch (endpoint) {
    case ENDPOINTS.SETTINGS_GET: {
      const settings = await storageService.getSettings();
      const policy = await computePolicyForTab(settings, tabId);
      return { ok: true, data: { settings, policy } };
    }

    case ENDPOINTS.SETTINGS_UPDATE: {
      const settings = await storageService.updateSettings(payload || {});
      const policy = await computePolicyForTab(settings, tabId);
      await broadcastSettingsChanged(settings);
      return { ok: true, data: { settings, policy } };
    }

    case ENDPOINTS.TAB_STATE_GET: {
      const tabEnabled = await storageService.getTabEnabled(tabId);
      return { ok: true, data: { tabId, tabEnabled } };
    }

    case ENDPOINTS.TAB_STATE_UPDATE: {
      const tabEnabled = await storageService.setTabEnabled(tabId, payload?.tabEnabled);
      const settings = await storageService.getSettings();
      const policy = await computePolicyForTab(settings, tabId);
      if (typeof tabId === 'number') {
        await browserAdapter.tabs.sendMessage(tabId, {
          endpoint: ENDPOINTS.EVENT_SETTINGS_CHANGED,
          payload: { settings, policy }
        });
      }
      return { ok: true, data: { tabId, tabEnabled, policy } };
    }

    case ENDPOINTS.BLUR_POLICY_COMPUTE: {
      const settings = await storageService.getSettings();
      const policy = blurPolicyService.computePolicy(settings);
      return { ok: true, data: { policy } };
    }

    case ENDPOINTS.HEALTH_CHECK: {
      return {
        ok: true,
        data: {
          status: 'healthy',
          services: ['storage-service', 'blur-policy-service'],
          timestamp: Date.now()
        }
      };
    }

    default:
      return { ok: false, error: `Unknown endpoint: ${String(endpoint)}` };
  }
}

if (browserAdapter.runtime.onInstalled) {
  browserAdapter.runtime.onInstalled.addListener(() => {
    storageService.ensureInitialized().catch(() => {});
  });
}

if (browserAdapter.runtime.onMessage) {
  browserAdapter.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleApiRequest(message, sender)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Internal error' }));
    return true; // Keep message channel open for async response
  });
}

if (browserAdapter.raw?.tabs?.onRemoved) {
  browserAdapter.raw.tabs.onRemoved.addListener((tabId) => {
    storageService.removeTabState(tabId).catch(() => {});
  });
}
