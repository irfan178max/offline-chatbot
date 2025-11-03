// Enhanced Ollama client with advanced features and offline capabilities

export interface OllamaModel {
  name: string;
  size: number;
  digest: string;
  modified_at: string;
  details?: {
    format: string;
    family: string;
    families: string[];
    parameter_size: string;
    quantization_level: string;
  };
}

export interface OllamaResponse {
  model: string;
  created_at: string;
  message: {
    role: string;
    content: string;
  };
  done: boolean;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  prompt_eval_duration?: number;
  eval_count?: number;
  eval_duration?: number;
}

export interface ChatOptions {
  temperature?: number;
  top_p?: number;
  top_k?: number;
  repeat_penalty?: number;
  num_predict?: number;
  num_ctx?: number;
  tfs_z?: number;
  typical_p?: number;
  mirostat?: number;
  mirostat_eta?: number;
  mirostat_tau?: number;
  penalize_newline?: boolean;
  stop?: string[];
}

export class OllamaClient {
  private baseUrl: string;
  private timeout: number;
  private retryAttempts: number;
  private cache: Map<string, any> = new Map();

  constructor(baseUrl: string = 'http://localhost:11434', timeout: number = 30000) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
    this.retryAttempts = 3;
  }

  // Enhanced connection check with detailed diagnostics
  async checkConnection(): Promise<{
    connected: boolean;
    version?: string;
    models?: OllamaModel[];
    error?: string;
    latency?: number;
  }> {
    const startTime = Date.now();
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${this.baseUrl}/api/version`, {
        signal: controller.signal,
        method: 'GET'
      });

      clearTimeout(timeoutId);
      const latency = Date.now() - startTime;

      if (response.ok) {
        const versionData = await response.json();
        const models = await this.getModels();
        
        return {
          connected: true,
          version: versionData.version,
          models,
          latency
        };
      } else {
        return {
          connected: false,
          error: `HTTP ${response.status}: ${response.statusText}`,
          latency
        };
      }
    } catch (error) {
      const latency = Date.now() - startTime;
      
      if ((error as Error).name === 'AbortError') {
        return {
          connected: false,
          error: 'Connection timeout - Ollama server may not be running',
          latency
        };
      }
      
      return {
        connected: false,
        error: (error as Error).message,
        latency
      };
    }
  }

  // Get available models with caching
  async getModels(): Promise<OllamaModel[]> {
    const cacheKey = 'models';
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < 60000) { // 1 minute cache
      return cached.data;
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(5000)
      });

      if (response.ok) {
        const data = await response.json();
        const models = data.models || [];
        
        this.cache.set(cacheKey, {
          data: models,
          timestamp: Date.now()
        });
        
        return models;
      }
    } catch (error) {
      console.warn('Failed to fetch models:', error);
    }

    return [];
  }

  // Enhanced chat with streaming support and advanced options
  async chat(
    model: string,
    messages: Array<{ role: string; content: string }>,
    options: ChatOptions = {},
    onStream?: (chunk: string) => void
  ): Promise<{
    content: string;
    tokens: number;
    responseTime: number;
    model: string;
    stats?: {
      promptTokens: number;
      completionTokens: number;
      totalDuration: number;
      loadDuration: number;
      evalDuration: number;
    };
  }> {
    const startTime = Date.now();
    
    const requestBody = {
      model,
      messages,
      stream: !!onStream,
      options: {
        temperature: 0.7,
        top_p: 0.9,
        top_k: 40,
        repeat_penalty: 1.1,
        num_predict: 800,
        num_ctx: 4096,
        tfs_z: 1.0,
        ...options
      }
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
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
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      if (onStream) {
        // Handle streaming response
        return this.handleStreamingResponse(response, onStream, startTime, model);
      } else {
        // Handle regular response
        const data: OllamaResponse = await response.json();
        const responseTime = Date.now() - startTime;
        const content = data.message?.content || 'No response from model.';
        const tokens = content.split(' ').length; // Approximate

        return {
          content,
          tokens,
          responseTime,
          model: data.model,
          stats: {
            promptTokens: data.prompt_eval_count || 0,
            completionTokens: data.eval_count || 0,
            totalDuration: data.total_duration || responseTime,
            loadDuration: data.load_duration || 0,
            evalDuration: data.eval_duration || 0
          }
        };
      }
    } catch (error) {
      clearTimeout(timeoutId);
      
      if ((error as Error).name === 'AbortError') {
        throw new Error('Response timeout - model may be processing heavy request');
      }
      
      throw error;
    }
  }

  private async handleStreamingResponse(
    response: Response,
    onStream: (chunk: string) => void,
    startTime: number,
    model: string
  ) {
    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    let fullContent = '';
    let tokens = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split('\n').filter(line => line.trim());

        for (const line of lines) {
          try {
            const data: OllamaResponse = JSON.parse(line);
            if (data.message?.content) {
              fullContent += data.message.content;
              onStream(data.message.content);
              tokens++;
            }
          } catch (e) {
            // Skip invalid JSON lines
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    const responseTime = Date.now() - startTime;

    return {
      content: fullContent,
      tokens,
      responseTime,
      model
    };
  }

  // Pull model with progress tracking
  async pullModel(
    modelName: string,
    onProgress?: (progress: { status: string; completed: number; total: number }) => void
  ): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/pull`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: modelName, stream: true })
      });

      if (!response.ok) {
        throw new Error(`Failed to pull model: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = new TextDecoder().decode(value);
          const lines = chunk.split('\n').filter(line => line.trim());

          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              if (onProgress && data.status) {
                onProgress({
                  status: data.status,
                  completed: data.completed || 0,
                  total: data.total || 0
                });
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      return true;
    } catch (error) {
      console.error('Failed to pull model:', error);
      return false;
    }
  }

  // Delete model
  async deleteModel(modelName: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/delete`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: modelName })
      });

      return response.ok;
    } catch (error) {
      console.error('Failed to delete model:', error);
      return false;
    }
  }

  // Get model information
  async getModelInfo(modelName: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/api/show`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: modelName })
      });

      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Failed to get model info:', error);
    }

    return null;
  }

  // Generate embeddings
  async generateEmbeddings(model: string, prompt: string): Promise<number[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, prompt })
      });

      if (response.ok) {
        const data = await response.json();
        return data.embedding || [];
      }
    } catch (error) {
      console.error('Failed to generate embeddings:', error);
    }

    return [];
  }

  // Health check with detailed system info
  async getSystemInfo(): Promise<{
    healthy: boolean;
    memory?: { total: number; available: number };
    gpu?: { available: boolean; memory: number };
    version?: string;
    uptime?: number;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/ps`, {
        signal: AbortSignal.timeout(3000)
      });

      if (response.ok) {
        const data = await response.json();
        return {
          healthy: true,
          ...data
        };
      }
    } catch (error) {
      console.warn('System info not available:', error);
    }

    return { healthy: false };
  }

  // Clear cache
  clearCache(): void {
    this.cache.clear();
  }

  // Update configuration
  updateConfig(config: { baseUrl?: string; timeout?: number; retryAttempts?: number }): void {
    if (config.baseUrl) this.baseUrl = config.baseUrl;
    if (config.timeout) this.timeout = config.timeout;
    if (config.retryAttempts) this.retryAttempts = config.retryAttempts;
  }
}

// Singleton instance
export const ollamaClient = new OllamaClient();

// Utility functions
export const checkOllamaHealth = () => ollamaClient.checkConnection();
export const getAvailableModels = () => ollamaClient.getModels();
export const chatWithOllama = (model: string, messages: any[], options?: ChatOptions) => 
  ollamaClient.chat(model, messages, options);