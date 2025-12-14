/**
 * CDL Image Upload Routes
 */

import type { Express, Request, Response } from "express";
import { isAuthenticated } from "./devAuth";
import { 
  setupCDLUploadMiddleware, 
  getImageUrl, 
  getImageUrls,
  deleteImage 
} from "./cdl-upload";
import path from "path";
import fs from "fs/promises";

export function registerCDLImageRoutes(app: Express) {
  const upload = setupCDLUploadMiddleware();

  /**
   * POST /api/cdl/upload/single
   * Upload a single image
   */
  app.post(
    "/api/cdl/upload/single",
    isAuthenticated,
    upload.single('image'),
    async (req: any, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: "No file uploaded" });
        }

        const imageUrl = getImageUrl(req.file.filename);

        res.json({
          success: true,
          imageUrl,
          filename: req.file.filename,
          size: req.file.size,
          mimetype: req.file.mimetype
        });

      } catch (error) {
        console.error("Error uploading image:", error);
        res.status(500).json({ error: "Failed to upload image" });
      }
    }
  );

  /**
   * POST /api/cdl/upload/multiple
   * Upload multiple images (max 10)
   */
  app.post(
    "/api/cdl/upload/multiple",
    isAuthenticated,
    upload.array('images', 10),
    async (req: any, res: Response) => {
      try {
        if (!req.files || req.files.length === 0) {
          return res.status(400).json({ error: "No files uploaded" });
        }

        const imageUrls = getImageUrls(req.files);

        res.json({
          success: true,
          imageUrls,
          count: req.files.length,
          files: req.files.map((file: Express.Multer.File) => ({
            url: getImageUrl(file.filename),
            filename: file.filename,
            size: file.size,
            mimetype: file.mimetype
          }))
        });

      } catch (error) {
        console.error("Error uploading images:", error);
        res.status(500).json({ error: "Failed to upload images" });
      }
    }
  );

  /**
   * DELETE /api/cdl/upload/:filename
   * Delete an uploaded image
   */
  app.delete("/api/cdl/upload/:filename", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { filename } = req.params;

      if (!filename) {
        return res.status(400).json({ error: "Filename is required" });
      }

      const deleted = await deleteImage(filename);

      if (deleted) {
        res.json({ success: true, message: "Image deleted successfully" });
      } else {
        res.status(404).json({ error: "Image not found or could not be deleted" });
      }

    } catch (error) {
      console.error("Error deleting image:", error);
      res.status(500).json({ error: "Failed to delete image" });
    }
  });

  /**
   * POST /api/cdl/upload/public
   * Public endpoint for customer image uploads (no auth required)
   * Used in public CDL wizard for custom cake/decoration images
   */
  app.post(
    "/api/cdl/upload/public",
    upload.array('images', 5), // Max 5 images for public uploads
    async (req: any, res: Response) => {
      try {
        if (!req.files || req.files.length === 0) {
          return res.status(400).json({ error: "No files uploaded" });
        }

        const imageUrls = getImageUrls(req.files);

        res.json({
          success: true,
          imageUrls,
          count: req.files.length
        });

      } catch (error) {
        console.error("Error uploading public images:", error);
        res.status(500).json({ error: "Failed to upload images" });
      }
    }
  );

  console.log("CDL image routes registered successfully");
}
