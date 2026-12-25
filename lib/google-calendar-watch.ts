import { google } from 'googleapis';
import { createHmac, randomUUID } from 'node:crypto';

export interface WatchResponse {
  id: string;
  resourceId: string;
  resourceUri: string;
  expiration: string;
}

/**
 * Google repeats this token in every webhook call, which proves that the call belongs to a watch we
 * registered. It is derived from the service account key, so there is no extra secret to configure.
 */
export function calendarWebhookToken(): string | undefined {
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  return key && createHmac('sha256', key).update('google-calendar-webhook').digest('hex');
}

export async function setupGoogleCalendarWatch(): Promise<WatchResponse | null> {
  try {
    const calendarId = process.env.GOOGLE_CALENDAR_ID;
    const webhookUrl = process.env.GOOGLE_WEBHOOK_URL || `${process.env.NEXT_PUBLIC_SITE_URL}/api/google-calendar-webhook`;

    if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || !calendarId) {
      console.error('Missing Google Service Account or Calendar ID environment variables.');
      return null;
    }

    const jwtClient = new google.auth.JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    });

    await jwtClient.authorize();

    const calendar = google.calendar({ version: 'v3', auth: jwtClient });

    const watchRequest = {
      id: randomUUID(),
      type: 'web_hook',
      address: webhookUrl,
      token: calendarWebhookToken(),
      params: {
        ttl: String(7 * 24 * 60 * 60), // a week, the longest Google allows. vercel.json renews it.
      },
    };

    const response = await calendar.events.watch({
      calendarId: calendarId,
      requestBody: watchRequest,
    });

    return {
      id: response.data.id!,
      resourceId: response.data.resourceId!,
      resourceUri: response.data.resourceUri!,
      expiration: response.data.expiration!,
    };
  } catch (error) {
    // The full error repeats the request, webhook token included.
    console.error('Error setting up Google Calendar watch:', error instanceof Error && 'code' in error ? error.code : 'unknown');
    return null;
  }
}

export async function stopGoogleCalendarWatch(channelId: string, resourceId: string): Promise<boolean> {
  try {
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY) {
      console.error('Missing Google Service Account environment variables.');
      return false;
    }

    const jwtClient = new google.auth.JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    });

    await jwtClient.authorize();

    const calendar = google.calendar({ version: 'v3', auth: jwtClient });

    await calendar.channels.stop({
      requestBody: {
        id: channelId,
        resourceId: resourceId,
      },
    });

    console.log('Google Calendar watch stopped successfully');
    return true;
  } catch (error) {
    // The full error repeats the request, webhook token included.
    console.error('Error stopping Google Calendar watch:', error instanceof Error && 'code' in error ? error.code : 'unknown');
    return false;
  }
}