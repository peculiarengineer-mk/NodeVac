import { ipcMain, BrowserWindow, IpcMainInvokeEvent, IpcMainEvent } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import {
  IPCChannel,
  IPCRequest,
  IPCResponse,
  IPCEvent,
  SecurityPolicy,
  IPCMetrics,
  WindowMetrics,
  IPCMiddleware,
  RateLimit,
  ChannelMap
} from './types';

export class IPCManager {
  private channels: Map<string, IPCChannel>;
  private security: SecurityPolicy;
  private metrics: IPCMetrics;
  private middlewares: IPCMiddleware[];
  private pendingRequests: Map<string, { resolve: Function; reject: Function; timestamp: number }>;
  private requestTimeout: number = 30000; // 30 seconds default

  constructor(security?: Partial<SecurityPolicy>) {
    this.channels = new Map();
    this.middlewares = [];
    this.pendingRequests = new Map();
    
    this.security = {
      allowedChannels: ['*'],
      blockedChannels: [],
      rateLimits: new Map(),
      maxPayloadSize: 10 * 1024 * 1024, // 10MB
      requireValidation: true,
      sanitizeData: true,
      logActivity: true,
      encryptData: false,
      ...security
    };

    this.metrics = {
      totalRequests: 0,
      totalResponses: 0,
      totalEvents: 0,
      errors: 0,
      averageResponseTime: 0,
      channelUsage: new Map(),
      windowMetrics: new Map()
    };

    this.initialize();
    this.startRequestCleanup();
  }

  private initialize(): void {
    // Set up IPC handlers
    ipcMain.handle('ipc:request', this.handleRequest.bind(this));
    ipcMain.on('ipc:event', this.handleEvent.bind(this));
    
    // Set up system channels
    this.registerSystemChannels();
  }

  registerChannel<T = any, R = any>(channel: IPCChannel<T, R>): void {
    if (this.security.blockedChannels.includes(channel.name)) {
      throw new Error(`Channel ${channel.name} is blocked by security policy`);
    }

    this.channels.set(channel.name, channel);
    
    // Set up rate limiting if not exists
    if (!this.security.rateLimits.has(channel.name)) {
      this.security.rateLimits.set(channel.name, {
        maxRequests: 100,
        windowMs: 60000,
        current: 0,
        resetTime: Date.now() + 60000
      });
    }
  }

  registerMiddleware(middleware: IPCMiddleware): void {
    this.middlewares.push(middleware);
    this.middlewares.sort((a, b) => a.priority - b.priority);
  }

  private async handleRequest(
    event: IpcMainInvokeEvent,
    request: IPCRequest
  ): Promise<IPCResponse> {
    const startTime = Date.now();
    const window = BrowserWindow.fromWebContents(event.sender);
    
    try {
      // Update metrics
      this.metrics.totalRequests++;
      this.updateWindowMetrics(window?.id || 0, 'request');
      this.updateChannelUsage(request.channel);

      // Security checks
      const securityCheck = await this.performSecurityChecks(request, window);
      if (!securityCheck.valid) {
        throw new Error(securityCheck.reason);
      }

      // Apply middleware
      let processedRequest = request;
      for (const middleware of this.middlewares) {
        if (middleware.beforeRequest) {
          const result = await middleware.beforeRequest(processedRequest);
          if (!result) {
            throw new Error(`Request blocked by middleware: ${middleware.name}`);
          }
          processedRequest = result;
        }
      }

      // Get channel handler
      const channel = this.channels.get(processedRequest.channel);
      if (!channel || !channel.handler) {
        throw new Error(`No handler registered for channel: ${processedRequest.channel}`);
      }

      // Validate data
      if (this.security.requireValidation && channel.validator) {
        if (!channel.validator(processedRequest.data)) {
          throw new Error('Request data validation failed');
        }
      }

      // Sanitize data
      let data = processedRequest.data;
      if (this.security.sanitizeData && channel.sanitizer) {
        data = channel.sanitizer(data);
      }

      // Execute handler
      const result = await channel.handler(data, window);

      // Create response
      let response: IPCResponse = {
        id: processedRequest.id,
        channel: processedRequest.channel,
        success: true,
        data: result,
        timestamp: Date.now()
      };

      // Apply middleware to response
      for (const middleware of this.middlewares) {
        if (middleware.afterResponse) {
          response = await middleware.afterResponse(response);
        }
      }

      // Update metrics
      this.metrics.totalResponses++;
      this.updateAverageResponseTime(Date.now() - startTime);

      return response;

    } catch (error) {
      this.metrics.errors++;
      this.updateWindowMetrics(window?.id || 0, 'error');

      // Apply error middleware
      for (const middleware of this.middlewares) {
        if (middleware.onError) {
          await middleware.onError(error as Error, request);
        }
      }

      return {
        id: request.id,
        channel: request.channel,
        success: false,
        error: error instanceof Error ? error.message : String(error),
        timestamp: Date.now()
      };
    }
  }

  private handleEvent(event: IpcMainEvent, ipcEvent: IPCEvent): void {
    const window = BrowserWindow.fromWebContents(event.sender);
    
    // Update metrics
    this.metrics.totalEvents++;
    this.updateWindowMetrics(window?.id || 0, 'event');
    this.updateChannelUsage(ipcEvent.channel);

    // Broadcast event if needed
    if (ipcEvent.broadcast) {
      this.broadcast(ipcEvent.channel, ipcEvent.data, window?.id);
    }
  }

  broadcast(channel: string, data: any, excludeWindow?: number): void {
    const windows = BrowserWindow.getAllWindows();
    
    for (const window of windows) {
      if (window.id !== excludeWindow && !window.isDestroyed()) {
        window.webContents.send(`ipc:broadcast:${channel}`, data);
      }
    }
  }

  sendToWindow(windowId: number, channel: string, data: any): void {
    const window = BrowserWindow.fromId(windowId);
    if (window && !window.isDestroyed()) {
      window.webContents.send(`ipc:message:${channel}`, data);
    }
  }

  private async performSecurityChecks(
    request: IPCRequest,
    window?: BrowserWindow | null
  ): Promise<{ valid: boolean; reason?: string }> {
    // Check if channel is allowed
    if (this.security.allowedChannels[0] !== '*' && 
        !this.security.allowedChannels.includes(request.channel)) {
      return { valid: false, reason: 'Channel not allowed' };
    }

    // Check if channel is blocked
    if (this.security.blockedChannels.includes(request.channel)) {
      return { valid: false, reason: 'Channel is blocked' };
    }

    // Check payload size
    const payloadSize = JSON.stringify(request.data).length;
    if (payloadSize > this.security.maxPayloadSize) {
      return { valid: false, reason: 'Payload too large' };
    }

    // Check rate limits
    const rateLimit = this.security.rateLimits.get(request.channel);
    if (rateLimit) {
      if (Date.now() > rateLimit.resetTime) {
        rateLimit.current = 0;
        rateLimit.resetTime = Date.now() + rateLimit.windowMs;
      }

      if (rateLimit.current >= rateLimit.maxRequests) {
        return { valid: false, reason: 'Rate limit exceeded' };
      }

      rateLimit.current++;
    }

    // Check window validity
    if (window && window.isDestroyed()) {
      return { valid: false, reason: 'Window is destroyed' };
    }

    return { valid: true };
  }

  private registerSystemChannels(): void {
    // App info channel
    this.registerChannel({
      name: 'app:ready',
      handler: async () => ({
        version: process.versions.electron,
        platform: process.platform
      })
    });

    // Window control channels
    this.registerChannel({
      name: 'window:minimize',
      handler: async (_, window) => {
        window?.minimize();
      }
    });

    this.registerChannel({
      name: 'window:maximize',
      handler: async (_, window) => {
        if (window?.isMaximized()) {
          window.unmaximize();
        } else {
          window?.maximize();
        }
      }
    });

    this.registerChannel({
      name: 'window:close',
      handler: async (_, window) => {
        window?.close();
      }
    });

    // System info channel
    this.registerChannel({
      name: 'system:info',
      handler: async () => {
        const os = await import('os');
        return {
          platform: process.platform,
          arch: process.arch,
          version: os.release(),
          memory: {
            total: os.totalmem(),
            free: os.freemem(),
            used: os.totalmem() - os.freemem()
          },
          cpu: {
            model: os.cpus()[0].model,
            speed: os.cpus()[0].speed,
            cores: os.cpus().length
          }
        };
      }
    });
  }

  private updateWindowMetrics(windowId: number, type: 'request' | 'event' | 'error'): void {
    if (!this.metrics.windowMetrics.has(windowId)) {
      this.metrics.windowMetrics.set(windowId, {
        windowId,
        requests: 0,
        events: 0,
        errors: 0,
        lastActivity: new Date()
      });
    }

    const metrics = this.metrics.windowMetrics.get(windowId)!;
    metrics.lastActivity = new Date();

    switch (type) {
      case 'request':
        metrics.requests++;
        break;
      case 'event':
        metrics.events++;
        break;
      case 'error':
        metrics.errors++;
        break;
    }
  }

  private updateChannelUsage(channel: string): void {
    const current = this.metrics.channelUsage.get(channel) || 0;
    this.metrics.channelUsage.set(channel, current + 1);
  }

  private updateAverageResponseTime(responseTime: number): void {
    const total = this.metrics.totalResponses;
    const current = this.metrics.averageResponseTime;
    this.metrics.averageResponseTime = (current * (total - 1) + responseTime) / total;
  }

  private startRequestCleanup(): void {
    setInterval(() => {
      const now = Date.now();
      for (const [id, pending] of this.pendingRequests) {
        if (now - pending.timestamp > this.requestTimeout) {
          pending.reject(new Error('Request timeout'));
          this.pendingRequests.delete(id);
        }
      }
    }, 5000);
  }

  getMetrics(): IPCMetrics {
    return { ...this.metrics };
  }

  resetMetrics(): void {
    this.metrics = {
      totalRequests: 0,
      totalResponses: 0,
      totalEvents: 0,
      errors: 0,
      averageResponseTime: 0,
      channelUsage: new Map(),
      windowMetrics: new Map()
    };
  }

  destroy(): void {
    ipcMain.removeHandler('ipc:request');
    ipcMain.removeAllListeners('ipc:event');
    this.channels.clear();
    this.pendingRequests.clear();
  }
}