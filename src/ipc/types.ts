import { BrowserWindow } from 'electron';

export interface IPCChannel<T = any, R = any> {
  name: string;
  validator?: (data: T) => boolean;
  sanitizer?: (data: T) => T;
  handler?: (data: T, window?: BrowserWindow) => Promise<R> | R;
}

export interface IPCRequest<T = any> {
  id: string;
  channel: string;
  data: T;
  timestamp: number;
  origin?: string;
}

export interface IPCResponse<R = any> {
  id: string;
  channel: string;
  success: boolean;
  data?: R;
  error?: string;
  timestamp: number;
}

export interface IPCEvent<T = any> {
  channel: string;
  data: T;
  timestamp: number;
  broadcast?: boolean;
}

export interface IPCSubscription {
  id: string;
  channel: string;
  callback: (data: any) => void;
  filter?: (data: any) => boolean;
  once?: boolean;
}

export interface SecurityPolicy {
  allowedChannels: string[];
  blockedChannels: string[];
  rateLimits: Map<string, RateLimit>;
  maxPayloadSize: number;
  requireValidation: boolean;
  sanitizeData: boolean;
  logActivity: boolean;
  encryptData: boolean;
}

export interface RateLimit {
  maxRequests: number;
  windowMs: number;
  current: number;
  resetTime: number;
}

export interface IPCMetrics {
  totalRequests: number;
  totalResponses: number;
  totalEvents: number;
  errors: number;
  averageResponseTime: number;
  channelUsage: Map<string, number>;
  windowMetrics: Map<number, WindowMetrics>;
}

export interface WindowMetrics {
  windowId: number;
  requests: number;
  events: number;
  errors: number;
  lastActivity: Date;
}

export interface ChannelDefinition<Req = any, Res = any> {
  request: Req;
  response: Res;
}

export type ChannelMap = {
  'app:ready': ChannelDefinition<void, { version: string; platform: string }>;
  'file:read': ChannelDefinition<{ path: string }, { content: string }>;
  'file:write': ChannelDefinition<{ path: string; content: string }, { success: boolean }>;
  'file:delete': ChannelDefinition<{ path: string }, { success: boolean }>;
  'scanner:scan': ChannelDefinition<{ patterns: string[]; path: string }, { results: any[] }>;
  'deletion:delete': ChannelDefinition<{ paths: string[]; options: any }, { results: any }>;
  'window:minimize': ChannelDefinition<void, void>;
  'window:maximize': ChannelDefinition<void, void>;
  'window:close': ChannelDefinition<void, void>;
  'dialog:open': ChannelDefinition<{ options: any }, { paths: string[] }>;
  'dialog:save': ChannelDefinition<{ options: any }, { path: string }>;
  'notification:show': ChannelDefinition<{ title: string; body: string }, void>;
  'storage:get': ChannelDefinition<{ key: string }, any>;
  'storage:set': ChannelDefinition<{ key: string; value: any }, void>;
  'storage:delete': ChannelDefinition<{ key: string }, void>;
  'system:info': ChannelDefinition<void, SystemInfo>;
};

export interface SystemInfo {
  platform: string;
  arch: string;
  version: string;
  memory: {
    total: number;
    free: number;
    used: number;
  };
  cpu: {
    model: string;
    speed: number;
    cores: number;
  };
}

export interface PreloadAPI {
  invoke: <K extends keyof ChannelMap>(
    channel: K,
    data: ChannelMap[K]['request']
  ) => Promise<ChannelMap[K]['response']>;
  
  on: <K extends keyof ChannelMap>(
    channel: K,
    callback: (data: ChannelMap[K]['response']) => void
  ) => () => void;
  
  once: <K extends keyof ChannelMap>(
    channel: K,
    callback: (data: ChannelMap[K]['response']) => void
  ) => void;
  
  removeAllListeners: (channel?: keyof ChannelMap) => void;
}

export interface IPCLogger {
  logRequest: (request: IPCRequest) => void;
  logResponse: (response: IPCResponse) => void;
  logEvent: (event: IPCEvent) => void;
  logError: (error: Error, context?: any) => void;
  getHistory: (limit?: number) => any[];
}

export interface IPCMiddleware {
  name: string;
  priority: number;
  beforeRequest?: (request: IPCRequest) => IPCRequest | null;
  afterResponse?: (response: IPCResponse) => IPCResponse;
  onError?: (error: Error, request: IPCRequest) => void;
}

export type IPCHandler<T = any, R = any> = (
  event: Electron.IpcMainInvokeEvent,
  data: T
) => Promise<R> | R;

export type IPCListener<T = any> = (
  event: Electron.IpcMainEvent,
  data: T
) => void;

export interface SecureChannel {
  name: string;
  encrypted: boolean;
  authenticated: boolean;
  permissions: string[];
  validator: (data: any) => boolean;
  transformer?: (data: any) => any;
}