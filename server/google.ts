import { google, Auth, calendar_v3 } from 'googleapis';
import { oauthManager } from './google-oauth-manager';

/**
 * Build a Google OAuth2 client using environment variables
 * @deprecated Use oauthManager.getAuthenticatedClient() instead
 */
export function createOAuth2Client(): Auth.OAuth2Client {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('Missing Google OAuth2 environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI');
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Build an authenticated Google Calendar client using stored tokens
 * Uses OAuth manager for automatic token refresh
 * @returns Calendar client or null if no valid tokens available
 */
export async function getCalendarClient(): Promise<calendar_v3.Calendar | null> {
  try {
    // Use OAuth manager to get authenticated client
    const oauth2Client = await oauthManager.getAuthenticatedClient();
    
    if (!oauth2Client) {
      console.log('No authenticated OAuth2 client available');
      return null;
    }

    // Create and return the Calendar client
    return google.calendar({ version: 'v3', auth: oauth2Client });
  } catch (error) {
    console.error('Failed to create Google Calendar client:', error);
    return null;
  }
}

/**
 * Exchange authorization code for tokens and store them
 * Uses OAuth manager for token management
 * @param code Authorization code from OAuth callback
 * @returns Token information
 */
export async function exchangeCodeForTokens(code: string) {
  try {
    const tokenData = await oauthManager.exchangeCodeForTokens(code);
    console.log('Google OAuth tokens obtained and stored successfully');
    return tokenData;
  } catch (error) {
    console.error('Failed to exchange authorization code for tokens:', error);
    throw error;
  }
}

/**
 * Generate OAuth2 authorization URL
 * Uses OAuth manager for URL generation
 * @param scopes Array of required scopes
 * @returns Authorization URL
 */
export function getAuthUrl(scopes: string[] = ['https://www.googleapis.com/auth/calendar.readonly']): string {
  return oauthManager.getAuthUrl(scopes);
}
