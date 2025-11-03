import React from 'react';
import { 
  Bot, Users, Clock, Type, ThumbsUp, ThumbsDown, Bookmark, 
  Volume2, Copy, RotateCcw, Star, Award, Zap 
} from 'lucide-react';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  rating?: 'up' | 'down' | null;
  bookmarked?: boolean;
  category?: string;
  tokens?: number;
  responseTime?: number;
  model?: string;
}

interface MessageBubbleProps {
  message: Message;
  compactMode: boolean;
  showTimestamps: boolean;
  themeAccent: string;
  onSpeak: (text: string) => void;
  onCopy: (text: string) => void;
  onRate: (messageId: string, rating: 'up' | 'down') => void;
  onBookmark: (messageId: string) => void;
  onRegenerate: () => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  compactMode,
  showTimestamps,
  themeAccent,
  onSpeak,
  onCopy,
  onRate,
  onBookmark,
  onRegenerate
}) => {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  return (
    <div className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} animate-slide-in-bottom group`}>
      <div className={`max-w-[85%] ${compactMode ? 'p-3' : 'p-5'} rounded-3xl relative transition-all hover:shadow-lg ${
        message.sender === 'user'
          ? `bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-br-lg shadow-lg message-bubble-user`
          : 'bg-white/95 text-slate-800 rounded-bl-lg shadow-xl border border-white/20 message-bubble-bot'
      }`}>
        
        {/* Message Header */}
        {!compactMode && (
          <div className="flex items-center justify-between mb-2 text-xs opacity-70">
            <div className="flex items-center gap-2">
              {message.sender === 'bot' ? <Bot className="w-3 h-3" /> : <Users className="w-3 h-3" />}
              <span className="font-medium">{message.sender === 'bot' ? 'AI Assistant' : 'You'}</span>
              {message.model && (
                <span className="bg-black/10 px-2 py-0.5 rounded-full text-xs">
                  {message.model}
                </span>
              )}
              {message.bookmarked && <Star className="w-3 h-3 text-yellow-500" />}
            </div>
            {showTimestamps && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatTime(message.timestamp)}
              </span>
            )}
          </div>
        )}

        {/* Message Content with Enhanced Formatting */}
        <div 
          className="prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ 
            __html: message.text
              .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-blue-600">$1</strong>')
              .replace(/`(.*?)`/g, '<code class="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-mono">$1</code>')
              .replace(/```([\s\S]*?)```/g, '<pre class="bg-gray-100 text-gray-800 p-3 rounded-lg overflow-x-auto"><code class="font-mono text-sm">$1</code></pre>')
              .replace(/\n/g, '<br>') 
          }} 
        />
        
        {/* Performance Stats */}
        {!compactMode && message.sender === 'bot' && (message.responseTime || message.tokens) && (
          <div className="flex items-center gap-4 mt-3 text-xs opacity-60 bg-black/5 rounded-lg p-2">
            {message.responseTime && (
              <span className="flex items-center gap-1">
                <Zap className="w-3 h-3" />
                {formatDuration(message.responseTime)}
              </span>
            )}
            {message.tokens && (
              <span className="flex items-center gap-1">
                <Type className="w-3 h-3" />
                {message.tokens} tokens
              </span>
            )}
            {message.responseTime && message.tokens && (
              <span className="flex items-center gap-1">
                <Award className="w-3 h-3" />
                {Math.round(message.tokens / (message.responseTime / 1000))} t/s
              </span>
            )}
          </div>
        )}
        
        {/* Enhanced Message Actions */}
        {message.sender === 'bot' && (
          <div className="flex flex-wrap gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-all duration-300">
            <button 
              onClick={() => onSpeak(message.text)}
              className={`bg-${themeAccent}/10 border border-${themeAccent}/20 text-${themeAccent} px-3 py-1.5 rounded-full text-xs hover:bg-${themeAccent}/20 transition-all hover:-translate-y-0.5 flex items-center gap-1 font-medium`}
            >
              <Volume2 className="w-3 h-3" />
              Speak
            </button>
            <button 
              onClick={() => onCopy(message.text)}
              className={`bg-${themeAccent}/10 border border-${themeAccent}/20 text-${themeAccent} px-3 py-1.5 rounded-full text-xs hover:bg-${themeAccent}/20 transition-all hover:-translate-y-0.5 flex items-center gap-1 font-medium`}
            >
              <Copy className="w-3 h-3" />
              Copy
            </button>
            <button 
              onClick={onRegenerate}
              className={`bg-${themeAccent}/10 border border-${themeAccent}/20 text-${themeAccent} px-3 py-1.5 rounded-full text-xs hover:bg-${themeAccent}/20 transition-all hover:-translate-y-0.5 flex items-center gap-1 font-medium`}
            >
              <RotateCcw className="w-3 h-3" />
              Retry
            </button>
            <button 
              onClick={() => onRate(message.id, 'up')}
              className={`px-3 py-1.5 rounded-full text-xs transition-all hover:-translate-y-0.5 flex items-center gap-1 font-medium ${
                message.rating === 'up' 
                  ? 'bg-green-500/20 border border-green-500/30 text-green-400' 
                  : `bg-${themeAccent}/10 border border-${themeAccent}/20 text-${themeAccent} hover:bg-green-500/20`
              }`}
            >
              <ThumbsUp className="w-3 h-3" />
            </button>
            <button 
              onClick={() => onRate(message.id, 'down')}
              className={`px-3 py-1.5 rounded-full text-xs transition-all hover:-translate-y-0.5 flex items-center gap-1 font-medium ${
                message.rating === 'down' 
                  ? 'bg-red-500/20 border border-red-500/30 text-red-400' 
                  : `bg-${themeAccent}/10 border border-${themeAccent}/20 text-${themeAccent} hover:bg-red-500/20`
              }`}
            >
              <ThumbsDown className="w-3 h-3" />
            </button>
            <button 
              onClick={() => onBookmark(message.id)}
              className={`px-3 py-1.5 rounded-full text-xs transition-all hover:-translate-y-0.5 flex items-center gap-1 font-medium ${
                message.bookmarked 
                  ? 'bg-yellow-500/20 border border-yellow-500/30 text-yellow-400' 
                  : `bg-${themeAccent}/10 border border-${themeAccent}/20 text-${themeAccent} hover:bg-yellow-500/20`
              }`}
            >
              <Bookmark className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Message Quality Indicator */}
        {message.sender === 'bot' && message.rating && (
          <div className={`absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center ${
            message.rating === 'up' ? 'bg-green-500' : 'bg-red-500'
          }`}>
            {message.rating === 'up' ? 
              <ThumbsUp className="w-3 h-3 text-white" /> : 
              <ThumbsDown className="w-3 h-3 text-white" />
            }
          </div>
        )}

        {/* Bookmark Indicator */}
        {message.bookmarked && (
          <div className="absolute -top-2 -left-2 w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center">
            <Bookmark className="w-3 h-3 text-white" />
          </div>
        )}
      </div>
    </div>
  );
};