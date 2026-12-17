import { IPCMiddleware, IPCRequest, IPCResponse } from './types';
import crypto from 'crypto';

export class LoggingMiddleware implements IPCMiddleware {
  name = 'logging';
  priority = 1;
  private logFile: string[] = [];
  private maxLogSize = 1000;

  beforeRequest(request: IPCRequest): IPCRequest | null {
    const logEntry = {
      type: 'request',
      channel: request.channel,
      id: request.id,
      timestamp: new Date(request.timestamp).toISOString(),
      dataSize: JSON.stringify(request.data).length
    };
    
    this.logFile.push(JSON.stringify(logEntry));
    if (this.logFile.length > this.maxLogSize) {
      this.logFile.shift();
    }
    
    console.log(`[IPC Request] ${request.channel} - ${request.id}`);
    return request;
  }

  afterResponse(response: IPCResponse): IPCResponse {
    const logEntry = {
      type: 'response',
      channel: response.channel,
      id: response.id,
      success: response.success,
      timestamp: new Date(response.timestamp).toISOString()
    };
    
    this.logFile.push(JSON.stringify(logEntry));
    console.log(`[IPC Response] ${response.channel} - ${response.success ? 'SUCCESS' : 'FAILED'}`);
    return response;
  }

  onError(error: Error, request: IPCRequest): void {
    console.error(`[IPC Error] ${request.channel}:`, error);
    const logEntry = {
      type: 'error',
      channel: request.channel,
      id: request.id,
      error: error.message,
      timestamp: new Date().toISOString()
    };
    this.logFile.push(JSON.stringify(logEntry));
  }

  getHistory(limit?: number): string[] {
    const count = limit || this.logFile.length;
    return this.logFile.slice(-count);
  }
}

export class ValidationMiddleware implements IPCMiddleware {
  name = 'validation';
  priority = 2;
  
  private validators: Map<string, (data: any) => boolean> = new Map();

  constructor() {
    this.registerValidators();
  }

  private registerValidators(): void {
    // File operations validators
    this.validators.set('file:read', (data) => {
      return typeof data?.path === 'string' && data.path.length > 0;
    });

    this.validators.set('file:write', (data) => {
      return typeof data?.path === 'string' && 
             typeof data?.content === 'string';
    });

    this.validators.set('file:delete', (data) => {
      return typeof data?.path === 'string' && data.path.length > 0;
    });

    // Scanner validator
    this.validators.set('scanner:scan', (data) => {
      return Array.isArray(data?.patterns) && 
             typeof data?.path === 'string';
    });

    // Deletion validator
    this.validators.set('deletion:delete', (data) => {
      return Array.isArray(data?.paths) && 
             typeof data?.options === 'object';
    });

    // Storage validators
    this.validators.set('storage:get', (data) => {
      return typeof data?.key === 'string';
    });

    this.validators.set('storage:set', (data) => {
      return typeof data?.key === 'string' && 
             data?.value !== undefined;
    });

    this.validators.set('storage:delete', (data) => {
      return typeof data?.key === 'string';
    });

    // Notification validator
    this.validators.set('notification:show', (data) => {
      return typeof data?.title === 'string' && 
             typeof data?.body === 'string';
    });
  }

  beforeRequest(request: IPCRequest): IPCRequest | null {
    const validator = this.validators.get(request.channel);
    
    if (validator && !validator(request.data)) {
      console.error(`Validation failed for channel: ${request.channel}`);
      return null;
    }
    
    return request;
  }
}

export class SanitizationMiddleware implements IPCMiddleware {
  name = 'sanitization';
  priority = 3;

  beforeRequest(request: IPCRequest): IPCRequest {
    request.data = this.sanitizeData(request.data);
    return request;
  }

  private sanitizeData(data: any): any {
    if (typeof data === 'string') {
      // Remove potential XSS vectors
      return data
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '')
        .replace(/eval\(/gi, 'eval_blocked(')
        .replace(/new\s+Function/gi, 'new_Function_blocked');
    }

    if (Array.isArray(data)) {
      return data.map(item => this.sanitizeData(item));
    }

    if (data && typeof data === 'object') {
      const sanitized: any = {};
      for (const key in data) {
        if (data.hasOwnProperty(key)) {
          // Sanitize key as well
          const sanitizedKey = this.sanitizeKey(key);
          sanitized[sanitizedKey] = this.sanitizeData(data[key]);
        }
      }
      return sanitized;
    }

    return data;
  }

  private sanitizeKey(key: string): string {
    // Remove dangerous characters from keys
    return key.replace(/[^\w\-\.]/g, '_');
  }
}

export class EncryptionMiddleware implements IPCMiddleware {
  name = 'encryption';
  priority = 4;
  
  private algorithm = 'aes-256-gcm';
  private key: Buffer;
  private enabled: boolean;

  constructor(secretKey?: string, enabled: boolean = false) {
    this.enabled = enabled;
    // Generate or use provided key
    this.key = secretKey 
      ? crypto.scryptSync(secretKey, 'salt', 32)
      : crypto.randomBytes(32);
  }

  beforeRequest(request: IPCRequest): IPCRequest {
    if (!this.enabled || !this.shouldEncrypt(request.channel)) {
      return request;
    }

    try {
      const encrypted = this.encrypt(JSON.stringify(request.data));
      request.data = { encrypted, isEncrypted: true };
    } catch (error) {
      console.error('Encryption failed:', error);
    }
    
    return request;
  }

  afterResponse(response: IPCResponse): IPCResponse {
    if (!this.enabled || !response.data?.isEncrypted) {
      return response;
    }

    try {
      const decrypted = this.decrypt(response.data.encrypted);
      response.data = JSON.parse(decrypted);
    } catch (error) {
      console.error('Decryption failed:', error);
      response.success = false;
      response.error = 'Decryption failed';
    }
    
    return response;
  }

  private shouldEncrypt(channel: string): boolean {
    // Encrypt sensitive channels
    const sensitiveChannels = [
      'storage:set',
      'storage:get',
      'file:write',
      'file:read'
    ];
    return sensitiveChannels.includes(channel);
  }

  private encrypt(text: string): any {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = (cipher as any).getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  private decrypt(data: any): string {
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      this.key,
      Buffer.from(data.iv, 'hex')
    );
    
    (decipher as any).setAuthTag(Buffer.from(data.authTag, 'hex'));
    
    let decrypted = decipher.update(data.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}

export class RateLimitMiddleware implements IPCMiddleware {
  name = 'rateLimit';
  priority = 5;
  
  private limits: Map<string, { count: number; resetTime: number }> = new Map();
  private config = {
    windowMs: 60000, // 1 minute
    maxRequests: 100
  };

  beforeRequest(request: IPCRequest): IPCRequest | null {
    const key = `${request.channel}:${request.origin || 'unknown'}`;
    const now = Date.now();
    
    let limit = this.limits.get(key);
    
    if (!limit || now > limit.resetTime) {
      limit = {
        count: 0,
        resetTime: now + this.config.windowMs
      };
      this.limits.set(key, limit);
    }
    
    if (limit.count >= this.config.maxRequests) {
      console.warn(`Rate limit exceeded for ${key}`);
      return null;
    }
    
    limit.count++;
    return request;
  }
}

export class AuthenticationMiddleware implements IPCMiddleware {
  name = 'authentication';
  priority = 0;
  
  private tokens: Map<string, { expires: number; permissions: string[] }> = new Map();
  private publicChannels = [
    'app:ready',
    'system:info',
    'window:minimize',
    'window:maximize',
    'window:close'
  ];

  generateToken(permissions: string[], expiresIn: number = 3600000): string {
    const token = crypto.randomBytes(32).toString('hex');
    this.tokens.set(token, {
      expires: Date.now() + expiresIn,
      permissions
    });
    return token;
  }

  beforeRequest(request: IPCRequest): IPCRequest | null {
    // Allow public channels
    if (this.publicChannels.includes(request.channel)) {
      return request;
    }

    // Check for authentication token
    const token = (request.data as any)?.authToken;
    if (!token) {
      console.error('No authentication token provided');
      return null;
    }

    const auth = this.tokens.get(token);
    if (!auth) {
      console.error('Invalid authentication token');
      return null;
    }

    if (Date.now() > auth.expires) {
      console.error('Authentication token expired');
      this.tokens.delete(token);
      return null;
    }

    // Check permissions
    if (!auth.permissions.includes('*') && !auth.permissions.includes(request.channel)) {
      console.error(`No permission for channel: ${request.channel}`);
      return null;
    }

    // Remove auth token from data
    delete (request.data as any).authToken;
    
    return request;
  }

  cleanupExpiredTokens(): void {
    const now = Date.now();
    for (const [token, auth] of this.tokens) {
      if (now > auth.expires) {
        this.tokens.delete(token);
      }
    }
  }
}