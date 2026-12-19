/**
 * @fileoverview Blur Policy Microservice.
 * Translates user settings into deterministic DOM policy flags and CSS custom properties.
 */

export class BlurPolicyService {
  /**
   * @param {Object} contracts
   */
  constructor(contracts) {
    this.contracts = contracts;
  }

  /**
   * Computes the active blur policy from settings.
   * @param {import('../shared/contracts.js').BlurSettings} settings
   * @returns {{
   *   enabled: boolean,
   *   blurChatScreen: boolean,
   *   blurChatList: boolean,
   *   chatListMode: 'combined'|'separate',
   *   cssVariables: Record<string, string>
   * }}
   */
  computePolicy(settings) {
    const hoverDelay = `${settings.hoverRevealDelayMs}ms`;
    const blurRadius = `${settings.blurRadiusPx}px`;

    return {
      enabled: settings.enabled,
      blurChatScreen: settings.enabled && settings.blurChatScreen,
      blurChatList: settings.enabled && settings.blurChatList,
      chatListMode: settings.chatListMode,
      sections: settings.sections || this.contracts.DEFAULT_SETTINGS.sections,
      cssVariables: {
        '--wa-blur-radius': blurRadius,
        '--wa-blur-hover-delay': hoverDelay
      }
    };
  }
}
