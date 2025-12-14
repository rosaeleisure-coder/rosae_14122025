/**
 * CDL Image Upload Utility
 * Handles multer configuration, image validation, compression, and file management
 */

import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { Request } from 'express';

// Note: sharp library needs to be installed: npm install sharp
// import sharp from 'sharp';

const CDL_UPLOAD_PATH = process.env.CDL_UPLOAD_PATH || './uploads/cdl';

// Allowed image mime types
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

/**
 * Ensure upload directory exists
 */
async function ensureUploadDir() {
  try {
    await fs.access(CDL_UPLOAD_PATH);
  } catch {
    await fs.mkdir(CDL_UPLOAD_PATH, { recursive: true });
  }
}

/**
 * Configure multer storage
 */
const storage = multer.diskStorage({
  destination: async (req: Request, file: Express.Multer.File, cb) => {
    await ensureUploadDir();
    cb(null, CDL_UPLOAD_PATH);
  },
  filename: (req: Request, file: Express.Multer.File, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `cdl-${uniqueSuffix}${ext}`);
  }
});

/**
 * File filter for image validation
 */
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`));
  }
};

/**
 * Setup CDL upload middleware
 * @returns Configured multer middleware
 */
export function setupCDLUploadMiddleware() {
  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: 10 // Max 10 files per request
    }
  });
}

/**
 * Compress and resize image using sharp
 * NOTE: Requires sharp library to be installed: npm install sharp
 * 
 * @param filePath - Absolute path to the image file
 * @param maxWidth - Maximum width for resized image (default: 800)
 * @returns Promise resolving to compressed file path
 */
export async function compressImage(filePath: string, maxWidth: number = 800): Promise<string> {
  try {
    // Dynamic import of sharp (requires installation)
    const sharp = await import('sharp').catch(() => {
      console.warn('Sharp library not installed. Skipping image compression.');
      return null;
    });

    if (!sharp) {
      return filePath; // Return original if sharp not available
    }

    const parsedPath = path.parse(filePath);
    const outputPath = path.join(parsedPath.dir, `${parsedPath.name}-compressed${parsedPath.ext}`);

    await sharp.default(filePath)
      .resize(maxWidth, null, {
        withoutEnlargement: true,
        fit: 'inside'
      })
      .jpeg({ quality: 85 })
      .webp({ quality: 85 })
      .toFile(outputPath);

    // Delete original uncompressed file
    await fs.unlink(filePath);

    return outputPath;
  } catch (error) {
    console.error('Error compressing image:', error);
    return filePath; // Return original path if compression fails
  }
}

/**
 * Delete image from disk
 * @param imageUrl - URL or filename of the image
 * @returns Promise resolving to true if deleted successfully
 */
export async function deleteImage(imageUrl: string): Promise<boolean> {
  try {
    // Extract filename from URL if needed
    const filename = imageUrl.includes('/') ? path.basename(imageUrl) : imageUrl;
    const filePath = path.join(CDL_UPLOAD_PATH, filename);

    // Check if file exists
    await fs.access(filePath);
    
    // Delete file
    await fs.unlink(filePath);
    
    return true;
  } catch (error) {
    console.error('Error deleting image:', error);
    return false;
  }
}

/**
 * Generate image URL from filename
 * @param filename - Name of the uploaded file
 * @returns Full URL to access the image
 */
export function getImageUrl(filename: string): string {
  const baseUrl = process.env.PUBLIC_BASE_URL || 'http://localhost:5000';
  return `${baseUrl}/uploads/cdl/${filename}`;
}

/**
 * Get all image URLs from array of files
 * @param files - Array of uploaded files
 * @returns Array of image URLs
 */
export function getImageUrls(files: Express.Multer.File[]): string[] {
  return files.map(file => getImageUrl(file.filename));
}

/**
 * Validate image dimensions (requires sharp)
 * @param filePath - Path to image file
 * @param maxWidth - Maximum allowed width
 * @param maxHeight - Maximum allowed height
 * @returns Promise resolving to validation result
 */
export async function validateImageDimensions(
  filePath: string, 
  maxWidth: number = 2000, 
  maxHeight: number = 2000
): Promise<{ valid: boolean; width?: number; height?: number; error?: string }> {
  try {
    const sharp = await import('sharp').catch(() => null);
    
    if (!sharp) {
      return { valid: true }; // Skip validation if sharp not available
    }

    const metadata = await sharp.default(filePath).metadata();
    const width = metadata.width || 0;
    const height = metadata.height || 0;

    if (width > maxWidth || height > maxHeight) {
      return {
        valid: false,
        width,
        height,
        error: `Image dimensions ${width}x${height} exceed maximum ${maxWidth}x${maxHeight}`
      };
    }

    return { valid: true, width, height };
  } catch (error) {
    console.error('Error validating image dimensions:', error);
    return { valid: true }; // Pass validation on error
  }
}
