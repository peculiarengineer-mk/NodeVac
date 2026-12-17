export { IPCManager } from './IPCManager';
export { IPCEventEmitter, TypedEventEmitter, EventAggregator } from './EventEmitter';
export {
  LoggingMiddleware,
  ValidationMiddleware,
  SanitizationMiddleware,
  EncryptionMiddleware,
  RateLimitMiddleware,
  AuthenticationMiddleware
} from './SecurityMiddleware';
export * from './types';