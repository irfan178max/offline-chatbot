import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Send, RotateCcw, Copy, Volume2, VolumeX, Trash2, Settings, Download, Upload, Save, Zap, Brain, MessageSquare, History, Bookmark, Star, Search, Maximize2, Minimize2, PauseCircle, PlayCircle, Users, Bot, Cpu, Lock, Palette, Type, ThumbsUp, ThumbsDown, AlertTriangle, CheckCircle, XCircle, Grid, BarChart3, Activity, Clock, Sparkles, Rocket } from 'lucide-react';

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

interface OllamaMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatSession {
  id: string;
  name: string;
  messages: Message[];
  timestamp: Date;
  model: string;
}

interface VoiceSettings {
  rate: number;
  pitch: number;
  volume: number;
  voice: string;
  autoSpeak: boolean;
  language: string;
}

interface ModelInfo {
  name: string;
  size: string;
  description: string;
  parameters: string;
  speed: 'fast' | 'medium' | 'slow';
  quality: 'high' | 'medium' | 'low';
}

const AVAILABLE_MODELS: ModelInfo[] = [
  { name: 'llama3.2:1b', size: '1.3GB', description: 'Ultra-fast, lightweight model', parameters: '1B', speed: 'fast', quality: 'medium' },
  { name: 'llama3.2:3b', size: '2.0GB', description: 'Best balance of speed and quality', parameters: '3B', speed: 'medium', quality: 'high' },
  { name: 'llama3.2', size: '4.7GB', description: 'High-quality responses', parameters: '8B', speed: 'medium', quality: 'high' },
  { name: 'qwen2.5:1.5b', size: '0.9GB', description: 'Excellent reasoning, very fast', parameters: '1.5B', speed: 'fast', quality: 'high' },
  { name: 'qwen2.5:3b', size: '1.9GB', description: 'Superior reasoning capabilities', parameters: '3B', speed: 'medium', quality: 'high' },
  { name: 'mistral:7b', size: '4.1GB', description: 'Fast and efficient', parameters: '7B', speed: 'medium', quality: 'high' },
  { name: 'codellama:7b', size: '3.8GB', description: 'Specialized for coding', parameters: '7B', speed: 'medium', quality: 'high' },
  { name: 'phi3:mini', size: '2.3GB', description: 'Microsoft\'s efficient model', parameters: '3.8B', speed: 'fast', quality: 'medium' },
];

const THEMES = {
  dark: {
    name: 'Dark Ocean',
    gradient: 'from-slate-900 via-blue-900 to-slate-900',
    header: 'from-blue-600 to-purple-600',
    accent: 'blue-600'
  },
  cyber: {
    name: 'Cyberpunk',
    gradient: 'from-purple-900 via-pink-900 to-indigo-900',
    header: 'from-pink-600 to-purple-600',
    accent: 'pink-600'
  },
  matrix: {
    name: 'Matrix',
    gradient: 'from-green-900 via-emerald-900 to-teal-900',
    header: 'from-green-600 to-emerald-600',
    accent: 'green-600'
  },
  sunset: {
    name: 'Sunset',
    gradient: 'from-orange-900 via-red-900 to-pink-900',
    header: 'from-orange-600 to-red-600',
    accent: 'orange-600'
  },
  arctic: {
    name: 'Arctic',
    gradient: 'from-cyan-900 via-blue-900 to-indigo-900',
    header: 'from-cyan-600 to-blue-600',
    accent: 'cyan-600'
  }
};

const STORAGE_KEYS = {
  MESSAGES: 'ollama-chat-messages',
  SETTINGS: 'ollama-chat-settings',
  THEME: 'ollama-chat-theme',
  MODEL: 'ollama-chat-model',
};

function App() {
  const [showSetup, setShowSetup] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [status, setStatus] = useState('Checking...');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isListening, setIsListening] = useState(false);

  const [currentModel, setCurrentModel] = useState('llama3.2:3b');
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>('default');
  const [showSidebar, setShowSidebar] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<keyof typeof THEMES>('dark');
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredMessages, setFilteredMessages] = useState<Message[]>([]);
  const [showStats, setShowStats] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [compactMode, setCompactMode] = useState(false);
  const [showTimestamps, setShowTimestamps] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const [totalTokens, setTotalTokens] = useState(0);
  const [averageResponseTime, setAverageResponseTime] = useState(0);
  const [sessionStartTime, setSessionStartTime] = useState<Date>(new Date());

  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>({
    rate: 1.2,
    pitch: 1.0,
    volume: 0.9,
    voice: 'auto',
    autoSpeak: true,
    language: 'en-US'
  });

  const [aiSettings, setAiSettings] = useState({
    temperature: 0.7,
    topP: 0.9,
    maxTokens: 800,
    contextLength: 4096,
    systemPrompt: 'You are a helpful, intelligent AI assistant. Provide accurate, detailed, and engaging responses.',
    enableMemory: true,
    enablePersonality: true,
    responseStyle: 'balanced'
  });

  const recognitionRef = useRef<any>(null);
  const conversationHistoryRef = useRef<OllamaMessage[]>([]);
  const lastBotMessageRef = useRef('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const responseTimesRef = useRef<number[]>([]);

  const ollamaUrl = 'http://localhost:11434/api/chat';
  const ollamaTagsUrl = 'http://localhost:11434/api/tags';

  // LocalStorage Functions
  const saveMessagesToLocalStorage = useCallback((messagesToSave: Message[]) => {
    try {
      const messagesForStorage = messagesToSave.map(msg => ({
        ...msg,
        timestamp: msg.timestamp.toISOString()
      }));
      localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messagesForStorage));
      console.log('✅ Messages saved:', messagesForStorage.length);
    } catch (error) {
      console.error('Failed to save messages:', error);
      showError('Failed to save messages locally');
    }
  }, []);

  const loadMessagesFromLocalStorage = useCallback((): Message[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.MESSAGES);
      if (stored) {
        const parsed = JSON.parse(stored);
        const messagesWithDates = parsed.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
        console.log('✅ Messages loaded:', messagesWithDates.length);
        return messagesWithDates;
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
    return [];
  }, []);

  const saveSettingsToLocalStorage = useCallback(() => {
    try {
      const settings = {
        aiSettings,
        voiceSettings,
        currentTheme,
        currentModel,
        showTimestamps,
        compactMode,
        autoSaveEnabled
      };
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  }, [aiSettings, voiceSettings, currentTheme, currentModel, showTimestamps, compactMode, autoSaveEnabled]);

  const loadSettingsFromLocalStorage = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (stored) {
        const settings = JSON.parse(stored);
        if (settings.aiSettings) setAiSettings(settings.aiSettings);
        if (settings.voiceSettings) setVoiceSettings(settings.voiceSettings);
        if (settings.currentTheme) setCurrentTheme(settings.currentTheme);
        if (settings.currentModel) setCurrentModel(settings.currentModel);
        if (settings.showTimestamps !== undefined) setShowTimestamps(settings.showTimestamps);
        if (settings.compactMode !== undefined) setCompactMode(settings.compactMode);
        if (settings.autoSaveEnabled !== undefined) setAutoSaveEnabled(settings.autoSaveEnabled);
        console.log('✅ Settings loaded');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }, []);

  const clearLocalStorage = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEYS.MESSAGES);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      console.log('✅ LocalStorage cleared');
      showSuccess('All local data cleared!');
    } catch (error) {
      console.error('Failed to clear LocalStorage:', error);
      showError('Failed to clear local data');
    }
  }, []);

  // Load data on mount
  useEffect(() => {
    const savedMessages = loadMessagesFromLocalStorage();
    if (savedMessages.length > 0) {
      setMessages(savedMessages);
      setMessageCount(savedMessages.filter(m => m.sender === 'user').length);
      
      conversationHistoryRef.current = savedMessages
        .filter(m => m.sender !== 'bot' || m.text)
        .map(m => ({ 
          role: m.sender === 'user' ? 'user' : 'assistant', 
          content: m.text 
        }));
      
      const lastBotMsg = savedMessages.filter(m => m.sender === 'bot').pop();
      if (lastBotMsg) {
        lastBotMessageRef.current = lastBotMsg.text;
      }
    }
    
    loadSettingsFromLocalStorage();
  }, [loadMessagesFromLocalStorage, loadSettingsFromLocalStorage]);

  // Auto-save messages
  useEffect(() => {
    if (messages.length > 0 && autoSaveEnabled) {
      saveMessagesToLocalStorage(messages);
    }
  }, [messages, autoSaveEnabled, saveMessagesToLocalStorage]);

  // Save settings
  useEffect(() => {
    if (autoSaveEnabled) {
      saveSettingsToLocalStorage();
    }
  }, [aiSettings, voiceSettings, currentTheme, currentModel, showTimestamps, compactMode, autoSaveEnabled, saveSettingsToLocalStorage]);

  const optimizeVoice = useCallback(() => {
    if (!('speechSynthesis' in window)) return;

    const selectBestVoice = () => {
      const voices = speechSynthesis.getVoices();
      if (voices.length === 0) return;

      let selectedVoice = null;
      const targetLang = voiceSettings.language;

      const voicePriorities = [
        (v: SpeechSynthesisVoice) => v.name.toLowerCase().includes('neural') && v.lang.includes(targetLang),
        (v: SpeechSynthesisVoice) => (v.name.toLowerCase().includes('aria') || 
                                     v.name.toLowerCase().includes('jenny') ||
                                     v.name.toLowerCase().includes('guy') ||
                                     v.name.toLowerCase().includes('nova')) && v.lang.includes(targetLang),
        (v: SpeechSynthesisVoice) => v.localService && v.lang.includes(targetLang),
        (v: SpeechSynthesisVoice) => v.lang.includes(targetLang),
        (v: SpeechSynthesisVoice) => v.lang.includes('en-US'),
        (v: SpeechSynthesisVoice) => true
      ];

      for (const priority of voicePriorities) {
        selectedVoice = voices.find(priority);
        if (selectedVoice) break;
      }

      selectedVoiceRef.current = selectedVoice;
      
      if (selectedVoice) {
        console.log('🎤 Voice optimized:', selectedVoice.name, selectedVoice.lang);
      }
    };

    selectBestVoice();
    speechSynthesis.onvoiceschanged = selectBestVoice;
  }, [voiceSettings.language]);

  const speakText = useCallback((text: string, options?: { interrupt?: boolean, highlight?: boolean }) => {
    if (!('speechSynthesis' in window)) {
      showError('Text-to-speech not supported in your browser.');
      return;
    }

    if (options?.interrupt || voiceSettings.autoSpeak) {
      speechSynthesis.cancel();
    }

    const cleanText = text
      .replace(/<[^>]*>/g, '')
      .replace(/[🎉🚀🧠🎤🔊💬🌐⚠️✅❌📋🔄⭐🎯🔥💡⚡🌟💎🏆🎊🎈🎁🎪🎨🎭🎬🎮🎯🎲🎳🎸🎹🎺🎻🥁🎼🎵🎶🎙️🎚️🎛️📻📺📹📷📸📱💻🖥️⌨️🖱️🖨️💾💿📀💽💾🗄️📁📂🗂️📅📆🗓️📇📈📉📊📋📌📍📎🖇️📏📐✂️🖊️🖋️✒️🖌️🖍️📝✏️🔍🔎🔏🔐🔑🗝️🔨⛏️⚒️🛠️🗡️⚔️🔫🏹🛡️🔧🔩⚙️🗜️⚖️🔗⛓️🧰🧲⚗️🧪🧫🧬🔬🔭📡💉💊🩹🩺🚪🛏️🛋️🚽🚿🛁🧴🧷🧹🧺🧻🧼🧽🧯🛒🚬⚰️⚱️🗿🏺🔮📿🧿🪬💈⚗️🔭🩻🩼🩽🩾🪀🪁🪂🪃🪄🪅🪆🪇🪈🪉🪊🪋🪌🪍🪎🪏🪐🪑🪒🪓🪔🪕🪖🪗🪘🪙🪚🪛🪜🪝🪞🪟🪠🪡🪢🪣🪤🪥🪦🪧🪨🪩🪪🪫🪬🪭🪮🪯🪰🪱🪲🪳🪴🪵🪶🪷🪸🪹🪺🪻🪼🪽🪾🪿🫀🫁🫂🫃🫄🫅🫆🫇🫈🫉🫊🫋🫌🫍🫎🫏🫐🫑🫒🫓🫔🫕🫖🫗🫘🫙🫚🫛🫜🫝🫞🫟🫠🫡🫢🫣🫤🫥🫦🫧🫨🫩🫪🫫🫬🫭🫮🫯🫰🫱🫲🫳🫴🫵🫶🫷🫸]/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/#{1,6}\s/g, '')
      .replace(/\n+/g, '. ')
      .replace(/\.{2,}/g, '.')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    if (selectedVoiceRef.current) {
      utterance.voice = selectedVoiceRef.current;
      utterance.lang = selectedVoiceRef.current.lang;
    } else {
      utterance.lang = voiceSettings.language;
    }

    utterance.rate = voiceSettings.rate;
    utterance.pitch = voiceSettings.pitch;
    utterance.volume = voiceSettings.volume;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setStatus('🔊 Speaking...');
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setStatus('Ready');
    };

    utterance.onerror = (event) => {
      setIsSpeaking(false);
      setStatus('Ready');
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        console.warn('Speech error:', event.error);
      }
    };

    try {
      speechSynthesis.speak(utterance);
    } catch (error) {
      setIsSpeaking(false);
      showError('Failed to start text-to-speech: ' + (error as Error).message);
    }
  }, [voiceSettings]);

  const showError = (message: string) => {
    setError(message);
    setTimeout(() => setError(''), 8000);
  };

  const showSuccess = (message: string) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 5000);
  };

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      
      recognitionRef.current.lang = voiceSettings.language === 'en-US' ? 'en-US' : 'ms-MY';
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.maxAlternatives = 3;

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        setStatus('🎤 Listening...');
      };

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        const confidence = event.results[0][0].confidence;
        
        if (confidence > 0.7) {
          setInputMessage(transcript);
          setIsListening(false);
          setStatus('Processing...');
          setTimeout(() => handleSendMessage(transcript), 200);
        } else {
          showError('Speech recognition confidence too low. Please speak clearly.');
          setIsListening(false);
          setStatus('Ready');
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        setIsListening(false);
        setIsRecording(false);
        if (event.error !== 'aborted') {
          showError('Voice recognition error: ' + event.error);
        }
        setStatus('Ready');
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
        setIsListening(false);
        setStatus('Ready');
      };
    }

    optimizeVoice();
  }, [optimizeVoice, voiceSettings.language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isTyping]);

  const callOllamaAPI = async (messages: OllamaMessage[]): Promise<{ content: string; tokens: number; responseTime: number }> => {
    const startTime = Date.now();
    
    const systemMessages: OllamaMessage[] = aiSettings.enablePersonality ? [
      { role: 'system', content: aiSettings.systemPrompt }
    ] : [];

    const requestBody = {
      model: currentModel,
      messages: [...systemMessages, ...messages],
      stream: false,
      options: {
        temperature: aiSettings.temperature,
        top_p: aiSettings.topP,
        num_predict: aiSettings.maxTokens,
        num_ctx: aiSettings.contextLength,
        repeat_penalty: 1.1,
        top_k: 40,
        tfs_z: 1.0
      }
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(ollamaUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error('CORS issue - Restart Ollama with: OLLAMA_ORIGINS=* ollama serve');
        }
        throw new Error(`Ollama API error: ${response.status}`);
      }

      const data = await response.json();
      const responseTime = Date.now() - startTime;
      const content = data.message?.content || 'No response from model.';
      const tokens = content.split(' ').length;

      return { content, tokens, responseTime };
    } catch (error) {
      clearTimeout(timeoutId);
      if ((error as Error).name === 'AbortError') {
        throw new Error('Response timeout - model may be processing heavy request');
      }
      throw error;
    }
  };

  const generateAdvancedFallback = (userMessage: string): string => {
    const msg = userMessage.toLowerCase();
    
    const responses = {
      ollama: "🚀 **Ollama Setup Guide:**\n\n1. Download from ollama.ai\n2. Install application\n3. Open terminal: `ollama pull llama3.2:3b`\n4. Start server: `OLLAMA_ORIGINS=* ollama serve`\n5. Refresh this page\n\n**Pro Tips:** Use 3B model for best balance, 1B for speed, 8B for quality.",
      
      programming: "💻 **Programming with AI:**\n\nBest practices:\n• Use specific, detailed prompts\n• Ask for code explanations\n• Request multiple approaches\n• Ask for optimization tips\n• Get debugging help\n\n**Languages I excel at:** Python, JavaScript, TypeScript, React, Node.js, Go, Rust, C++",
      
      voice: "🎤 **Voice Features:**\n\n• **Speech Recognition:** Multi-language support\n• **Text-to-Speech:** Optimized for clarity and speed\n• **Voice Commands:** Hands-free operation\n• **Audio Controls:** Rate, pitch, volume adjustment\n• **Smart Interruption:** Seamless conversation flow",
      
      ai: "🧠 **AI Capabilities:**\n\n• **Reasoning:** Complex problem solving\n• **Creativity:** Writing, brainstorming, ideation\n• **Analysis:** Data interpretation, research\n• **Coding:** Full-stack development assistance\n• **Learning:** Explanations, tutorials, Q&A\n• **Memory:** Conversation context retention",
      
      features: "⚡ **Advanced Features:**\n\n• **Multi-Model Support:** Switch between AI models\n• **Session Management:** Save/load conversations\n• **Voice Optimization:** Ultra-fast speech synthesis\n• **Offline Operation:** 100% local processing\n• **Smart Search:** Find messages instantly\n• **Export/Import:** Backup your conversations\n• **LocalStorage:** Auto-save all conversations",
      
      models: "🤖 **Available Models:**\n\n• **llama3.2:1b** - Ultra-fast (1.3GB)\n• **llama3.2:3b** - Best balance (2.0GB)\n• **qwen2.5:1.5b** - Excellent reasoning (0.9GB)\n• **mistral:7b** - Fast & efficient (4.1GB)\n• **codellama:7b** - Coding specialist (3.8GB)\n\n**Recommendation:** Start with 3B for best experience!"
    };

    for (const [key, response] of Object.entries(responses)) {
      if (msg.includes(key)) {
        return response;
      }
    }

    return `🤖 **Demo Mode Active**\n\nI'm running in offline demo mode. For full AI capabilities, please:\n\n1. Install Ollama from ollama.ai\n2. Download a model: \`ollama pull llama3.2:3b\`\n3. Start server: \`OLLAMA_ORIGINS=* ollama serve\`\n\nYour question: "${userMessage}"\n\n**Note:** With Ollama connected, I can provide detailed, intelligent responses on any topic!\n\n**💾 All your messages are saved locally and will persist!**`;
  };

  const checkAvailableModels = async (): Promise<string[]> => {
    try {
      const response = await fetch(ollamaTagsUrl, {
        signal: AbortSignal.timeout(5000)
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.models?.map((model: any) => model.name) || [];
      }
    } catch (error) {
      console.log('Could not fetch models:', error);
    }
    return [];
  };

  const checkOllamaConnection = async (): Promise<boolean> => {
    try {
      const response = await fetch('http://localhost:11434/api/tags', {
        signal: AbortSignal.timeout(3000)
      });
      
      if (response.ok) {
        const models = await checkAvailableModels();
        setAvailableModels(models);
        return true;
      }
    } catch (error) {
      console.log('Ollama connection check failed:', error);
    }
    return false;
  };

  const handleCheckOllama = async () => {
    setStatus('Checking Ollama server...');
    
    try {
      const connected = await checkOllamaConnection();
      
      if (connected) {
        setIsConnected(true);
        setShowSetup(false);
        setStatus('Connected to Ollama');
        setSessionStartTime(new Date());
        
        const welcomeMessage: Message = {
          id: Date.now().toString(),
          text: `🎉 **Ollama Server Connected!** 

**🤖 Model:** ${currentModel}
**🧠 AI Status:** Fully Operational
**🔊 Voice:** Ultra-Optimized
**⚡ Performance:** Maximum Speed
**💾 Storage:** LocalStorage Active

**🎯 Advanced Features Available:**
• Multi-model switching
• Conversation memory
• Voice commands & TTS
• Session management
• Message search & filtering
• Export/import conversations
• Advanced AI settings
• Real-time statistics
• **Auto-save to LocalStorage**

**🚀 Ready for intelligent conversations!** Ask me anything - programming, creative writing, analysis, problem-solving, or just chat!

**💡 All your messages are automatically saved locally!**`,
          sender: 'bot',
          timestamp: new Date(),
          model: currentModel,
          responseTime: 0,
          tokens: 0
        };
        
        setMessages([welcomeMessage]);
        lastBotMessageRef.current = welcomeMessage.text;
        
        if (voiceSettings.autoSpeak) {
          setTimeout(() => speakText(welcomeMessage.text), 1200);
        }
        
        setTimeout(() => inputRef.current?.focus(), 500);
        
      } else {
        showError('Ollama not accessible. Ensure: 1) Ollama is running, 2) Port 11434 is open, 3) Start with CORS: OLLAMA_ORIGINS=* ollama serve');
      }
    } catch (error) {
      showError('Connection failed: ' + (error as Error).message);
    }
  };

  const handleSendMessage = async (messageText?: string) => {
    const text = messageText || inputMessage.trim();
    if (!text) return;

    const startTime = Date.now();
    const userMessage: Message = {
      id: Date.now().toString(),
      text,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setMessageCount(prev => prev + 1);
    
    conversationHistoryRef.current.push({ role: 'user', content: text });

    if (conversationHistoryRef.current.length > 20) {
      const systemMessages = conversationHistoryRef.current.filter(m => m.role === 'system');
      const recentMessages = conversationHistoryRef.current.slice(-16);
      conversationHistoryRef.current = [...systemMessages, ...recentMessages];
    }

    setIsTyping(true);
    setStatus('🧠 AI processing...');

    try {
      let response: string;
      let tokens = 0;
      let responseTime = 0;
      
      if (isConnected) {
        const result = await callOllamaAPI(conversationHistoryRef.current);
        response = result.content;
        tokens = result.tokens;
        responseTime = result.responseTime;
        
        responseTimesRef.current.push(responseTime);
        setTotalTokens(prev => prev + tokens);
        setAverageResponseTime(responseTimesRef.current.reduce((a, b) => a + b, 0) / responseTimesRef.current.length);
      } else {
        response = generateAdvancedFallback(text);
        responseTime = Date.now() - startTime;
        tokens = response.split(' ').length;
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response,
        sender: 'bot',
        timestamp: new Date(),
        model: currentModel,
        responseTime,
        tokens
      };

      setMessages(prev => [...prev, botMessage]);
      lastBotMessageRef.current = response;
      
      conversationHistoryRef.current.push({ role: 'assistant', content: response });

      if (voiceSettings.autoSpeak) {
        setTimeout(() => speakText(response), 600);
      }
      
      setStatus('Ready');

    } catch (error) {
      const errorMessage = `⚠️ **Connection Lost**\n\nOllama server disconnected. Please ensure:\n• Server is running: \`ollama serve\`\n• CORS enabled: \`OLLAMA_ORIGINS=* ollama serve\`\n• Port 11434 is accessible\n\n**Demo Response:** ${generateAdvancedFallback(text)}`;
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: errorMessage,
        sender: 'bot',
        timestamp: new Date(),
        responseTime: Date.now() - startTime
      };

      setMessages(prev => [...prev, botMessage]);
      setIsConnected(false);
      setStatus('Disconnected');
      showError((error as Error).message);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleVoiceRecording = () => {
    if (!recognitionRef.current) {
      showError('Voice recognition not available. Use Chrome/Edge/Safari.');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setError('');
      recognitionRef.current.start();
      setIsRecording(true);
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
      setStatus('Ready');
    }
  };

  const pauseSpeaking = () => {
    if ('speechSynthesis' in window && speechSynthesis.speaking) {
      speechSynthesis.pause();
      setStatus('Speech Paused');
    }
  };

  const resumeSpeaking = () => {
    if ('speechSynthesis' in window && speechSynthesis.paused) {
      speechSynthesis.resume();
      setStatus('🔊 Speaking...');
    }
  };

  const copyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showSuccess('Message copied to clipboard!');
    } catch {
      showError('Failed to copy message.');
    }
  };

  const rateMessage = (messageId: string, rating: 'up' | 'down') => {
    setMessages(prev => prev.map(msg => 
      msg.id === messageId 
        ? { ...msg, rating: msg.rating === rating ? null : rating }
        : msg
    ));
    showSuccess(`Message ${rating === 'up' ? 'liked' : 'disliked'}!`);
  };

  const bookmarkMessage = (messageId: string) => {
    setMessages(prev => prev.map(msg => 
      msg.id === messageId 
        ? { ...msg, bookmarked: !msg.bookmarked }
        : msg
    ));
    showSuccess('Message bookmark toggled!');
  };

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      name: `Chat ${chatSessions.length + 1}`,
      messages: [],
      timestamp: new Date(),
      model: currentModel
    };
    
    setChatSessions(prev => [...prev, newSession]);
    setCurrentSessionId(newSession.id);
    setMessages([]);
    conversationHistoryRef.current = [];
    showSuccess('New chat session created!');
  };

  const loadSession = (sessionId: string) => {
    const session = chatSessions.find(s => s.id === sessionId);
    if (session) {
      setCurrentSessionId(sessionId);
      setMessages(session.messages);
      setCurrentModel(session.model);
      conversationHistoryRef.current = session.messages
        .filter(m => m.sender !== 'bot' || m.text)
        .map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));
      showSuccess(`Loaded session: ${session.name}`);
    }
  };

  const deleteSession = (sessionId: string) => {
    setChatSessions(prev => prev.filter(s => s.id !== sessionId));
    if (currentSessionId === sessionId) {
      setCurrentSessionId('default');
      setMessages([]);
      conversationHistoryRef.current = [];
    }
    showSuccess('Session deleted!');
  };

  const exportConversation = () => {
    const data = {
      messages,
      model: currentModel,
      timestamp: new Date(),
      settings: { aiSettings, voiceSettings },
      stats: {
        messageCount,
        totalTokens,
        averageResponseTime,
        sessionDuration: Date.now() - sessionStartTime.getTime()
      }
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ollama-chat-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showSuccess('Conversation exported successfully!');
  };

  const importConversation = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        
        const messagesWithDates = data.messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
        
        setMessages(messagesWithDates);
        if (data.model) setCurrentModel(data.model);
        if (data.settings?.aiSettings) setAiSettings(data.settings.aiSettings);
        if (data.settings?.voiceSettings) setVoiceSettings(data.settings.voiceSettings);
        
        conversationHistoryRef.current = messagesWithDates
          .filter((m: Message) => m.sender !== 'bot' || m.text)
          .map((m: Message) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));
        
        showSuccess('Conversation imported successfully!');
      } catch (error) {
        showError('Failed to import conversation. Invalid file format.');
      }
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    if (searchQuery) {
      const filtered = messages.filter(msg => 
        msg.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        msg.model?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredMessages(filtered);
    } else {
      setFilteredMessages(messages);
    }
  }, [searchQuery, messages]);

  const clearChat = () => {
    if (messages.length > 5 && !window.confirm('Are you sure you want to clear this chat? This will also clear LocalStorage data.')) {
      return;
    }
    
    const clearMessage: Message = {
      id: Date.now().toString(),
      text: '🧹 **Chat Cleared!** Ready for a fresh conversation. What would you like to explore today?\n\n💾 Previous messages have been removed from LocalStorage.',
      sender: 'bot',
      timestamp: new Date()
    };
    
    setMessages([clearMessage]);
    conversationHistoryRef.current = [];
    lastBotMessageRef.current = '';
    setMessageCount(0);
    setTotalTokens(0);
    responseTimesRef.current = [];
    setStatus('Ready');
    
    clearLocalStorage();
    
    showSuccess('Chat and LocalStorage cleared successfully!');
  };

  const regenerateResponse = async (useModel?: string) => {
    if (conversationHistoryRef.current.length < 2) {
      showError('No message to regenerate.');
      return;
    }

    conversationHistoryRef.current.pop();
    const lastUserMessage = conversationHistoryRef.current[conversationHistoryRef.current.length - 1];

    setIsTyping(true);
    setStatus('🔄 Regenerating response...');

    const originalModel = currentModel;
    if (useModel && useModel !== currentModel) {
      setCurrentModel(useModel);
    }

    try {
      let response: string;
      let tokens = 0;
      let responseTime = 0;
      
      if (isConnected) {
        const result = await callOllamaAPI(conversationHistoryRef.current);
        response = result.content;
        tokens = result.tokens;
        responseTime = result.responseTime;
      } else {
        response = generateAdvancedFallback(lastUserMessage.content);
        responseTime = 500;
        tokens = response.split(' ').length;
      }

      const botMessage: Message = {
        id: Date.now().toString(),
        text: response,
        sender: 'bot',
        timestamp: new Date(),
        model: useModel || currentModel,
        responseTime,
        tokens
      };

      setMessages(prev => [...prev, botMessage]);
      lastBotMessageRef.current = response;
      conversationHistoryRef.current.push({ role: 'assistant', content: response });
      
      if (voiceSettings.autoSpeak) {
        setTimeout(() => speakText(response), 400);
      }
      setStatus('Ready');

    } catch (error) {
      showError('Failed to regenerate: ' + (error as Error).message);
      setStatus('Ready');
      setCurrentModel(originalModel);
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 10;
    
    const interval = setInterval(async () => {
      if (!isConnected && retryCount < maxRetries) {
        const connected = await checkOllamaConnection();
        if (connected) {
          setIsConnected(true);
          setStatus('Reconnected to Ollama');
          showSuccess('🎉 Ollama server detected! AI responses now available.');
          retryCount = 0;
        } else {
          retryCount++;
        }
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [isConnected]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        toggleVoiceRecording();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        clearChat();
      }
      if (e.key === 'Escape') {
        stopSpeaking();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        createNewSession();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        exportConversation();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        setShowSidebar(prev => !prev);
      }
      if (e.key === 'F11') {
        e.preventDefault();
        setIsFullscreen(prev => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isRecording]);

  const switchTheme = (theme: keyof typeof THEMES) => {
    setCurrentTheme(theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    showSuccess(`Theme switched to ${THEMES[theme].name}!`);
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) as keyof typeof THEMES;
    if (savedTheme && THEMES[savedTheme]) {
      setCurrentTheme(savedTheme);
    }
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const theme = THEMES[currentTheme];

  if (showSetup) {
    return (
      <div className={`min-h-screen bg-gradient-to-br ${theme.gradient} flex items-center justify-center p-5`}>
        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 max-w-4xl text-center backdrop-blur-xl">
          <div className="flex items-center justify-center gap-4 mb-6">
            <Brain className="w-12 h-12 text-cyan-400" />
            <h2 className="text-4xl font-bold text-cyan-400">Ultimate Offline AI Chatbot</h2>
            <Rocket className="w-12 h-12 text-cyan-400" />
          </div>
          
          <div className="bg-green-500/20 border border-green-500/30 rounded-2xl p-4 mb-6 flex items-center justify-center gap-3">
            <Save className="w-6 h-6 text-green-400" />
            <span className="text-green-400 font-bold text-lg">💾 LocalStorage Auto-Save Active!</span>
            <CheckCircle className="w-6 h-6 text-green-400" />
          </div>
          
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="bg-black/30 rounded-2xl p-6 text-left">
              <h4 className="text-xl text-green-400 mb-4 flex items-center gap-2">
                <Download className="w-5 h-5" />
                1️⃣ Install Ollama
              </h4>
              <div className="bg-slate-800 text-cyan-400 p-4 rounded-lg font-mono text-sm border-l-4 border-cyan-400">
                # Windows/Mac: Download from https://ollama.ai<br/>
                # Linux:<br/>
                curl -fsSL https://ollama.ai/install.sh | sh
              </div>
            </div>

            <div className="bg-black/30 rounded-2xl p-6 text-left">
              <h4 className="text-xl text-green-400 mb-4 flex items-center gap-2">
                <Bot className="w-5 h-5" />
                2️⃣ Download AI Models
              </h4>
              <div className="bg-slate-800 text-cyan-400 p-4 rounded-lg font-mono text-sm border-l-4 border-cyan-400">
                # Recommended models:<br/>
                ollama pull llama3.2:3b    # Best balance<br/>
                ollama pull qwen2.5:1.5b   # Ultra-fast<br/>
                ollama pull mistral:7b     # High quality
              </div>
            </div>

            <div className="bg-black/30 rounded-2xl p-6 text-left">
              <h4 className="text-xl text-green-400 mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5" />
                3️⃣ Start with CORS
              </h4>
              <div className="bg-slate-800 text-cyan-400 p-4 rounded-lg font-mono text-sm border-l-4 border-cyan-400">
                # Windows:<br/>
                set OLLAMA_ORIGINS=* && ollama serve<br/><br/>
                # Mac/Linux:<br/>
                OLLAMA_ORIGINS=* ollama serve
              </div>
            </div>

            <div className="bg-black/30 rounded-2xl p-6 text-left">
              <h4 className="text-xl text-green-400 mb-4 flex items-center gap-2">
                <Star className="w-5 h-5" />
                4️⃣ Advanced Features
              </h4>
              <div className="text-sm space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span>Multi-model switching</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span>Advanced voice synthesis</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span>Session management</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span>LocalStorage persistence</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-black/20 p-6 rounded-2xl mb-6">
            <h3 className="text-2xl font-bold text-white mb-4">🎯 Recommended Models</h3>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              {AVAILABLE_MODELS.slice(0, 6).map((model) => (
                <div key={model.name} className="bg-white/5 p-4 rounded-xl border border-white/10">
                  <div className="font-bold text-cyan-400">{model.name}</div>
                  <div className="text-gray-300 text-xs mt-1">{model.size} • {model.parameters}</div>
                  <div className="text-gray-400 text-xs mt-2">{model.description}</div>
                  <div className="flex gap-2 mt-2">
                    <span className={`px-2 py-1 rounded text-xs ${
                      model.speed === 'fast' ? 'bg-green-500/20 text-green-400' :
                      model.speed === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {model.speed}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      model.quality === 'high' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {model.quality}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between bg-black/20 p-6 rounded-2xl mb-6">
            <div className="flex items-center gap-4">
              <div className={`w-4 h-4 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
              <span className="text-white font-medium">Ollama Status: {status}</span>
            </div>
            <button 
              onClick={handleCheckOllama}
              className={`bg-gradient-to-r ${theme.header} text-white px-8 py-4 rounded-2xl font-semibold hover:shadow-lg transition-all transform hover:scale-105 flex items-center gap-3`}
            >
              <CheckCircle className="w-5 h-5" />
              Connect & Launch Chatbot
            </button>
          </div>

          <div className="text-center">
            <p className="text-lg text-white/90 mb-4">
              🌟 **Ultimate Offline AI Experience** - No internet required after setup!
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm text-white/70">
              <span className="flex items-center gap-1"><Zap className="w-4 h-4" /> Ultra-fast responses</span>
              <span className="flex items-center gap-1"><Brain className="w-4 h-4" /> Advanced AI reasoning</span>
              <span className="flex items-center gap-1"><Mic className="w-4 h-4" /> Voice commands</span>
              <span className="flex items-center gap-1"><Lock className="w-4 h-4" /> 100% private</span>
              <span className="flex items-center gap-1"><Save className="w-4 h-4" /> Auto-save locally</span>
            </div>
          </div>

          {error && (
            <div className="mt-6 bg-gradient-to-r from-red-500 to-red-600 text-white p-4 rounded-2xl border border-white/20 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5" />
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br ${theme.gradient} flex ${isFullscreen ? 'p-0' : 'p-5'}`}>
      {showSidebar && (
        <div className="w-80 bg-black/20 border-r border-white/10 backdrop-blur-xl flex flex-col">
          <div className="p-6 border-b border-white/10">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <History className="w-5 h-5" />
              Chat Sessions
            </h3>
            <button
              onClick={createNewSession}
              className={`w-full bg-gradient-to-r ${theme.header} text-white p-3 rounded-xl font-medium hover:shadow-lg transition-all flex items-center gap-2 justify-center`}
            >
              <MessageSquare className="w-4 h-4" />
              New Chat
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {chatSessions.map((session) => (
              <div
                key={session.id}
                className={`p-3 rounded-xl cursor-pointer transition-all ${
                  currentSessionId === session.id 
                    ? `bg-${theme.accent}/20 border border-${theme.accent}/30` 
                    : 'bg-white/5 hover:bg-white/10'
                }`}
                onClick={() => loadSession(session.id)}
              >
                <div className="text-white font-medium truncate">{session.name}</div>
                <div className="text-white/60 text-xs mt-1">
                  {session.messages.length} messages • {formatTime(session.timestamp)}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSession(session.id);
                  }}
                  className="text-red-400 hover:text-red-300 mt-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-white/10">
            <div className="space-y-3">
              <button
                onClick={exportConversation}
                className="w-full bg-white/10 text-white p-3 rounded-xl hover:bg-white/20 transition-all flex items-center gap-2 justify-center"
              >
                <Download className="w-4 h-4" />
                Export Chat
              </button>
              <label className="w-full bg-white/10 text-white p-3 rounded-xl hover:bg-white/20 transition-all flex items-center gap-2 justify-center cursor-pointer">
                <Upload className="w-4 h-4" />
                Import Chat
                <input
                  type="file"
                  accept=".json"
                  onChange={importConversation}
                  className="hidden"
                />
              </label>
              <button
                onClick={clearLocalStorage}
                className="w-full bg-red-500/20 text-red-400 p-3 rounded-xl hover:bg-red-500/30 transition-all flex items-center gap-2 justify-center"
              >
                <Trash2 className="w-4 h-4" />
                Clear LocalStorage
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`flex-1 flex flex-col ${isFullscreen ? 'h-screen' : 'max-w-6xl mx-auto'}`}>
        <div className="bg-white/5 border border-white/10 rounded-3xl shadow-2xl h-full flex flex-col overflow-hidden backdrop-blur-xl">
          
          <div className={`bg-gradient-to-r ${theme.header} text-white p-6 relative`}>
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="bg-black/20 p-2 rounded-full hover:bg-black/30 transition-all"
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="bg-black/20 p-2 rounded-full hover:bg-black/30 transition-all"
              >
                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>
            </div>

            <div className="absolute top-4 right-4 flex items-center gap-3">
              <div className="flex items-center gap-2 bg-black/20 px-4 py-2 rounded-full text-sm">
                <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
                <span>{status}</span>
              </div>
              
              <select
                value={currentModel}
                onChange={(e) => setCurrentModel(e.target.value)}
                className="bg-black/20 text-white px-3 py-2 rounded-full text-sm border border-white/20 focus:outline-none focus:border-white/40"
              >
                {availableModels.length > 0 ? (
                  availableModels.map(model => (
                    <option key={model} value={model} className="bg-gray-800">
                      {model}
                    </option>
                  ))
                ) : (
                  AVAILABLE_MODELS.map(model => (
                    <option key={model.name} value={model.name} className="bg-gray-800">
                      {model.name} ({model.size})
                    </option>
                  ))
                )}
              </select>

              <button
                onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                className="bg-black/20 p-2 rounded-full hover:bg-black/30 transition-all"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center">
              <h1 className="text-3xl font-bold mb-2 text-shadow flex items-center justify-center gap-3">
                <Bot className="w-8 h-8" />
                Ultimate AI Chatbot
                <Sparkles className="w-8 h-8" />
              </h1>
              <p className="opacity-90 flex items-center justify-center gap-4 text-lg">
                <span className="flex items-center gap-1">
                  <Cpu className="w-4 h-4" />
                  Powered by {currentModel}
                </span>
                <span className="flex items-center gap-1">
                  <Lock className="w-4 h-4" />
                  100% Offline
                </span>
                <span className="flex items-center gap-1">
                  <Save className="w-4 h-4" />
                  Auto-saved
                </span>
              </p>
            </div>
          </div>

          {showAdvancedSettings && (
            <div className="bg-black/20 border-b border-white/10 p-6">
              <div className="grid md:grid-cols-3 gap-6">
                <div className="space-y-4">
                  <h4 className="text-white font-bold flex items-center gap-2">
                    <Brain className="w-4 h-4" />
                    AI Settings
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-white/80 text-sm">Temperature: {aiSettings.temperature}</label>
                      <input
                        type="range"
                        min="0"
                        max="2"
                        step="0.1"
                        value={aiSettings.temperature}
                        onChange={(e) => setAiSettings(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-white/80 text-sm">Max Tokens: {aiSettings.maxTokens}</label>
                      <input
                        type="range"
                        min="100"
                        max="2000"
                        step="100"
                        value={aiSettings.maxTokens}
                        onChange={(e) => setAiSettings(prev => ({ ...prev, maxTokens: parseInt(e.target.value) }))}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-white font-bold flex items-center gap-2">
                    <Volume2 className="w-4 h-4" />
                    Voice Settings
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-white/80 text-sm">Speech Rate: {voiceSettings.rate}x</label>
                      <input
                        type="range"
                        min="0.5"
                        max="2"
                        step="0.1"
                        value={voiceSettings.rate}
                        onChange={(e) => setVoiceSettings(prev => ({ ...prev, rate: parseFloat(e.target.value) }))}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-white/80 text-sm">Volume: {Math.round(voiceSettings.volume * 100)}%</label>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={voiceSettings.volume}
                        onChange={(e) => setVoiceSettings(prev => ({ ...prev, volume: parseFloat(e.target.value) }))}
                        className="w-full"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={voiceSettings.autoSpeak}
                        onChange={(e) => setVoiceSettings(prev => ({ ...prev, autoSpeak: e.target.checked }))}
                        className="rounded"
                      />
                      <label className="text-white/80 text-sm">Auto-speak responses</label>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-white font-bold flex items-center gap-2">
                    <Palette className="w-4 h-4" />
                    Appearance
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-white/80 text-sm mb-2 block">Theme</label>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(THEMES).map(([key, themeData]) => (
                          <button
                            key={key}
                            onClick={() => switchTheme(key as keyof typeof THEMES)}
                            className={`p-2 rounded-lg text-xs transition-all ${
                              currentTheme === key 
                                ? `bg-${themeData.accent}/30 border border-${themeData.accent}/50 text-white` 
                                : 'bg-white/10 text-white/70 hover:bg-white/20'
                            }`}
                          >
                            {themeData.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showTimestamps}
                        onChange={(e) => setShowTimestamps(e.target.checked)}
                        className="rounded"
                      />
                      <label className="text-white/80 text-sm">Show timestamps</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={compactMode}
                        onChange={(e) => setCompactMode(e.target.checked)}
                        className="rounded"
                      />
                      <label className="text-white/80 text-sm">Compact mode</label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="p-4 border-b border-white/10 bg-black/10">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/50" />
              <input
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/40"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/50 hover:text-white"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 p-6 overflow-y-auto bg-black/10 space-y-4" ref={chatContainerRef}>
            {(searchQuery ? filteredMessages : messages).map((message) => (
              <div key={message.id} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300 group`}>
                <div className={`max-w-[85%] ${compactMode ? 'p-3' : 'p-5'} rounded-3xl relative ${
                  message.sender === 'user'
                    ? `bg-gradient-to-r ${theme.header} text-white rounded-br-lg shadow-lg`
                    : 'bg-white/95 text-slate-800 rounded-bl-lg shadow-xl border border-white/20'
                }`}>
                  {!compactMode && (
                    <div className="flex items-center justify-between mb-2 text-xs opacity-70">
                      <div className="flex items-center gap-2">
                        {message.sender === 'bot' ? <Bot className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                        <span>{message.sender === 'bot' ? 'AI Assistant' : 'You'}</span>
                        {message.model && <span>• {message.model}</span>}
                      </div>
                      {showTimestamps && (
                        <span>{formatTime(message.timestamp)}</span>
                      )}
                    </div>
                  )}

                  <div 
                    dangerouslySetInnerHTML={{ 
                      __html: message.text
                        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                        .replace(/`(.*?)`/g, '<code style="background: rgba(0,0,0,0.1); padding: 2px 4px; border-radius: 4px;">$1</code>')
                        .replace(/\n/g, '<br>') 
                    }} 
                  />
                  
                  {!compactMode && message.sender === 'bot' && (message.responseTime || message.tokens) && (
                    <div className="flex items-center gap-4 mt-3 text-xs opacity-60">
                      {message.responseTime && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDuration(message.responseTime)}
                        </span>
                      )}
                      {message.tokens && (
                        <span className="flex items-center gap-1">
                          <Type className="w-3 h-3" />
                          {message.tokens} tokens
                        </span>
                      )}
                    </div>
                  )}
                  
                  {message.sender === 'bot' && (
                    <div className="flex flex-wrap gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <button 
                        onClick={() => speakText(message.text, { interrupt: true })}
                        className={`bg-${theme.accent}/10 border border-${theme.accent}/20 text-${theme.accent} px-3 py-1 rounded-full text-xs hover:bg-${theme.accent}/20 transition-all hover:-translate-y-0.5 flex items-center gap-1`}
                      >
                        <Volume2 className="w-3 h-3" />
                        Speak
                      </button>
                      <button 
                        onClick={() => copyMessage(message.text)}
                        className={`bg-${theme.accent}/10 border border-${theme.accent}/20 text-${theme.accent} px-3 py-1 rounded-full text-xs hover:bg-${theme.accent}/20 transition-all hover:-translate-y-0.5 flex items-center gap-1`}
                      >
                        <Copy className="w-3 h-3" />
                        Copy
                      </button>
                      <button 
                        onClick={() => regenerateResponse()}
                        className={`bg-${theme.accent}/10 border border-${theme.accent}/20 text-${theme.accent} px-3 py-1 rounded-full text-xs hover:bg-${theme.accent}/20 transition-all hover:-translate-y-0.5 flex items-center gap-1`}
                      >
                        <RotateCcw className="w-3 h-3" />
                        Retry
                      </button>
                      <button 
                        onClick={() => rateMessage(message.id, 'up')}
                        className={`px-3 py-1 rounded-full text-xs transition-all hover:-translate-y-0.5 flex items-center gap-1 ${
                          message.rating === 'up' 
                            ? 'bg-green-500/20 border border-green-500/30 text-green-400' 
                            : `bg-${theme.accent}/10 border border-${theme.accent}/20 text-${theme.accent} hover:bg-green-500/20`
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>
                      <button 
                        onClick={() => rateMessage(message.id, 'down')}
                        className={`px-3 py-1 rounded-full text-xs transition-all hover:-translate-y-0.5 flex items-center gap-1 ${
                          message.rating === 'down' 
                            ? 'bg-red-500/20 border border-red-500/30 text-red-400' 
                            : `bg-${theme.accent}/10 border border-${theme.accent}/20 text-${theme.accent} hover:bg-red-500/20`
                        }`}
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                      <button 
                        onClick={() => bookmarkMessage(message.id)}
                        className={`px-3 py-1 rounded-full text-xs transition-all hover:-translate-y-0.5 flex items-center gap-1 ${
                          message.bookmarked 
                            ? 'bg-yellow-500/20 border border-yellow-500/30 text-yellow-400' 
                            : `bg-${theme.accent}/10 border border-${theme.accent}/20 text-${theme.accent} hover:bg-yellow-500/20`
                        }`}
                      >
                        <Bookmark className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start animate-in slide-in-from-bottom-2 duration-300">
                <div className="bg-white/95 text-slate-800 p-5 rounded-3xl rounded-bl-lg shadow-xl flex items-center gap-4">
                  <Bot className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">AI is thinking</span>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                  <div className="text-xs text-gray-500">
                    Model: {currentModel}
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          <div className="px-6 py-2 text-center text-sm min-h-[60px] flex items-center justify-center">
            {error && (
              <div className="bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 rounded-2xl border border-white/20 flex items-center gap-3 max-w-full">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{error}</span>
              </div>
            )}
            {success && (
              <div className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-2xl border border-white/20 flex items-center gap-3">
                <CheckCircle className="w-4 h-4" />
                {success}
              </div>
            )}
            {isListening && (
              <div className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-2xl flex items-center gap-4">
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <div 
                      key={i}
                      className="w-1 h-8 bg-white rounded-full animate-pulse"
                      style={{ animationDelay: `${i * 0.1}s` }}
                    />
                  ))}
                </div>
                <Mic className="w-4 h-4" />
                <span>Listening... Speak clearly</span>
              </div>
            )}
            {isSpeaking && (
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-3 rounded-2xl flex items-center gap-3">
                <Volume2 className="w-4 h-4 animate-pulse" />
                <span>Speaking at {voiceSettings.rate}x speed</span>
                <button
                  onClick={pauseSpeaking}
                  className="bg-white/20 p-1 rounded-full hover:bg-white/30 transition-all"
                >
                  <PauseCircle className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="p-6 bg-black/10 border-t border-white/10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-white/60 text-sm">
                <Activity className="w-4 h-4" />
                <span>{messageCount} messages</span>
                <span>•</span>
                <span>{totalTokens} tokens</span>
                {averageResponseTime > 0 && (
                  <>
                    <span>•</span>
                    <span>Avg: {formatDuration(averageResponseTime)}</span>
                  </>
                )}
                <span>•</span>
                <Save className={`w-4 h-4 ${autoSaveEnabled ? 'text-green-400' : 'text-white/40'}`} />
                <span>{autoSaveEnabled ? 'Auto-saving' : 'Manual save'}</span>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowStats(!showStats)}
                  className="text-white/60 hover:text-white transition-all"
                >
                  <BarChart3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setAutoSaveEnabled(!autoSaveEnabled)}
                  className={`transition-all ${autoSaveEnabled ? 'text-green-400' : 'text-white/60'}`}
                >
                  <Save className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex gap-4 mb-4">
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                placeholder="Ask anything to AI... (auto-saved locally) 💾"
                className="flex-1 px-6 py-4 border-2 border-white/20 rounded-full text-lg bg-white/90 text-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 focus:bg-white outline-none transition-all"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim()}
                className={`bg-gradient-to-r ${theme.header} text-white px-8 py-4 rounded-full font-semibold hover:shadow-lg transition-all transform hover:-translate-y-1 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <Send className="w-5 h-5" />
                Send
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={toggleVoiceRecording}
                  className={`w-16 h-16 rounded-full flex items-center justify-center border-3 border-white/20 transition-all transform hover:scale-105 ${
                    isRecording 
                      ? 'bg-gradient-to-r from-red-500 to-red-600 animate-pulse shadow-lg shadow-red-500/50' 
                      : 'bg-gradient-to-r from-red-500 to-red-600 hover:shadow-lg hover:shadow-red-500/25'
                  }`}
                  title="Voice input (Ctrl + /)"
                >
                  {isRecording ? <MicOff className="w-8 h-8 text-white" /> : <Mic className="w-8 h-8 text-white" />}
                </button>

                <div className="flex gap-2">
                  <button
                    onClick={() => speakText(lastBotMessageRef.current, { interrupt: true })}
                    className={`bg-gradient-to-r ${theme.header} text-white px-4 py-3 rounded-full font-medium hover:shadow-lg transition-all transform hover:-translate-y-1 flex items-center gap-2`}
                  >
                    <Volume2 className="w-4 h-4" />
                    Replay
                  </button>
                  
                  <button
                    onClick={stopSpeaking}
                    className={`bg-gradient-to-r ${theme.header} text-white px-4 py-3 rounded-full font-medium hover:shadow-lg transition-all transform hover:-translate-y-1 flex items-center gap-2`}
                  >
                    <VolumeX className="w-4 h-4" />
                    Stop
                  </button>

                  {speechSynthesis.paused && (
                    <button
                      onClick={resumeSpeaking}
                      className={`bg-gradient-to-r ${theme.header} text-white px-4 py-3 rounded-full font-medium hover:shadow-lg transition-all transform hover:-translate-y-1 flex items-center gap-2`}
                    >
                      <PlayCircle className="w-4 h-4" />
                      Resume
                    </button>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={clearChat}
                  className={`bg-gradient-to-r ${theme.header} text-white px-4 py-3 rounded-full font-medium hover:shadow-lg transition-all transform hover:-translate-y-1 flex items-center gap-2`}
                >
                  <Trash2 className="w-4 h-4" />
                  Clear
                </button>
                
                <button
                  onClick={() => setShowSetup(true)}
                  className={`bg-gradient-to-r ${theme.header} text-white px-4 py-3 rounded-full font-medium hover:shadow-lg transition-all transform hover:-translate-y-1 flex items-center gap-2`}
                >
                  <Settings className="w-4 h-4" />
                  Setup
                </button>

                <button
                  onClick={exportConversation}
                  className={`bg-gradient-to-r ${theme.header} text-white px-4 py-3 rounded-full font-medium hover:shadow-lg transition-all transform hover:-translate-y-1 flex items-center gap-2`}
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>
            </div>

            {availableModels.length > 1 && (
              <div className="mt-4 flex items-center gap-2 text-sm">
                <span className="text-white/60">Quick switch:</span>
                {availableModels.slice(0, 4).map(model => (
                  <button
                    key={model}
                    onClick={() => setCurrentModel(model)}
                    className={`px-3 py-1 rounded-full transition-all ${
                      currentModel === model 
                        ? `bg-${theme.accent}/30 text-white border border-${theme.accent}/50` 
                        : 'bg-white/10 text-white/70 hover:bg-white/20'
                    }`}
                  >
                    {model.split(':')[0]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showStats && (
        <div className="fixed top-4 right-4 bg-black/80 backdrop-blur-xl border border-white/20 rounded-2xl p-6 text-white z-50 min-w-[300px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Session Statistics
            </h3>
            <button
              onClick={() => setShowStats(false)}
              className="text-white/60 hover:text-white"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-white/80">Messages:</span>
              <span className="font-mono">{messageCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/80">Total Tokens:</span>
              <span className="font-mono">{totalTokens.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/80">Avg Response:</span>
              <span className="font-mono">{formatDuration(averageResponseTime)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/80">Session Time:</span>
              <span className="font-mono">{formatDuration(Date.now() - sessionStartTime.getTime())}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/80">Current Model:</span>
              <span className="font-mono text-cyan-400">{currentModel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/80">Connection:</span>
              <span className={`font-mono ${isConnected ? 'text-green-400' : 'text-red-400'}`}>
                {isConnected ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="flex justify-between border-t border-white/20 pt-3 mt-3">
              <span className="text-white/80">LocalStorage:</span>
              <span className="font-mono text-green-400 flex items-center gap-1">
                <Save className="w-3 h-3" />
                {autoSaveEnabled ? 'Active' : 'Disabled'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/80">Saved Messages:</span>
              <span className="font-mono">{messages.length}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;