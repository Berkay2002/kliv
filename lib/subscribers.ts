import { createClient } from 'redis';
import { calendar_v3 } from 'googleapis';

const client = createClient({
  url: process.env.REDIS_URL,
  // One attempt per request. The next request tries again.
  socket: { connectTimeout: 3000, reconnectStrategy: false },
  disableOfflineQueue: true,
});

client.on('error', err => console.error('Redis client error:', err instanceof Error ? err.name : 'unknown'));

/** Redis can accept a connection and then never answer, so each piece of work has a hard limit. */
const REDIS_DEADLINE_MS = 4000;

let connecting: Promise<unknown> | null = null;

/** Throws when Redis is not configured or does not answer in time. Callers turn that into a clear message. */
async function withRedis<T>(work: (redis: typeof client) => Promise<T>): Promise<T> {
  if (!process.env.REDIS_URL) throw new Error('REDIS_URL is not configured');

  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      connecting = null;
      if (client.isOpen) client.destroy();
      reject(new Error('Redis did not answer in time'));
    }, REDIS_DEADLINE_MS);
  });
  const run = async () => {
    if (!client.isReady) {
      connecting ??= client.connect().finally(() => { connecting = null; });
      await connecting;
    }
    return work(client);
  };

  try {
    return await Promise.race([run(), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

const SUBSCRIBERS_KEY = 'email_subscribers';
const PENDING_EVENTS_KEY = 'pending_events';

/** True when the address was added, false when it was already there. */
export async function addSubscriber(email: string): Promise<boolean> {
  return withRedis(async redis => (await redis.sAdd(SUBSCRIBERS_KEY, email)) > 0);
}

/** True when the address was removed, false when it was not there. */
export async function removeSubscriber(email: string): Promise<boolean> {
  return withRedis(async redis => (await redis.sRem(SUBSCRIBERS_KEY, email)) > 0);
}

export async function getSubscribers(): Promise<string[]> {
  return withRedis(redis => redis.sMembers(SUBSCRIBERS_KEY));
}

// Event storage functions
export interface PendingEvent {
  id: string;
  event: calendar_v3.Schema$Event;
  dateAdded: string;
  status: 'pending' | 'approved' | 'rejected';
}

export async function storePendingEvent(event: calendar_v3.Schema$Event): Promise<boolean> {
  try {
    const pendingEvent: PendingEvent = {
      id: event.id || '',
      event: event,
      dateAdded: new Date().toISOString(),
      status: 'pending'
    };
    
    // hSet answers 0 when the event already waited. Two watches overlap, and the administrator wants one mail.
    const added = await withRedis(redis => redis.hSet(PENDING_EVENTS_KEY, event.id || '', JSON.stringify(pendingEvent)));
    console.log(`Pending event stored: ${event.summary} (${event.id})`);
    return added > 0;
  } catch (error) {
    console.error('Error storing pending event:', error);
    return false;
  }
}

export async function getPendingEvents(): Promise<PendingEvent[]> {
  try {
    const eventData = await withRedis(redis => redis.hGetAll(PENDING_EVENTS_KEY));
    const events: PendingEvent[] = [];
    
    for (const [key, value] of Object.entries(eventData)) {
      try {
        const event = JSON.parse(value) as PendingEvent;
        if (event.status === 'pending') {
          events.push(event);
        }
      } catch (parseError) {
        console.error(`Error parsing event ${key}:`, parseError);
      }
    }
    
    // Sort by date added, newest first
    return events.sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());
  } catch (error) {
    console.error('Error getting pending events:', error);
    return [];
  }
}

export async function approvePendingEvent(eventId: string): Promise<boolean> {
  try {
    const eventData = await withRedis(redis => redis.hGet(PENDING_EVENTS_KEY, eventId));
    if (!eventData) {
      console.error(`Event not found: ${eventId}`);
      return false;
    }
    
    const event = JSON.parse(eventData) as PendingEvent;
    event.status = 'approved';
    
    await withRedis(redis => redis.hSet(PENDING_EVENTS_KEY, eventId, JSON.stringify(event)));
    console.log(`Event approved: ${eventId}`);
    return true;
  } catch (error) {
    console.error('Error approving event:', error);
    return false;
  }
}

export async function deletePendingEvent(eventId: string): Promise<boolean> {
  try {
    await withRedis(redis => redis.hDel(PENDING_EVENTS_KEY, eventId));
    console.log(`Pending event deleted: ${eventId}`);
    return true;
  } catch (error) {
    console.error('Error deleting pending event:', error);
    return false;
  }
}

// Helper functions for existing events (Google Calendar operations)
export async function getExistingEvents(): Promise<calendar_v3.Schema$Event[]> {
  // This would typically use Google Calendar API directly
  // For now, return empty array - this is used by the API endpoints
  // Implementation would go here if needed by API endpoints
  return [];
}

export function formatEventForDisplay(event: calendar_v3.Schema$Event): {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  location: string;
  description: string;
  formattedTime: string;
} {
  const start = event.start?.dateTime || event.start?.date || '';
  const end = event.end?.dateTime || event.end?.date || '';
  
  const startDate = start ? new Date(start) : null;
  const endDate = end ? new Date(end) : null;
  
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: event.start?.dateTime ? 'numeric' : undefined,
    minute: event.start?.dateTime ? 'numeric' : undefined,
    timeZone: 'Europe/Stockholm'
  };
  
  let formattedTime = startDate ? startDate.toLocaleDateString('sv-SE', options) : 'Okänd tid';
  
  if (endDate && event.end?.dateTime) {
    const endTimeOptions: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: 'numeric',
      timeZone: 'Europe/Stockholm'
    };
    formattedTime += ` - ${endDate.toLocaleTimeString('sv-SE', endTimeOptions)}`;
  }
  
  return {
    id: event.id || '',
    title: event.summary || '',
    startDate: start.split('T')[0] || '',
    endDate: end.split('T')[0] || '',
    location: event.location || '',
    description: event.description || '',
    formattedTime
  };
} 