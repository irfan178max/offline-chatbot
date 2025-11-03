import React, { useState, useEffect } from 'react';
import { Download, Trash2, Info, Cpu, HardDrive, Zap, Award, X, CheckCircle, AlertCircle } from 'lucide-react';
import { ollamaClient } from '../utils/ollamaClient';

interface ModelInfo {
  name: string;
  size: string;
  description: string;
  parameters: string;
  speed: 'fast' | 'medium' | 'slow';
  quality: 'high' | 'medium' | 'low';
}

interface ModelManagerProps {
  isOpen: boolean;
  onClose: () => void;
  currentModel: string;
  onModelChange: (model: string) => void;
  availableModels: string[];
  themeAccent: string;
}

const RECOMMENDED_MODELS: ModelInfo[] = [
  { name: 'llama3.2:1b', size: '1.3GB', description: 'Ultra-fast, lightweight model perfect for quick responses', parameters: '1B', speed: 'fast', quality: 'medium' },
  { name: 'llama3.2:3b', size: '2.0GB', description: 'Best balance of speed and quality - recommended for most users', parameters: '3B', speed: 'medium', quality: 'high' },
  { name: 'llama3.2', size: '4.7GB', description: 'High-quality responses with excellent reasoning', parameters: '8B', speed: 'medium', quality: 'high' },
  { name: 'qwen2.5:1.5b', size: '0.9GB', description: 'Excellent reasoning capabilities, very fast responses', parameters: '1.5B', speed: 'fast', quality: 'high' },
  { name: 'qwen2.5:3b', size: '1.9GB', description: 'Superior reasoning and problem-solving abilities', parameters: '3B', speed: 'medium', quality: 'high' },
  { name: 'qwen2.5:7b', size: '4.4GB', description: 'Advanced reasoning with excellent performance', parameters: '7B', speed: 'medium', quality: 'high' },
  { name: 'mistral:7b', size: '4.1GB', description: 'Fast and efficient with great instruction following', parameters: '7B', speed: 'medium', quality: 'high' },
  { name: 'codellama:7b', size: '3.8GB', description: 'Specialized for programming and code generation', parameters: '7B', speed: 'medium', quality: 'high' },
  { name: 'phi3:mini', size: '2.3GB', description: 'Microsoft\'s efficient model with good performance', parameters: '3.8B', speed: 'fast', quality: 'medium' },
  { name: 'phi3:medium', size: '7.9GB', description: 'Balanced model with excellent capabilities', parameters: '14B', speed: 'medium', quality: 'high' },
  { name: 'gemma2:2b', size: '1.6GB', description: 'Google\'s efficient model with good reasoning', parameters: '2B', speed: 'fast', quality: 'medium' },
  { name: 'gemma2:9b', size: '5.4GB', description: 'Advanced Google model with excellent performance', parameters: '9B', speed: 'medium', quality: 'high' },
];

export const ModelManager: React.FC<ModelManagerProps> = ({
  isOpen,
  onClose,
  currentModel,
  onModelChange,
  availableModels,
  themeAccent
}) => {
  const [downloadingModels, setDownloadingModels] = useState<Set<string>>(new Set());
  const [downloadProgress, setDownloadProgress] = useState<Record<string, { status: string; progress: number }>>({});
  const [modelDetails, setModelDetails] = useState<Record<string, any>>({});

  useEffect(() => {
    if (isOpen) {
      loadModelDetails();
    }
  }, [isOpen, availableModels]);

  const loadModelDetails = async () => {
    for (const modelName of availableModels) {
      try {
        const details = await ollamaClient.getModelInfo(modelName);
        if (details) {
          setModelDetails(prev => ({ ...prev, [modelName]: details }));
        }
      } catch (error) {
        console.warn(`Failed to load details for ${modelName}:`, error);
      }
    }
  };

  const downloadModel = async (modelName: string) => {
    setDownloadingModels(prev => new Set([...prev, modelName]));
    setDownloadProgress(prev => ({ ...prev, [modelName]: { status: 'Starting download...', progress: 0 } }));

    try {
      const success = await ollamaClient.pullModel(modelName, (progress) => {
        setDownloadProgress(prev => ({
          ...prev,
          [modelName]: {
            status: progress.status,
            progress: progress.total > 0 ? (progress.completed / progress.total) * 100 : 0
          }
        }));
      });

      if (success) {
        setDownloadProgress(prev => ({ ...prev, [modelName]: { status: 'Download complete!', progress: 100 } }));
        // Refresh available models
        setTimeout(() => {
          window.location.reload(); // Simple refresh to update model list
        }, 2000);
      } else {
        throw new Error('Download failed');
      }
    } catch (error) {
      setDownloadProgress(prev => ({ ...prev, [modelName]: { status: 'Download failed', progress: 0 } }));
      console.error('Model download failed:', error);
    } finally {
      setTimeout(() => {
        setDownloadingModels(prev => {
          const newSet = new Set(prev);
          newSet.delete(modelName);
          return newSet;
        });
        setDownloadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[modelName];
          return newProgress;
        });
      }, 3000);
    }
  };

  const deleteModel = async (modelName: string) => {
    if (!window.confirm(`Are you sure you want to delete ${modelName}? This action cannot be undone.`)) {
      return;
    }

    try {
      const success = await ollamaClient.deleteModel(modelName);
      if (success) {
        // Refresh page to update model list
        window.location.reload();
      } else {
        throw new Error('Delete failed');
      }
    } catch (error) {
      console.error('Model deletion failed:', error);
    }
  };

  const getModelInfo = (modelName: string): ModelInfo | null => {
    return RECOMMENDED_MODELS.find(m => m.name === modelName) || null;
  };

  const formatFileSize = (bytes: number): string => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white/95 backdrop-blur-xl border border-white/20 rounded-3xl p-8 max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <Cpu className="w-8 h-8" />
            AI Model Manager
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Current Model Status */}
        <div className={`bg-${themeAccent}/10 border border-${themeAccent}/20 rounded-2xl p-6 mb-8`}>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Award className="w-5 h-5" />
            Currently Active Model
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-gray-800">{currentModel}</div>
              {getModelInfo(currentModel) && (
                <div className="text-gray-600 mt-1">
                  {getModelInfo(currentModel)!.description}
                </div>
              )}
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              {getModelInfo(currentModel) && (
                <>
                  <span className="flex items-center gap-1">
                    <HardDrive className="w-4 h-4" />
                    {getModelInfo(currentModel)!.size}
                  </span>
                  <span className="flex items-center gap-1">
                    <Cpu className="w-4 h-4" />
                    {getModelInfo(currentModel)!.parameters}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    getModelInfo(currentModel)!.speed === 'fast' ? 'bg-green-100 text-green-700' :
                    getModelInfo(currentModel)!.speed === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {getModelInfo(currentModel)!.speed}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Available Models */}
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Installed Models ({availableModels.length})
          </h3>
          
          {availableModels.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Cpu className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No models installed yet. Download a model below to get started.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {availableModels.map((modelName) => {
                const info = getModelInfo(modelName);
                const details = modelDetails[modelName];
                
                return (
                  <div key={modelName} className={`p-4 rounded-xl border-2 transition-all ${
                    currentModel === modelName 
                      ? `border-${themeAccent}/50 bg-${themeAccent}/5` 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-bold text-gray-800">{modelName}</h4>
                          {currentModel === modelName && (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium bg-${themeAccent}/20 text-${themeAccent}`}>
                              Active
                            </span>
                          )}
                          {info && (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              info.quality === 'high' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                            }`}>
                              {info.quality} quality
                            </span>
                          )}
                        </div>
                        
                        {info && (
                          <p className="text-gray-600 text-sm mb-2">{info.description}</p>
                        )}
                        
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          {info && (
                            <>
                              <span className="flex items-center gap-1">
                                <HardDrive className="w-3 h-3" />
                                {info.size}
                              </span>
                              <span className="flex items-center gap-1">
                                <Cpu className="w-3 h-3" />
                                {info.parameters}
                              </span>
                            </>
                          )}
                          {details && (
                            <span className="flex items-center gap-1">
                              <Info className="w-3 h-3" />
                              {details.details?.family || 'Unknown family'}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {currentModel !== modelName && (
                          <button
                            onClick={() => onModelChange(modelName)}
                            className={`bg-${themeAccent}/10 text-${themeAccent} px-4 py-2 rounded-lg hover:bg-${themeAccent}/20 transition-all flex items-center gap-2`}
                          >
                            <Zap className="w-4 h-4" />
                            Switch
                          </button>
                        )}
                        
                        <button
                          onClick={() => deleteModel(modelName)}
                          className="bg-red-100 text-red-600 px-4 py-2 rounded-lg hover:bg-red-200 transition-all flex items-center gap-2"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recommended Models to Download */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Download className="w-5 h-5 text-blue-600" />
            Recommended Models
          </h3>
          
          <div className="grid gap-4">
            {RECOMMENDED_MODELS.map((model) => {
              const isInstalled = availableModels.includes(model.name);
              const isDownloading = downloadingModels.has(model.name);
              const progress = downloadProgress[model.name];
              
              return (
                <div key={model.name} className={`p-4 rounded-xl border-2 transition-all ${
                  isInstalled ? 'border-green-200 bg-green-50' : 'border-gray-200 hover:border-gray-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-bold text-gray-800">{model.name}</h4>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          model.speed === 'fast' ? 'bg-green-100 text-green-700' :
                          model.speed === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {model.speed}
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          model.quality === 'high' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                        }`}>
                          {model.quality}
                        </span>
                        {isInstalled && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Installed
                          </span>
                        )}
                      </div>
                      
                      <p className="text-gray-600 text-sm mb-2">{model.description}</p>
                      
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <HardDrive className="w-3 h-3" />
                          {model.size}
                        </span>
                        <span className="flex items-center gap-1">
                          <Cpu className="w-3 h-3" />
                          {model.parameters} parameters
                        </span>
                      </div>

                      {/* Download Progress */}
                      {progress && (
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                            <span>{progress.status}</span>
                            <span>{Math.round(progress.progress)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className={`bg-${themeAccent} h-2 rounded-full transition-all duration-300`}
                              style={{ width: `${progress.progress}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {isInstalled ? (
                        <div className="flex items-center gap-2">
                          {currentModel !== model.name && (
                            <button
                              onClick={() => onModelChange(model.name)}
                              className={`bg-${themeAccent}/10 text-${themeAccent} px-4 py-2 rounded-lg hover:bg-${themeAccent}/20 transition-all flex items-center gap-2`}
                            >
                              <Zap className="w-4 h-4" />
                              Switch
                            </button>
                          )}
                          <button
                            onClick={() => deleteModel(model.name)}
                            className="bg-red-100 text-red-600 px-4 py-2 rounded-lg hover:bg-red-200 transition-all flex items-center gap-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => downloadModel(model.name)}
                          disabled={isDownloading}
                          className={`bg-blue-100 text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-200 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          <Download className="w-4 h-4" />
                          {isDownloading ? 'Downloading...' : 'Download'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Installation Instructions */}
        <div className="mt-8 p-6 bg-blue-50 rounded-2xl border border-blue-200">
          <h4 className="font-bold text-blue-800 mb-4 flex items-center gap-2">
            <Info className="w-5 h-5" />
            Model Installation Guide
          </h4>
          
          <div className="grid md:grid-cols-2 gap-6 text-sm">
            <div>
              <h5 className="font-semibold text-blue-700 mb-2">For Beginners:</h5>
              <ul className="space-y-1 text-blue-600">
                <li>• Start with <strong>llama3.2:3b</strong> (best balance)</li>
                <li>• Use <strong>qwen2.5:1.5b</strong> for fastest responses</li>
                <li>• Try <strong>codellama:7b</strong> for programming help</li>
                <li>• Avoid 8B+ models on low-end hardware</li>
              </ul>
            </div>
            
            <div>
              <h5 className="font-semibold text-blue-700 mb-2">Performance Tips:</h5>
              <ul className="space-y-1 text-blue-600">
                <li>• Smaller models = faster responses</li>
                <li>• 1B-3B models work well on most computers</li>
                <li>• 7B+ models need 8GB+ RAM</li>
                <li>• GPU acceleration improves speed significantly</li>
              </ul>
            </div>
          </div>

          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div>
                <h6 className="font-semibold text-yellow-800">Important Notes:</h6>
                <ul className="text-yellow-700 text-sm mt-1 space-y-1">
                  <li>• Models are downloaded once and stored locally</li>
                  <li>• Ensure sufficient disk space before downloading</li>
                  <li>• Download may take time depending on internet speed</li>
                  <li>• Models work completely offline after download</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};