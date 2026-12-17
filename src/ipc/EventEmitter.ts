import { IPCEvent, IPCSubscription } from './types';
import { v4 as uuidv4 } from 'uuid';

export class IPCEventEmitter {
  private subscriptions: Map<string, Set<IPCSubscription>>;
  private eventHistory: IPCEvent[];
  private maxHistorySize: number = 100;

  constructor() {
    this.subscriptions = new Map();
    this.eventHistory = [];
  }

  subscribe(
    channel: string,
    callback: (data: any) => void,
    options?: {
      filter?: (data: any) => boolean;
      once?: boolean;
    }
  ): string {
    const subscriptionId = uuidv4();
    
    const subscription: IPCSubscription = {
      id: subscriptionId,
      channel,
      callback,
      filter: options?.filter,
      once: options?.once || false
    };

    if (!this.subscriptions.has(channel)) {
      this.subscriptions.set(channel, new Set());
    }

    this.subscriptions.get(channel)!.add(subscription);

    return subscriptionId;
  }

  unsubscribe(subscriptionId: string): boolean {
    for (const [channel, subs] of this.subscriptions) {
      for (const sub of subs) {
        if (sub.id === subscriptionId) {
          subs.delete(sub);
          if (subs.size === 0) {
            this.subscriptions.delete(channel);
          }
          return true;
        }
      }
    }
    return false;
  }

  unsubscribeChannel(channel: string): void {
    this.subscriptions.delete(channel);
  }

  emit(event: IPCEvent): void {
    // Add to history
    this.eventHistory.push(event);
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }

    // Get subscriptions for this channel
    const channelSubs = this.subscriptions.get(event.channel);
    if (!channelSubs || channelSubs.size === 0) {
      // Also check for wildcard subscriptions
      const wildcardSubs = this.subscriptions.get('*');
      if (wildcardSubs) {
        this.notifySubscribers(wildcardSubs, event);
      }
      return;
    }

    this.notifySubscribers(channelSubs, event);
  }

  private notifySubscribers(subscriptions: Set<IPCSubscription>, event: IPCEvent): void {
    const toRemove: IPCSubscription[] = [];

    for (const subscription of subscriptions) {
      // Apply filter if present
      if (subscription.filter && !subscription.filter(event.data)) {
        continue;
      }

      try {
        subscription.callback(event.data);
      } catch (error) {
        console.error(`Error in subscription callback for ${event.channel}:`, error);
      }

      // Remove one-time subscriptions
      if (subscription.once) {
        toRemove.push(subscription);
      }
    }

    // Clean up one-time subscriptions
    for (const sub of toRemove) {
      subscriptions.delete(sub);
    }
  }

  getHistory(channel?: string, limit?: number): IPCEvent[] {
    let history = channel 
      ? this.eventHistory.filter(e => e.channel === channel)
      : this.eventHistory;

    if (limit) {
      history = history.slice(-limit);
    }

    return history;
  }

  clearHistory(): void {
    this.eventHistory = [];
  }

  getSubscriptionCount(channel?: string): number {
    if (channel) {
      return this.subscriptions.get(channel)?.size || 0;
    }

    let total = 0;
    for (const subs of this.subscriptions.values()) {
      total += subs.size;
    }
    return total;
  }

  getChannels(): string[] {
    return Array.from(this.subscriptions.keys());
  }
}

export class TypedEventEmitter<EventMap extends Record<string, any>> {
  private emitter: IPCEventEmitter;

  constructor() {
    this.emitter = new IPCEventEmitter();
  }

  on<K extends keyof EventMap>(
    channel: K,
    callback: (data: EventMap[K]) => void
  ): () => void {
    const id = this.emitter.subscribe(channel as string, callback);
    return () => this.emitter.unsubscribe(id);
  }

  once<K extends keyof EventMap>(
    channel: K,
    callback: (data: EventMap[K]) => void
  ): void {
    this.emitter.subscribe(channel as string, callback, { once: true });
  }

  emit<K extends keyof EventMap>(channel: K, data: EventMap[K]): void {
    const event: IPCEvent = {
      channel: channel as string,
      data,
      timestamp: Date.now()
    };
    this.emitter.emit(event);
  }

  off(channel: keyof EventMap): void {
    this.emitter.unsubscribeChannel(channel as string);
  }

  removeAllListeners(): void {
    for (const channel of this.emitter.getChannels()) {
      this.emitter.unsubscribeChannel(channel);
    }
  }
}

// Event aggregator for complex event patterns
export class EventAggregator {
  private emitter: IPCEventEmitter;
  private patterns: Map<string, {
    events: string[];
    callback: (results: Map<string, any>) => void;
    timeout: number;
    results: Map<string, any>;
    timer?: NodeJS.Timeout;
  }>;

  constructor(emitter: IPCEventEmitter) {
    this.emitter = emitter;
    this.patterns = new Map();
  }

  waitForAll(
    events: string[],
    callback: (results: Map<string, any>) => void,
    timeout: number = 5000
  ): string {
    const patternId = uuidv4();
    
    const pattern = {
      events: [...events],
      callback,
      timeout,
      results: new Map<string, any>()
    };

    this.patterns.set(patternId, pattern);

    // Subscribe to each event
    for (const event of events) {
      this.emitter.subscribe(event, (data) => {
        this.handleEvent(patternId, event, data);
      }, { once: true });
    }

    // Set timeout
    pattern.timer = setTimeout(() => {
      this.cancelPattern(patternId);
    }, timeout);

    return patternId;
  }

  waitForAny(
    events: string[],
    callback: (event: string, data: any) => void,
    timeout: number = 5000
  ): string {
    const patternId = uuidv4();
    
    const subscriptions: string[] = [];

    for (const event of events) {
      const subId = this.emitter.subscribe(event, (data) => {
        // Cancel all other subscriptions
        for (const id of subscriptions) {
          this.emitter.unsubscribe(id);
        }
        
        callback(event, data);
      }, { once: true });
      
      subscriptions.push(subId);
    }

    // Set timeout
    setTimeout(() => {
      for (const id of subscriptions) {
        this.emitter.unsubscribe(id);
      }
    }, timeout);

    return patternId;
  }

  private handleEvent(patternId: string, event: string, data: any): void {
    const pattern = this.patterns.get(patternId);
    if (!pattern) return;

    pattern.results.set(event, data);

    // Check if all events received
    if (pattern.results.size === pattern.events.length) {
      if (pattern.timer) {
        clearTimeout(pattern.timer);
      }
      
      pattern.callback(pattern.results);
      this.patterns.delete(patternId);
    }
  }

  private cancelPattern(patternId: string): void {
    const pattern = this.patterns.get(patternId);
    if (!pattern) return;

    pattern.callback(pattern.results);
    this.patterns.delete(patternId);
  }

  cancelAll(): void {
    for (const [id, pattern] of this.patterns) {
      if (pattern.timer) {
        clearTimeout(pattern.timer);
      }
    }
    this.patterns.clear();
  }
}