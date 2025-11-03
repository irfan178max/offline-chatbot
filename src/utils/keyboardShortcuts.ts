// Advanced keyboard shortcuts system for power users

export interface ShortcutAction {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  description: string;
  action: () => void;
  category: string;
}

export class KeyboardShortcutManager {
  private shortcuts: Map<string, ShortcutAction> = new Map();
  private isEnabled: boolean = true;

  constructor() {
    this.bindGlobalListener();
  }

  // Register a new shortcut
  register(shortcut: ShortcutAction): void {
    const key = this.generateKey(shortcut);
    this.shortcuts.set(key, shortcut);
  }

  // Unregister a shortcut
  unregister(key: string, modifiers?: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean }): void {
    const shortcutKey = modifiers ? this.generateKeyFromModifiers(key, modifiers) : key;
    this.shortcuts.delete(shortcutKey);
  }

  // Enable/disable shortcuts
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  // Get all registered shortcuts grouped by category
  getAllShortcuts(): Record<string, ShortcutAction[]> {
    const grouped: Record<string, ShortcutAction[]> = {};
    
    for (const shortcut of this.shortcuts.values()) {
      if (!grouped[shortcut.category]) {
        grouped[shortcut.category] = [];
      }
      grouped[shortcut.category].push(shortcut);
    }

    return grouped;
  }

  private generateKey(shortcut: ShortcutAction): string {
    return this.generateKeyFromModifiers(shortcut.key, {
      ctrlKey: shortcut.ctrlKey,
      metaKey: shortcut.metaKey,
      shiftKey: shortcut.shiftKey,
      altKey: shortcut.altKey
    });
  }

  private generateKeyFromModifiers(
    key: string, 
    modifiers: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean }
  ): string {
    const parts = [];
    if (modifiers.ctrlKey) parts.push('ctrl');
    if (modifiers.metaKey) parts.push('meta');
    if (modifiers.shiftKey) parts.push('shift');
    if (modifiers.altKey) parts.push('alt');
    parts.push(key.toLowerCase());
    return parts.join('+');
  }

  private bindGlobalListener(): void {
    document.addEventListener('keydown', (event) => {
      if (!this.isEnabled) return;

      // Don't trigger shortcuts when typing in inputs (except for specific cases)
      const target = event.target as HTMLElement;
      const isInputField = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.contentEditable === 'true';
      
      // Allow certain shortcuts even in input fields
      const allowedInInputs = ['Escape', 'F11'];
      if (isInputField && !allowedInInputs.includes(event.key)) {
        // Only allow Ctrl/Cmd shortcuts in input fields
        if (!(event.ctrlKey || event.metaKey)) return;
      }

      const key = this.generateKeyFromModifiers(event.key, {
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey
      });

      const shortcut = this.shortcuts.get(key);
      if (shortcut) {
        event.preventDefault();
        event.stopPropagation();
        shortcut.action();
      }
    });
  }
}

// Create global instance
export const shortcutManager = new KeyboardShortcutManager();

// Predefined shortcut categories
export const SHORTCUT_CATEGORIES = {
  CHAT: 'Chat Controls',
  VOICE: 'Voice Controls',
  NAVIGATION: 'Navigation',
  SETTINGS: 'Settings',
  SYSTEM: 'System'
} as const;

// Register default shortcuts
export const registerDefaultShortcuts = (actions: {
  toggleVoice: () => void;
  clearChat: () => void;
  stopSpeaking: () => void;
  newSession: () => void;
  exportChat: () => void;
  toggleSidebar: () => void;
  toggleFullscreen: () => void;
  focusInput: () => void;
  toggleSettings: () => void;
  toggleTheme: () => void;
  sendMessage: () => void;
  regenerateResponse: () => void;
}) => {
  // Chat controls
  shortcutManager.register({
    key: '/',
    ctrlKey: true,
    description: 'Toggle voice recording',
    action: actions.toggleVoice,
    category: SHORTCUT_CATEGORIES.VOICE
  });

  shortcutManager.register({
    key: 'k',
    ctrlKey: true,
    description: 'Clear chat',
    action: actions.clearChat,
    category: SHORTCUT_CATEGORIES.CHAT
  });

  shortcutManager.register({
    key: 'n',
    ctrlKey: true,
    description: 'New chat session',
    action: actions.newSession,
    category: SHORTCUT_CATEGORIES.CHAT
  });

  shortcutManager.register({
    key: 's',
    ctrlKey: true,
    description: 'Export conversation',
    action: actions.exportChat,
    category: SHORTCUT_CATEGORIES.CHAT
  });

  shortcutManager.register({
    key: 'Enter',
    ctrlKey: true,
    description: 'Send message',
    action: actions.sendMessage,
    category: SHORTCUT_CATEGORIES.CHAT
  });

  shortcutManager.register({
    key: 'r',
    ctrlKey: true,
    description: 'Regenerate response',
    action: actions.regenerateResponse,
    category: SHORTCUT_CATEGORIES.CHAT
  });

  // Voice controls
  shortcutManager.register({
    key: 'Escape',
    description: 'Stop speaking',
    action: actions.stopSpeaking,
    category: SHORTCUT_CATEGORIES.VOICE
  });

  shortcutManager.register({
    key: ' ',
    ctrlKey: true,
    description: 'Toggle voice recording',
    action: actions.toggleVoice,
    category: SHORTCUT_CATEGORIES.VOICE
  });

  // Navigation
  shortcutManager.register({
    key: 'b',
    ctrlKey: true,
    description: 'Toggle sidebar',
    action: actions.toggleSidebar,
    category: SHORTCUT_CATEGORIES.NAVIGATION
  });

  shortcutManager.register({
    key: 'F11',
    description: 'Toggle fullscreen',
    action: actions.toggleFullscreen,
    category: SHORTCUT_CATEGORIES.NAVIGATION
  });

  shortcutManager.register({
    key: 'i',
    ctrlKey: true,
    description: 'Focus input',
    action: actions.focusInput,
    category: SHORTCUT_CATEGORIES.NAVIGATION
  });

  // Settings
  shortcutManager.register({
    key: ',',
    ctrlKey: true,
    description: 'Open settings',
    action: actions.toggleSettings,
    category: SHORTCUT_CATEGORIES.SETTINGS
  });

  shortcutManager.register({
    key: 't',
    ctrlKey: true,
    description: 'Toggle theme',
    action: actions.toggleTheme,
    category: SHORTCUT_CATEGORIES.SETTINGS
  });

  // System shortcuts
  shortcutManager.register({
    key: 'F5',
    description: 'Refresh connection',
    action: () => window.location.reload(),
    category: SHORTCUT_CATEGORIES.SYSTEM
  });
};

// Utility function to format shortcut for display
export const formatShortcut = (shortcut: ShortcutAction): string => {
  const parts = [];
  
  if (shortcut.ctrlKey || shortcut.metaKey) {
    parts.push(navigator.platform.includes('Mac') ? '⌘' : 'Ctrl');
  }
  if (shortcut.shiftKey) parts.push('Shift');
  if (shortcut.altKey) parts.push('Alt');
  
  // Format special keys
  const keyMap: Record<string, string> = {
    'Escape': 'Esc',
    'Enter': '↵',
    ' ': 'Space',
    'ArrowUp': '↑',
    'ArrowDown': '↓',
    'ArrowLeft': '←',
    'ArrowRight': '→'
  };
  
  parts.push(keyMap[shortcut.key] || shortcut.key.toUpperCase());
  
  return parts.join(' + ');
};