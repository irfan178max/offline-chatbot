// Advanced voice optimization for ultra-fast, clear speech synthesis

export interface VoiceProfile {
  voice: SpeechSynthesisVoice;
  score: number;
  features: {
    isNeural: boolean;
    isLocal: boolean;
    isPremium: boolean;
    language: string;
    gender: 'male' | 'female' | 'unknown';
  };
}

export class VoiceOptimizer {
  private voices: SpeechSynthesisVoice[] = [];
  private voiceProfiles: VoiceProfile[] = [];
  private bestVoiceCache: Map<string, SpeechSynthesisVoice> = new Map();

  constructor() {
    this.initializeVoices();
  }

  private initializeVoices(): void {
    if (!('speechSynthesis' in window)) return;

    const loadVoices = () => {
      this.voices = speechSynthesis.getVoices();
      this.analyzeVoices();
      this.cacheOptimalVoices();
    };

    // Load voices immediately if available
    loadVoices();
    
    // Also load when voices change (some browsers load asynchronously)
    speechSynthesis.onvoiceschanged = loadVoices;
  }

  private analyzeVoices(): void {
    this.voiceProfiles = this.voices.map(voice => {
      const features = this.analyzeVoiceFeatures(voice);
      const score = this.calculateVoiceScore(voice, features);
      
      return {
        voice,
        score,
        features
      };
    });

    // Sort by score (best first)
    this.voiceProfiles.sort((a, b) => b.score - a.score);
  }

  private analyzeVoiceFeatures(voice: SpeechSynthesisVoice) {
    const name = voice.name.toLowerCase();
    const lang = voice.lang.toLowerCase();
    
    return {
      isNeural: name.includes('neural') || name.includes('wavenet') || name.includes('studio'),
      isLocal: voice.localService,
      isPremium: name.includes('premium') || name.includes('enhanced') || 
                name.includes('aria') || name.includes('jenny') || name.includes('guy'),
      language: lang,
      gender: this.detectGender(name)
    };
  }

  private detectGender(voiceName: string): 'male' | 'female' | 'unknown' {
    const name = voiceName.toLowerCase();
    
    const femaleIndicators = ['female', 'woman', 'aria', 'jenny', 'zira', 'hazel', 'susan', 'anna', 'emma'];
    const maleIndicators = ['male', 'man', 'guy', 'david', 'mark', 'james', 'daniel', 'ryan'];
    
    if (femaleIndicators.some(indicator => name.includes(indicator))) return 'female';
    if (maleIndicators.some(indicator => name.includes(indicator))) return 'male';
    
    return 'unknown';
  }

  private calculateVoiceScore(voice: SpeechSynthesisVoice, features: any): number {
    let score = 0;
    
    // Base score for availability
    score += 10;
    
    // Neural/AI voices get highest priority
    if (features.isNeural) score += 50;
    
    // Premium voices
    if (features.isPremium) score += 40;
    
    // Local voices are faster
    if (features.isLocal) score += 30;
    
    // Language preference scoring
    if (features.language.includes('en-us')) score += 25;
    else if (features.language.includes('en')) score += 20;
    else if (features.language.includes('ms') || features.language.includes('my')) score += 15;
    
    // Gender preference (slight preference for female voices for clarity)
    if (features.gender === 'female') score += 5;
    
    // Penalize very old or basic voices
    const name = voice.name.toLowerCase();
    if (name.includes('microsoft') && !features.isPremium) score -= 10;
    if (name.includes('espeak')) score -= 20;
    
    return score;
  }

  private cacheOptimalVoices(): void {
    const languages = ['en-US', 'en-GB', 'ms-MY', 'id-ID'];
    
    languages.forEach(lang => {
      const bestVoice = this.getBestVoiceForLanguage(lang);
      if (bestVoice) {
        this.bestVoiceCache.set(lang, bestVoice);
      }
    });
  }

  public getBestVoiceForLanguage(targetLang: string): SpeechSynthesisVoice | null {
    // Check cache first
    if (this.bestVoiceCache.has(targetLang)) {
      return this.bestVoiceCache.get(targetLang) || null;
    }

    // Find best voice for language
    const languageVoices = this.voiceProfiles.filter(profile => 
      profile.features.language.includes(targetLang.toLowerCase()) ||
      profile.features.language.includes(targetLang.split('-')[0])
    );

    if (languageVoices.length > 0) {
      return languageVoices[0].voice;
    }

    // Fallback to best overall voice
    return this.voiceProfiles.length > 0 ? this.voiceProfiles[0].voice : null;
  }

  public getOptimalSettings(voice: SpeechSynthesisVoice): {
    rate: number;
    pitch: number;
    volume: number;
  } {
    const name = voice.name.toLowerCase();
    const features = this.analyzeVoiceFeatures(voice);
    
    let rate = 1.2; // Default fast rate
    let pitch = 1.0;
    let volume = 0.9;

    // Adjust based on voice characteristics
    if (features.isNeural) {
      rate = 1.3; // Neural voices can handle faster speech
      pitch = 1.0;
    } else if (features.isPremium) {
      rate = 1.2;
      pitch = 1.0;
    } else {
      rate = 1.0; // Slower for basic voices for clarity
      pitch = 1.1; // Slightly higher pitch for clarity
    }

    // Language-specific optimizations
    if (voice.lang.includes('ms') || voice.lang.includes('MY')) {
      rate *= 0.9; // Slightly slower for Malay
    }

    // Voice-specific optimizations
    if (name.includes('aria') || name.includes('jenny')) {
      rate = 1.4; // These voices are very clear at high speeds
    }

    return { rate, pitch, volume };
  }

  public createOptimizedUtterance(text: string, language: string = 'en-US'): SpeechSynthesisUtterance {
    const cleanText = this.preprocessText(text);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    const bestVoice = this.getBestVoiceForLanguage(language);
    if (bestVoice) {
      utterance.voice = bestVoice;
      utterance.lang = bestVoice.lang;
      
      const settings = this.getOptimalSettings(bestVoice);
      utterance.rate = settings.rate;
      utterance.pitch = settings.pitch;
      utterance.volume = settings.volume;
    } else {
      // Fallback settings
      utterance.lang = language;
      utterance.rate = 1.1;
      utterance.pitch = 1.0;
      utterance.volume = 0.9;
    }

    return utterance;
  }

  private preprocessText(text: string): string {
    return text
      // Remove all emojis and special characters
      .replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
      // Remove HTML tags
      .replace(/<[^>]*>/g, '')
      // Convert markdown to readable text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/#{1,6}\s/g, '')
      // Fix punctuation for better speech flow
      .replace(/\n+/g, '. ')
      .replace(/\.{2,}/g, '.')
      .replace(/\s+/g, ' ')
      // Add pauses for better speech rhythm
      .replace(/([.!?])\s+/g, '$1 ')
      .replace(/([,;:])\s+/g, '$1 ')
      .trim();
  }

  public getVoiceInfo(): {
    total: number;
    neural: number;
    local: number;
    languages: string[];
    recommended: SpeechSynthesisVoice | null;
  } {
    const neural = this.voiceProfiles.filter(p => p.features.isNeural).length;
    const local = this.voiceProfiles.filter(p => p.features.isLocal).length;
    const languages = [...new Set(this.voices.map(v => v.lang))];
    const recommended = this.voiceProfiles.length > 0 ? this.voiceProfiles[0].voice : null;

    return {
      total: this.voices.length,
      neural,
      local,
      languages,
      recommended
    };
  }

  public testVoice(voice: SpeechSynthesisVoice): Promise<boolean> {
    return new Promise((resolve) => {
      const testText = 'Voice test successful';
      const utterance = new SpeechSynthesisUtterance(testText);
      utterance.voice = voice;
      utterance.rate = 2.0; // Fast test
      utterance.volume = 0.1; // Quiet test
      
      utterance.onend = () => resolve(true);
      utterance.onerror = () => resolve(false);
      
      // Timeout after 3 seconds
      setTimeout(() => resolve(false), 3000);
      
      speechSynthesis.speak(utterance);
    });
  }

  public async findFastestVoice(language: string = 'en-US'): Promise<SpeechSynthesisVoice | null> {
    const candidates = this.voiceProfiles
      .filter(p => p.features.language.includes(language.split('-')[0]))
      .slice(0, 5); // Test top 5 candidates

    for (const profile of candidates) {
      const isWorking = await this.testVoice(profile.voice);
      if (isWorking) {
        return profile.voice;
      }
    }

    return null;
  }
}

// Singleton instance
export const voiceOptimizer = new VoiceOptimizer();

// Utility functions
export const createFastSpeech = (text: string, language: string = 'en-US'): SpeechSynthesisUtterance => {
  return voiceOptimizer.createOptimizedUtterance(text, language);
};

export const getBestVoice = (language: string = 'en-US'): SpeechSynthesisVoice | null => {
  return voiceOptimizer.getBestVoiceForLanguage(language);
};

export const getVoiceCapabilities = () => {
  return voiceOptimizer.getVoiceInfo();
};