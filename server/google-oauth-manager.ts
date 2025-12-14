/**
 * Google OAuth Manager
 * 
 * Manages Google OAuth2 tokens with automatic refresh functionality.
 * Provides authenticated OAuth2 clients for Google Calendar API access.
 */

import { google, Auth } from 'googleapis';
import { storage } from './storage';

/**
 * Token data structure
 */
export interface TokenData {
  access_token: string;
  refresh_token: string;
  expiry_date: number;
  token_type: string;
  scope?: string;
}

/**
 * OAuth Manager class for handling Google authentication
 */
class GoogleOAuthManager {
  private oauth2Client: Auth.OAuth2Client | null = null;
  private lastTokenCheck: number = 0;
  private readonly TOKEN_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes

  /**
   * Create OAuth2 client with envi
ronment credentials
   */
  private createOAuth2Client(): Auth.OAuth2Client {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error(
        'Missing Google OAuth2 environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI'
      );
    }

    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  }

  /**
   * Get authenticated OAuth2 client with valid tokens
   * Automatically refreshes tokens if expired
   * @returns Authenticated OAuth2 client or null if no tokens available
   */
  async getAuthenticatedClient(): Promise<Auth.OAuth2Client | null> {
    try {
      // Create OAuth2 client if not exists
      if (!this.oauth2Client) {
        this.oauth2Client = this.createOAuth2Client();
      }

      // Get stored tokens
      const tokens = await storage.getGoogleToken();
      if (!tokens || !tokens.access_token) {
        console.log('No Google tokens found in storage');
        return null;
      }

      // Set credentials
      this.oauth2Client.setCredentials({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date,
        token_type: tokens.token_type || 'Bearer',
        scope: tokens.scope,
      });

      // Check if token needs refresh (only check every 5 minutes to avoid excessive checks)
      const now = Date.now();
      if (now - this.lastTokenCheck > this.TOKEN_CHECK_INTERVAL) {
        await this.refreshTokenIfNeeded();
        this.lastTokenCheck = now;
      }

      // Set up automatic token refresh handler
      this.oauth2Client.on('tokens', async (newTokens) => {
        try {
          await this.storeTokens({
            access_token: newTokens.access_token || tokens.access_token,
            refresh_token: newTokens.refresh_token || tokens.refresh_token,
            expiry_date: newTokens.expiry_date || tokens.expiry_date || 0,
            token_type: newTokens.token_type || tokens.token_type || 'Bearer',
            scope: newTokens.scope || tokens.scope,
          });
          console.log('Google tokens automatically refreshed and saved');
        } catch (error) {
          console.error('Failed to save refreshed Google tokens:', error);
        }
      });

      return this.oauth2Client;
    } catch (error) {
      console.error('Failed to get authenticated OAuth2 client:', error);
      return null;
    }
  }

  /**
   * Check if token is expired and refresh if needed
   */
  async refreshTokenIfNeeded(): Promise<void> {
    try {
      if (!this.oauth2Client) {
        return;
      }

      const tokens = await storage.getGoogleToken();
      if (!tokens || !tokens.expiry_date) {
        return;
      }

      // Check if token expires in the next 5 minutes
      const expiryBuffer = 5 * 60 * 1000; // 5 minutes
      const now = Date.now();
      const isExpiringSoon = tokens.expiry_date - now < expiryBuffer;

      if (isExpiringSoon) {
        console.log('Google token expiring soon, refreshing...');
        
        if (!tokens.refresh_token) {
          console.error('No refresh token available, cannot refresh');
          return;
        }

        // Refresh the token
        const { credentials } = await this.oauth2Client.refreshAccessToken();
        
        // Store new tokens
        await this.storeTokens({
          access_token: credentials.access_token || tokens.access_token,
          refresh_token: credentials.refresh_token || tokens.refresh_token,
          expiry_date: credentials.expiry_date || tokens.expiry_date || 0,
          token_type: credentials.token_type || tokens.token_type || 'Bearer',
          scope: credentials.scope || tokens.scope,
        });

        console.log('Google token refreshed successfully');
      }
    } catch (error) {
      console.error('Failed to refresh Google token:', error);
      throw error;
    }
  }

  /**
   * Store tokens in database
   * @param tokens Token data to store
   */
  async storeTokens(tokens: TokenData): Promise<void> {
    try {
      await storage.setGoogleToken({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date,
        token_type: tokens.token_type,
        scope: tokens.scope,
      });

      console.log('Google tokens stored successfully');
    } catch (error) {
      console.error('Failed to store Google tokens:', error);
      throw error;
    }
  }

  /**
   * Exchange authorization code for tokens
   * @param code Authorization code from OAuth callback
   * @returns Token data
   */
  async exchangeCodeForTokens(code: string): Promise<TokenData> {
    try {
      const oauth2Client = this.createOAuth2Client();
      const { tokens } = await oauth2Client.getToken(code);

      const tokenData: TokenData = {
        access_token: tokens.access_token || '',
        refresh_token: tokens.refresh_token || '',
        expiry_date: tokens.expiry_date || 0,
        token_type: tokens.token_type || 'Bearer',
        scope: tokens.scope,
      };

      // Store tokens
      await this.storeTokens(tokenData);

      console.log('Authorization code exchanged for tokens successfully');
      return tokenData;
    } catch (error) {
      console.error('Failed to exchange authorization code for tokens:', error);
      throw error;
    }
  }

  /**
   * Generate OAuth2 authorization URL
   * @param scopes Array of required scopes
   * @returns Authorization URL
   */
  getAuthUrl(scopes: string[] = ['https://www.googleapis.com/auth/calendar.readonly']): string {
    const oauth2Client = this.createOAuth2Client();

    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent', // Force consent to get refresh token
    });
  }

  /**
   * Check if valid tokens exist
   * @returns True if valid tokens are available
   */
  async hasValidTokens(): Promise<boolean> {
    try {
      const tokens = await storage.getGoogleToken();
      if (!tokens || !tokens.access_token || !tokens.refresh_token) {
        return false;
      }

      // Check if token is expired
      if (tokens.expiry_date) {
        const now = Date.now();
        const isExpired = tokens.expiry_date <= now;
        
        if (isExpired && tokens.refresh_token) {
          // Try to refresh
          try {
            await this.refreshTokenIfNeeded();
            return true;
          } catch (error) {
            console.error('Failed to refresh expired token:', error);
            return false;
          }
        }
        
        return !isExpired;
      }

      return true;
    } catch (error) {
      console.error('Error checking token validity:', error);
      return false;
    }
  }

  /**
   * Clear stored tokens
   */
  async clearTokens(): Promise<void> {
    try {
      // Clear from database
      await storage.setGoogleToken({
        access_token: undefined,
        refresh_token: undefined,
        expiry_date: undefined,
        token_type: 'Bearer',
        scope: undefined,
      });

      // Clear from memory
      this.oauth2Client = null;
      this.lastTokenCheck = 0;

      console.log('Google tokens cleared');
    } catch (error) {
      console.error('Failed to clear Google tokens:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const oauthManager = new GoogleOAuthManager();

// Export helper functions for backward compatibility
export async function getAuthenticatedClient(): Promise<Auth.OAuth2Client | null> {
  return oauthManager.getAuthenticatedClient();
}

export async function exchangeCodeForTokens(code: string): Promise<TokenData> {
  return oauthManager.exchangeCodeForTokens(code);
}

export function getAuthUrl(scopes?: string[]): string {
  return oauthManager.getAuthUrl(scopes);
}

export async function hasValidTokens(): Promise<boolean> {
  return oauthManager.hasValidTokens();
}
