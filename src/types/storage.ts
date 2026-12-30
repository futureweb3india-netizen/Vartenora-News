/**
 * Storage Models and Upload Type Definitions
 * Phase 3.6 — Firebase Storage Foundation
 */

export type MediaCategory = 'news' | 'gallery' | 'profiles' | 'thumbnails' | 'other';

export interface MediaUploadResult {
  url: string;
  path: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedAt?: string;
  category?: MediaCategory;
}

export interface UploadOptions {
  category?: MediaCategory;
  customFileName?: string;
  maxSizeBytes?: number;
  allowedMimeTypes?: string[];
  metadata?: Record<string, string>;
}

export type UploadProgressCallback = (
  progressPercent: number,
  bytesTransferred: number,
  totalBytes: number
) => void;

export interface UploadTaskHandle {
  promise: Promise<MediaUploadResult>;
  cancel: () => void;
}

export interface FileValidationOptions {
  maxSizeBytes?: number;
  allowedMimeTypes?: string[];
  allowedExtensions?: string[];
}

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
}
