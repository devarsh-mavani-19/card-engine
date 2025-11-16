/**
 * Base event map that maps event names to their parameter types
 * Extend this to create type-safe event emitters
 */
export type EventMap = {
  [eventName: string]: unknown;
};

/**
 * Type for event callback functions
 */
type EventCallback<T = unknown> = (data: T) => void | Promise<void>;

/**
 * Simple event emitter for handling game events with type safety
 * Useful for syncing UI with game state changes
 *
 * @template TEvents - Event map that defines event names and their data types
 */
export class EventEmitter<TEvents extends EventMap = EventMap> {
  private events: Map<string, EventCallback[]>;

  constructor() {
    this.events = new Map();
  }

  /**
   * Registers an event listener
   * @param eventName The name of the event
   * @param callback The callback function to execute when the event is emitted
   */
  on<K extends keyof TEvents>(eventName: K, callback: EventCallback<TEvents[K]>): void {
    const event = eventName as string;
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(callback as EventCallback);
  }

  /**
   * Registers a one-time event listener that will be removed after being called once
   * @param eventName The name of the event
   * @param callback The callback function to execute when the event is emitted
   */
  once<K extends keyof TEvents>(eventName: K, callback: EventCallback<TEvents[K]>): void {
    const onceWrapper: EventCallback<TEvents[K]> = async (data: TEvents[K]) => {
      await callback(data);
      this.off(eventName, onceWrapper);
    };
    this.on(eventName, onceWrapper);
  }

  /**
   * Removes an event listener
   * @param eventName The name of the event
   * @param callback The callback function to remove
   */
  off<K extends keyof TEvents>(eventName: K, callback: EventCallback<TEvents[K]>): void {
    const event = eventName as string;
    const callbacks = this.events.get(event);
    if (!callbacks) return;

    const index = callbacks.indexOf(callback as EventCallback);
    if (index !== -1) {
      callbacks.splice(index, 1);
    }

    if (callbacks.length === 0) {
      this.events.delete(event);
    }
  }

  /**
   * Emits an event, calling all registered listeners
   * @param eventName The name of the event to emit
   * @param data Data to pass to the event listeners
   */
  async emit<K extends keyof TEvents>(eventName: K, data: TEvents[K]): Promise<void> {
    const event = eventName as string;
    const callbacks = this.events.get(event);
    if (!callbacks) return;

    // Create a copy to avoid issues if callbacks modify the listeners array
    const callbacksCopy = [...callbacks];
    for (const callback of callbacksCopy) {
      await callback(data);
    }
  }

  /**
   * Removes all listeners for a specific event, or all listeners if no event is specified
   * @param eventName Optional event name to clear listeners for
   */
  removeAllListeners<K extends keyof TEvents>(eventName?: K): void {
    if (eventName) {
      this.events.delete(eventName as string);
    } else {
      this.events.clear();
    }
  }

  /**
   * Returns the number of listeners for a specific event
   * @param eventName The name of the event
   */
  listenerCount<K extends keyof TEvents>(eventName: K): number {
    const callbacks = this.events.get(eventName as string);
    return callbacks ? callbacks.length : 0;
  }

  /**
   * Returns all event names that have listeners
   */
  eventNames(): (keyof TEvents)[] {
    return Array.from(this.events.keys()) as (keyof TEvents)[];
  }
}
