// Enhanced offline storage utilities for complete offline functionality

export interface StorageData {
  conversations: any[];
  settings: any;
  models: string[];
  statistics: any;
  preferences: any;
  lastSync: Date;
}

class OfflineStorage {
  private readonly STORAGE_KEY = 'ollama-chatbot-data';
  private readonly BACKUP_KEY = 'ollama-chatbot-backup';
  private readonly MAX_STORAGE_SIZE = 50 * 1024 * 1024; // 50MB limit

  // Save data with compression and backup
  saveData(data: Partial<StorageData>): boolean {
    try {
      const existingData = this.loadData();
      const mergedData = { ...existingData, ...data, lastSync: new Date() };
      
      const serialized = JSON.stringify(mergedData);
      
      // Check storage size
      if (serialized.length > this.MAX_STORAGE_SIZE) {
        console.warn('Storage size limit exceeded, cleaning old data...');
        this.cleanOldData(mergedData);
      }
      
      // Create backup before saving
      const currentData = localStorage.getItem(this.STORAGE_KEY);
      if (currentData) {
        localStorage.setItem(this.BACKUP_KEY, currentData);
      }
      
      localStorage.setItem(this.STORAGE_KEY, serialized);
      return true;
    } catch (error) {
      console.error('Failed to save data:', error);
      return false;
    }
  }

  // Load data with fallback to backup
  loadData(): StorageData {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Failed to load data, trying backup:', error);
      try {
        const backup = localStorage.getItem(this.BACKUP_KEY);
        if (backup) {
          const backupData = JSON.parse(backup);
          // Restore from backup
          localStorage.setItem(this.STORAGE_KEY, backup);
          return backupData;
        }
      } catch (backupError) {
        console.error('Backup also failed:', backupError);
      }
    }
    
    // Return default data structure
    return {
      conversations: [],
      settings: {},
      models: [],
      statistics: {},
      preferences: {},
      lastSync: new Date()
    };
  }

  // Clean old data to free up space
  private cleanOldData(data: StorageData): void {
    // Keep only last 50 conversations
    if (data.conversations && data.conversations.length > 50) {
      data.conversations = data.conversations
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 50);
    }

    // Clean old statistics
    if (data.statistics && data.statistics.dailyStats) {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      data.statistics.dailyStats = data.statistics.dailyStats.filter(
        (stat: any) => new Date(stat.date) > thirtyDaysAgo
      );
    }
  }

  // Export data for backup
  exportData(): string {
    const data = this.loadData();
    return JSON.stringify(data, null, 2);
  }

  // Import data from backup
  importData(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      return this.saveData(data);
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  }

  // Clear all data
  clearData(): boolean {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      localStorage.removeItem(this.BACKUP_KEY);
      return true;
    } catch (error) {
      console.error('Failed to clear data:', error);
      return false;
    }
  }

  // Get storage usage info
  getStorageInfo(): { used: number; available: number; percentage: number } {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY) || '';
      const used = new Blob([data]).size;
      const available = this.MAX_STORAGE_SIZE - used;
      const percentage = (used / this.MAX_STORAGE_SIZE) * 100;
      
      return { used, available, percentage };
    } catch (error) {
      return { used: 0, available: this.MAX_STORAGE_SIZE, percentage: 0 };
    }
  }

  // Auto-save with throttling
  private saveTimeout: NodeJS.Timeout | null = null;
  
  autoSave(data: Partial<StorageData>, delay: number = 1000): void {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    
    this.saveTimeout = setTimeout(() => {
      this.saveData(data);
    }, delay);
  }
}

// Singleton instance
export const offlineStorage = new OfflineStorage();

// Utility functions for specific data types
export const saveConversation = (conversation: any) => {
  const data = offlineStorage.loadData();
  data.conversations = data.conversations || [];
  data.conversations.push(conversation);
  return offlineStorage.saveData({ conversations: data.conversations });
};

export const loadConversations = () => {
  const data = offlineStorage.loadData();
  return data.conversations || [];
};

export const saveSettings = (settings: any) => {
  return offlineStorage.saveData({ settings });
};

export const loadSettings = () => {
  const data = offlineStorage.loadData();
  return data.settings || {};
};

export const saveStatistics = (stats: any) => {
  return offlineStorage.saveData({ statistics: stats });
};

export const loadStatistics = () => {
  const data = offlineStorage.loadData();
  return data.statistics || {};
};