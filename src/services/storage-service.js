/**
 * @fileoverview Storage Microservice.
 * Owns persistence, schema sanitization, and boundary validation for user settings.
 */

const STORAGE_KEY = 'wa_privacy_blur_settings';
const TAB_STATES_KEY = 'wa_privacy_blur_tab_states';

/**
 * Clamps a numeric value between min and max.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @param {number} fallback
 * @returns {number}
 */
function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

/**
 * Sanitizes a partial or full settings object against the contract.
 * @param {Object} raw
 * @param {Object} contracts
 * @returns {import('../shared/contracts.js').BlurSettings}
 */
function sanitizeSettings(raw, contracts) {
  const { DEFAULT_SETTINGS, CHAT_LIST_MODES, LIMITS } = contracts;
  const source = raw && typeof raw === 'object' ? raw : {};

  return {
    enabled: typeof source.enabled === 'boolean' ? source.enabled : DEFAULT_SETTINGS.enabled,
    blurChatScreen: typeof source.blurChatScreen === 'boolean'
      ? source.blurChatScreen
      : DEFAULT_SETTINGS.blurChatScreen,
    blurChatList: typeof source.blurChatList === 'boolean'
      ? source.blurChatList
      : DEFAULT_SETTINGS.blurChatList,
    chatListMode: source.chatListMode === CHAT_LIST_MODES.COMBINED ||
      source.chatListMode === CHAT_LIST_MODES.SEPARATE
      ? source.chatListMode
      : DEFAULT_SETTINGS.chatListMode,
    hoverRevealDelayMs: clampNumber(
      source.hoverRevealDelayMs,
      LIMITS.MIN_HOVER_DELAY_MS,
      LIMITS.MAX_HOVER_DELAY_MS,
      DEFAULT_SETTINGS.hoverRevealDelayMs
    ),
    blurRadiusPx: clampNumber(
      source.blurRadiusPx,
      LIMITS.MIN_BLUR_RADIUS_PX,
      LIMITS.MAX_BLUR_RADIUS_PX,
      DEFAULT_SETTINGS.blurRadiusPx
    ),
    sections: {
      chats: typeof source.sections?.chats === 'boolean'
        ? source.sections.chats
        : DEFAULT_SETTINGS.sections.chats,
      calls: typeof source.sections?.calls === 'boolean'
        ? source.sections.calls
        : DEFAULT_SETTINGS.sections.calls,
      channels: typeof source.sections?.channels === 'boolean'
        ? source.sections.channels
        : DEFAULT_SETTINGS.sections.channels,
      communities: typeof source.sections?.communities === 'boolean'
        ? source.sections.communities
        : DEFAULT_SETTINGS.sections.communities
    }
  };
}

export class StorageService {
  /**
   * @param {Object} browserAdapter
   * @param {Object} contracts
   */
  constructor(browserAdapter, contracts) {
    this.browser = browserAdapter;
    this.contracts = contracts;
  }

  /**
   * Retrieves current settings, falling back to defaults.
   * @returns {Promise<import('../shared/contracts.js').BlurSettings>}
   */
  async getSettings() {
    const result = await this.browser.storage.get(STORAGE_KEY);
    return sanitizeSettings(result?.[STORAGE_KEY], this.contracts);
  }

  /**
   * Merges and persists a settings patch.
   * @param {Partial<import('../shared/contracts.js').BlurSettings>} patch
   * @returns {Promise<import('../shared/contracts.js').BlurSettings>}
   */
  async updateSettings(patch) {
    const current = await this.getSettings();
    const next = sanitizeSettings({ ...current, ...patch }, this.contracts);
    await this.browser.storage.set({ [STORAGE_KEY]: next });
    return next;
  }

  /**
   * Initializes storage with defaults on first install.
   * @returns {Promise<void>}
   */
  async ensureInitialized() {
    const result = await this.browser.storage.get(STORAGE_KEY);
    if (!result?.[STORAGE_KEY]) {
      await this.browser.storage.set({ [STORAGE_KEY]: this.contracts.DEFAULT_SETTINGS });
    }
  }

  /**
   * Gets whether blur is enabled for a specific tab (defaults to true).
   * @param {number|undefined} tabId
   * @returns {Promise<boolean>}
   */
  async getTabEnabled(tabId) {
    if (typeof tabId !== 'number') return true;
    const result = await this.browser.storage.get(TAB_STATES_KEY);
    const map = result?.[TAB_STATES_KEY] || {};
    return typeof map[tabId] === 'boolean' ? map[tabId] : true;
  }

  /**
   * Sets whether blur is enabled for a specific tab.
   * @param {number} tabId
   * @param {boolean} enabled
   * @returns {Promise<boolean>}
   */
  async setTabEnabled(tabId, enabled) {
    if (typeof tabId !== 'number') return true;
    const result = await this.browser.storage.get(TAB_STATES_KEY);
    const map = { ...(result?.[TAB_STATES_KEY] || {}), [tabId]: Boolean(enabled) };
    await this.browser.storage.set({ [TAB_STATES_KEY]: map });
    return map[tabId];
  }

  /**
   * Cleans up stored state when a tab is closed.
   * @param {number} tabId
   * @returns {Promise<void>}
   */
  async removeTabState(tabId) {
    if (typeof tabId !== 'number') return;
    const result = await this.browser.storage.get(TAB_STATES_KEY);
    const map = { ...(result?.[TAB_STATES_KEY] || {}) };
    if (tabId in map) {
      delete map[tabId];
      await this.browser.storage.set({ [TAB_STATES_KEY]: map });
    }
  }
}
