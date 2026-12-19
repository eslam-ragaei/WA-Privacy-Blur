/**
 * @fileoverview Cross-browser WebExtension API adapter.
 * Normalizes `browser.*` (Firefox/Safari) and `chrome.*` (Chromium) into a unified Promise-based API.
 */

(function initBrowserAdapter(globalScope) {
  'use strict';

  const rawApi = typeof globalScope.browser !== 'undefined'
    ? globalScope.browser
    : globalScope.chrome;

  /**
   * Sends a message to the extension's API Gateway (background service worker).
   * @param {Object} payload
   * @returns {Promise<any>}
   */
  function sendMessage(payload) {
    if (typeof globalScope.browser !== 'undefined' && rawApi?.runtime?.sendMessage) {
      return rawApi.runtime.sendMessage(payload);
    }
    return new Promise((resolve, reject) => {
      if (!rawApi?.runtime?.sendMessage) {
        reject(new Error('Extension runtime.sendMessage is unavailable.'));
        return;
      }
      rawApi.runtime.sendMessage(payload, (response) => {
        const lastError = rawApi.runtime.lastError;
        if (lastError) {
          reject(new Error(lastError.message));
          return;
        }
        resolve(response);
      });
    });
  }

  /**
   * Reads keys from extension storage (prefers sync, falls back to local).
   * @param {string|string[]|Object} keys
   * @returns {Promise<Object>}
   */
  function storageGet(keys) {
    const area = rawApi?.storage?.sync || rawApi?.storage?.local;
    if (!area) {
      return Promise.reject(new Error('Extension storage API is unavailable.'));
    }
    if (typeof globalScope.browser !== 'undefined') {
      return area.get(keys);
    }
    return new Promise((resolve, reject) => {
      area.get(keys, (result) => {
        if (rawApi.runtime.lastError) {
          reject(new Error(rawApi.runtime.lastError.message));
          return;
        }
        resolve(result);
      });
    });
  }

  /**
   * Writes key-value pairs to extension storage.
   * @param {Object} items
   * @returns {Promise<void>}
   */
  function storageSet(items) {
    const area = rawApi?.storage?.sync || rawApi?.storage?.local;
    if (!area) {
      return Promise.reject(new Error('Extension storage API is unavailable.'));
    }
    if (typeof globalScope.browser !== 'undefined') {
      return area.set(items);
    }
    return new Promise((resolve, reject) => {
      area.set(items, () => {
        if (rawApi.runtime.lastError) {
          reject(new Error(rawApi.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  }

  /**
   * Queries active tabs matching a URL pattern.
   * @param {Object} queryInfo
   * @returns {Promise<Array>}
   */
  function tabsQuery(queryInfo) {
    if (!rawApi?.tabs?.query) {
      return Promise.resolve([]);
    }
    if (typeof globalScope.browser !== 'undefined') {
      return rawApi.tabs.query(queryInfo);
    }
    return new Promise((resolve) => {
      rawApi.tabs.query(queryInfo, (tabs) => resolve(tabs || []));
    });
  }

  /**
   * Sends a message to a specific tab.
   * @param {number} tabId
   * @param {Object} message
   * @returns {Promise<any>}
   */
  function tabsSendMessage(tabId, message) {
    if (!rawApi?.tabs?.sendMessage) {
      return Promise.resolve(null);
    }
    if (typeof globalScope.browser !== 'undefined') {
      return rawApi.tabs.sendMessage(tabId, message).catch(() => null);
    }
    return new Promise((resolve) => {
      rawApi.tabs.sendMessage(tabId, message, (response) => {
        if (rawApi.runtime.lastError) {
          resolve(null);
          return;
        }
        resolve(response);
      });
    });
  }

  const adapter = {
    raw: rawApi,
    runtime: {
      sendMessage,
      onMessage: rawApi?.runtime?.onMessage,
      onInstalled: rawApi?.runtime?.onInstalled
    },
    storage: {
      get: storageGet,
      set: storageSet
    },
    tabs: {
      query: tabsQuery,
      sendMessage: tabsSendMessage
    }
  };

  globalScope.WAPrivacy = globalScope.WAPrivacy || {};
  globalScope.WAPrivacy.browserAdapter = adapter;
})(typeof globalThis !== 'undefined' ? globalThis : self);
