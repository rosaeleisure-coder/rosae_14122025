import { storage } from './storage';

/**
 * Initialize Google tokens from environment variables if they exist
 * This should be called once during app startup
 */
export async function initializeGoogleTokens() {
  try {
    // Check if we already have tokens stored
    const existingTokens = await storage.getGoogleToken();
    if (existingTokens && existingTokens.access_token) {
      console.log('Google tokens already exist in storage');
      return;
    }

    // Check if we have tokens in environment variables
    const accessToken = process.env.GOOGLE_ACCESS_TOKEN;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    const expiryDate = process.env.GOOGLE_TOKEN_EXPIRY_DATE;
    const tokenType = process.env.GOOGLE_TOKEN_TYPE;

    if (accessToken && refreshToken) {
      console.log('Initializing Google tokens from environment variables');
      
      await storage.setGoogleToken({
        access_token: accessToken,
        refresh_token: refreshToken,
        expiry_date: expiryDate && !isNaN(Number(expiryDate)) ? Number(expiryDate) : null,
        token_type: tokenType || 'Bearer'
      });
      
      console.log('Google tokens initialized successfully from environment');
    } else {
      console.log('No Google tokens found in environment variables');
    }
  } catch (error) {
    console.error('Error initializing Google tokens:', error);
  }
}
