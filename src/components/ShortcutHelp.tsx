import React from 'react';
import { X, Keyboard, Zap, Mic, Settings, Navigation } from 'lucide-react';
import { shortcutManager, formatShortcut, SHORTCUT_CATEGORIES } from '../utils/keyboardShortcuts';

interface ShortcutHelpProps {
  isOpen: boolean;
  onClose: () => void;
  themeAccent: string;
}

export const ShortcutHelp: React.FC<ShortcutHelpProps> = ({ isOpen, onClose, themeAccent }) => {
  if (!isOpen) return null;

  const shortcuts = shortcutManager.getAllShortcuts();

  const categoryIcons = {
    [SHORTCUT_CATEGORIES.CHAT]: Zap,
    [SHORTCUT_CATEGORIES.VOICE]: Mic,
    [SHORTCUT_CATEGORIES.NAVIGATION]: Navigation,
    [SHORTCUT_CATEGORIES.SETTINGS]: Settings,
    [SHORTCUT_CATEGORIES.SYSTEM]: Keyboard
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white/95 backdrop-blur-xl border border-white/20 rounded-3xl p-8 max-w-4xl w-full max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
            <Keyboard className="w-6 h-6" />
            Keyboard Shortcuts
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(shortcuts).map(([category, categoryShortcuts]) => {
            const IconComponent = categoryIcons[category as keyof typeof categoryIcons] || Keyboard;
            
            return (
              <div key={category} className="space-y-3">
                <h3 className="font-bold text-gray-700 flex items-center gap-2 text-lg">
                  <IconComponent className="w-5 h-5" />
                  {category}
                </h3>
                <div className="space-y-2">
                  {categoryShortcuts.map((shortcut, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <span className="text-gray-700 text-sm">{shortcut.description}</span>
                      <kbd className={`bg-${themeAccent}/10 text-${themeAccent} px-3 py-1 rounded-lg text-xs font-mono font-bold border border-${themeAccent}/20`}>
                        {formatShortcut(shortcut)}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 p-4 bg-blue-50 rounded-2xl border border-blue-200">
          <h4 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Pro Tips
          </h4>
          <ul className="text-blue-700 text-sm space-y-1">
            <li>• Use voice shortcuts for hands-free operation</li>
            <li>• Combine Ctrl+K then Ctrl+N for quick chat reset</li>
            <li>• Press Escape anytime to stop all audio</li>
            <li>• Use Ctrl+S regularly to backup conversations</li>
            <li>• F11 for distraction-free fullscreen mode</li>
          </ul>
        </div>
      </div>
    </div>
  );
};