/**
 * @fileoverview Resilient DOM Observer for WhatsApp Web's dynamic React tree.
 * Tags chat list items so identity (avatar + username) and message preview
 * can be blurred independently when `separate` mode is active.
 */

(function initDomObserver(globalScope) {
  'use strict';

  const IDENTITY_CLASS = 'wa-blur-identity';
  const MESSAGE_CLASS = 'wa-blur-message';

  /**
   * Tags a single chat list row's identity and message containers.
   * @param {Element} row
   */
  function tagChatRow(row) {
    if (!row || row.nodeType !== Node.ELEMENT_NODE) return;

    // Avatar container (usually first child or [data-testid="chat-list-avatar"])
    const avatar = row.querySelector('[data-testid="chat-list-avatar"]') || row.querySelector('img')?.parentElement;
    if (avatar && !avatar.classList.contains(IDENTITY_CLASS)) {
      avatar.classList.add(IDENTITY_CLASS);
    }

    // Username / chat title
    const title = row.querySelector('[data-testid="cell-frame-title"]') ||
      row.querySelector('[role="gridcell"] > div:first-child');
    if (title && !title.classList.contains(IDENTITY_CLASS)) {
      title.classList.add(IDENTITY_CLASS);
    }

    // Message preview underneath
    const message = row.querySelector('[data-testid="last-msg-status"]')?.parentElement ||
      row.querySelector('[data-testid="cell-frame-secondary"]') ||
      row.querySelector('[role="gridcell"] > div:nth-child(2)');
    if (message && !message.classList.contains(MESSAGE_CLASS)) {
      message.classList.add(MESSAGE_CLASS);
    }
  }

  /**
   * Detects which WhatsApp Web navigation tab is currently active
   * (chats, calls, channels, communities) and sets `data-wa-active-section`.
   */
  function detectActiveSection() {
    const selectedTab = document.querySelector('[role="tablist"] [aria-selected="true"], header [aria-pressed="true"]');
    const label = (
      selectedTab?.getAttribute('aria-label') ||
      selectedTab?.getAttribute('title') ||
      document.querySelector('header h1, header [data-testid="chatlist-header"]')?.textContent ||
      ''
    ).toLowerCase();

    let section = 'chats';
    if (label.includes('call')) section = 'calls';
    else if (label.includes('channel') || label.includes('update')) section = 'channels';
    else if (label.includes('communit') || label.includes('group')) section = 'communities';

    document.documentElement.setAttribute('data-wa-active-section', section);
  }

  /**
   * Scans the sidebar & navigation drawers (Chats, Calls, Channels, Communities)
   * and tags all visible list rows outside `#main`.
   */
  function scanChatList() {
    detectActiveSection();
    const rows = document.querySelectorAll('[role="listitem"], [data-testid="cell-frame-container"]');
    for (const row of rows) {
      if (row.closest('#main')) continue;
      tagChatRow(row);
    }
  }

  /**
   * Starts observing WhatsApp Web DOM mutations.
   * @returns {MutationObserver}
   */
  function start() {
    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        scanChatList();
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    scanChatList();
    return observer;
  }

  globalScope.WAPrivacy = globalScope.WAPrivacy || {};
  globalScope.WAPrivacy.domObserver = {
    start,
    scanChatList
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
