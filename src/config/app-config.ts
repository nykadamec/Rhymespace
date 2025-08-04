// RhymeSpace Application Configuration
export interface AppConfig {
  // General app settings
  app: {
    name: string;
    version: string;
    defaultLanguage: 'en' | 'cz';
    maxLyricsLength: number;
    autoSave: boolean;
    autoSaveInterval: number; // in milliseconds
  };

  // Rhyme detection settings
  rhymeDetection: {
    enabled: boolean;
    minWordLength: number;
    maxRhymeGroups: number;
    debounceTime: number; // in milliseconds
    phonetic: {
      enabled: boolean;
      strictMode: boolean; // More strict phonetic matching
    };
    czech: {
      enableAdvancedPatterns: boolean;
      enableVerbConjugation: boolean;
      enableNounDeclension: boolean;
      enableAdjectiveComparison: boolean;
    };
    english: {
      enableAdvancedPatterns: boolean;
      enableSyllableMatching: boolean;
    };
  };

  // AI features
  ai: {
    enabled: boolean;
    provider: 'z.ai' | 'openai' | 'local';
    apiEndpoint?: string;
    smartRhyming: {
      enabled: boolean;
      confidenceThreshold: number; // 0-1
      maxSuggestions: number;
    };
    lyricsGeneration: {
      enabled: boolean;
      maxLength: number;
      temperature: number; // 0-2
    };
  };

  // UI/UX settings
  ui: {
    theme: 'light' | 'dark' | 'auto';
    showAtFormat: boolean;
    enableRhymeRemoval: boolean;
    enableHoverEffects: boolean;
    animationSpeed: 'slow' | 'normal' | 'fast';
    colors: {
      rhymeColors: string[];
      customColors: boolean;
    };
  };

  // Performance settings
  performance: {
    enableVirtualization: boolean;
    maxHistoryEntries: number;
    enableCaching: boolean;
    cacheExpiry: number; // in milliseconds
  };

  // Debug settings
  debug: {
    enabled: boolean;
    logLevel: 'error' | 'warn' | 'info' | 'debug';
    showRhymeStats: boolean;
    enablePerformanceMonitoring: boolean;
  };
}

// Default configuration
export const defaultConfig: AppConfig = {
  app: {
    name: 'RhymeSpace Alpha',
    version: '0.0.1',
    defaultLanguage: 'en',
    maxLyricsLength: 10000,
    autoSave: true,
    autoSaveInterval: 30000, // 30 seconds
  },

  rhymeDetection: {
    enabled: true,
    minWordLength: 2,
    maxRhymeGroups: 20,
    debounceTime: 300,
    phonetic: {
      enabled: true,
      strictMode: false,
    },
    czech: {
      enableAdvancedPatterns: true,
      enableVerbConjugation: true,
      enableNounDeclension: true,
      enableAdjectiveComparison: true,
    },
    english: {
      enableAdvancedPatterns: true,
      enableSyllableMatching: false,
    },
  },

  ai: {
    enabled: true,
    provider: 'z.ai',
    smartRhyming: {
      enabled: true,
      confidenceThreshold: 0.7,
      maxSuggestions: 8,
    },
    lyricsGeneration: {
      enabled: true,
      maxLength: 2000,
      temperature: 0.8,
    },
  },

  ui: {
    theme: 'auto',
    showAtFormat: true,
    enableRhymeRemoval: true,
    enableHoverEffects: true,
    animationSpeed: 'normal',
    colors: {
      rhymeColors: [
        'bg-red-200 text-red-800',
        'bg-blue-200 text-blue-800',
        'bg-green-200 text-green-800',
        'bg-purple-200 text-purple-800',
        'bg-yellow-200 text-yellow-800',
        'bg-pink-200 text-pink-800',
        'bg-indigo-200 text-indigo-800',
        'bg-orange-200 text-orange-800',
        'bg-teal-200 text-teal-800',
        'bg-lime-200 text-lime-800',
        'bg-rose-200 text-rose-800',
        'bg-cyan-200 text-cyan-800',
      ],
      customColors: false,
    },
  },

  performance: {
    enableVirtualization: false,
    maxHistoryEntries: 50,
    enableCaching: true,
    cacheExpiry: 300000, // 5 minutes
  },

  debug: {
    enabled: false,
    logLevel: 'warn',
    showRhymeStats: false,
    enablePerformanceMonitoring: false,
  },
};

// Configuration management
class ConfigManager {
  private config: AppConfig;
  private listeners: Array<(config: AppConfig) => void> = [];

  constructor() {
    this.config = this.loadConfig();
  }

  private loadConfig(): AppConfig {
    try {
      const savedConfig = localStorage.getItem('rhymespace-config');
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig);
        // Merge with default config to ensure all properties exist
        return this.mergeConfigs(defaultConfig, parsed);
      }
    } catch (error) {
      console.warn('Failed to load config from localStorage:', error);
    }
    return { ...defaultConfig };
  }

  private mergeConfigs(defaultConf: any, userConf: any): any {
    const result = { ...defaultConf };
    
    for (const key in userConf) {
      if (typeof userConf[key] === 'object' && userConf[key] !== null && !Array.isArray(userConf[key])) {
        result[key] = this.mergeConfigs(defaultConf[key] || {}, userConf[key]);
      } else {
        result[key] = userConf[key];
      }
    }
    
    return result;
  }

  public getConfig(): AppConfig {
    return { ...this.config };
  }

  public updateConfig(updates: Partial<AppConfig>): void {
    this.config = this.mergeConfigs(this.config, updates);
    this.saveConfig();
    this.notifyListeners();
  }

  public resetConfig(): void {
    this.config = { ...defaultConfig };
    this.saveConfig();
    this.notifyListeners();
  }

  private saveConfig(): void {
    try {
      localStorage.setItem('rhymespace-config', JSON.stringify(this.config));
    } catch (error) {
      console.error('Failed to save config to localStorage:', error);
    }
  }

  public subscribe(listener: (config: AppConfig) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.config));
  }
}

// Export singleton instance
export const configManager = new ConfigManager();

// React hook for using config
export const useConfig = () => {
  const [config, setConfig] = React.useState(configManager.getConfig());

  React.useEffect(() => {
    const unsubscribe = configManager.subscribe(setConfig);
    return unsubscribe;
  }, []);

  const updateConfig = React.useCallback((updates: Partial<AppConfig>) => {
    configManager.updateConfig(updates);
  }, []);

  const resetConfig = React.useCallback(() => {
    configManager.resetConfig();
  }, []);

  return { config, updateConfig, resetConfig };
};

// Import React for the hook
import React from 'react';