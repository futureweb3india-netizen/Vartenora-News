/**
 * Firebase Storage Service for Media Management
 * Phase 3.6 — Firebase Storage Foundation
 *
 * Provides reusable upload utilities for:
 * - Featured images
 * - News images
 * - Photo gallery images
 * - Profile pictures
 * - Video thumbnails
 * - Other approved media
 */

import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  UploadTask,
  UploadMetadata,
} from 'firebase/storage';
import { storage, isFirebaseConfigured, auth } from '../config/firebase';
import {
  MediaCategory,
  MediaUploadResult,
  UploadOptions,
  UploadProgressCallback,
  UploadTaskHandle,
  FileValidationOptions,
  FileValidationResult,
} from '../types/storage';

export * from '../types/storage';

// Default maximum file size: 10 MB
export const DEFAULT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

// Safe permitted image MIME types
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

// Permitted safe extensions
export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

// Prohibited dangerous / executable extensions
const DANGEROUS_EXTENSIONS = [
  '.exe',
  '.sh',
  '.bat',
  '.cmd',
  '.js',
  '.mjs',
  '.cjs',
  '.html',
  '.htm',
  '.php',
  '.vbs',
  '.jar',
  '.scr',
  '.msi',
  '.app',
  '.deb',
  '.rpm',
  '.apk',
  '.wasm',
];

// Recommended Storage folder mapping
export const STORAGE_FOLDERS: Record<MediaCategory, string> = {
  news: 'media/news',
  gallery: 'media/gallery',
  profiles: 'media/profiles',
  thumbnails: 'media/thumbnails',
  other: 'media/other',
};

/**
 * Validates a media file for MIME type, file size, and extension security.
 */
export const validateMediaFile = (
  file: File,
  options: FileValidationOptions = {}
): FileValidationResult => {
  const maxSize = options.maxSizeBytes || DEFAULT_MAX_FILE_SIZE_BYTES;
  const allowedMimes = options.allowedMimeTypes || ALLOWED_IMAGE_MIME_TYPES;
  const allowedExts = options.allowedExtensions || ALLOWED_IMAGE_EXTENSIONS;

  if (!file) {
    return { isValid: false, error: 'कोई फ़ाइल प्रदान नहीं की गई है (No file provided).' };
  }

  // 1. Check if file is empty
  if (file.size === 0) {
    return { isValid: false, error: 'फ़ाइल रिक्त है (File is empty).' };
  }

  // 2. Check maximum size limit
  if (file.size > maxSize) {
    const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(1);
    const actualSizeMB = (file.size / (1024 * 1024)).toFixed(2);
    return {
      isValid: false,
      error: `फ़ाइल का आकार सीमा से अधिक है (${actualSizeMB} MB)। अधिकतम अनुमत आकार ${maxSizeMB} MB है।`,
    };
  }

  const fileNameLower = file.name.toLowerCase();

  // 3. Reject executable or dangerous file extensions
  for (const dangerousExt of DANGEROUS_EXTENSIONS) {
    if (fileNameLower.endsWith(dangerousExt)) {
      return {
        isValid: false,
        error: `अमान्य या असुरक्षित फ़ाइल प्रारूप (${dangerousExt})। केवल स्वीकृत छवियां ही अनुमत हैं।`,
      };
    }
  }

  // 4. Validate MIME type
  const isMimeAllowed = allowedMimes.some(
    (mime) => mime.toLowerCase() === file.type.toLowerCase()
  );
  if (!isMimeAllowed) {
    return {
      isValid: false,
      error: `अमान्य फ़ाइल प्रकार (${file.type || 'अज्ञात'})। केवल JPEG, PNG, और WebP छवियां अनुमत हैं।`,
    };
  }

  // 5. Validate file extension matches safe list
  const hasAllowedExt = allowedExts.some((ext) => fileNameLower.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      isValid: false,
      error: `अमान्य फ़ाइल एक्सटेंशन। केवल ${allowedExts.join(', ')} प्रारूप अनुमत हैं।`,
    };
  }

  return { isValid: true };
};

/**
 * Generates a unique, sanitized file name with collision prevention.
 */
export const generateUniqueFileName = (originalName: string): string => {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);

  // Extract extension
  const lastDotIndex = originalName.lastIndexOf('.');
  const ext = lastDotIndex !== -1 ? originalName.substring(lastDotIndex).toLowerCase() : '.jpg';
  const nameWithoutExt = lastDotIndex !== -1 ? originalName.substring(0, lastDotIndex) : originalName;

  // Sanitize the base name (remove special characters and spaces)
  const sanitizedBase = nameWithoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .substring(0, 40)
    .replace(/^_+|_+$/g, '');

  const safeBase = sanitizedBase || 'media';
  return `${timestamp}_${randomSuffix}_${safeBase}${ext}`;
};

/**
 * Simulates a local development upload when Firebase credentials are not yet bound.
 * Converts file into a data URL or blob URL for testing previews.
 */
const simulateLocalUpload = (
  file: File | Blob,
  fileName: string,
  category: MediaCategory,
  onProgress?: UploadProgressCallback
): UploadTaskHandle => {
  let isCancelled = false;
  let timeoutId: any = null;

  const promise = new Promise<MediaUploadResult>((resolve, reject) => {
    let progress = 0;
    const totalBytes = file.size;

    const intervalId = setInterval(() => {
      if (isCancelled) {
        clearInterval(intervalId);
        reject(new Error('Upload was cancelled by user.'));
        return;
      }

      progress += 25;
      const transferred = Math.min(Math.round((progress / 100) * totalBytes), totalBytes);
      if (onProgress) {
        onProgress(Math.min(progress, 100), transferred, totalBytes);
      }

      if (progress >= 100) {
        clearInterval(intervalId);

        // Generate a valid object URL for local previewing
        const objectUrl = URL.createObjectURL(file);
        const folder = STORAGE_FOLDERS[category] || 'media/other';
        const path = `${folder}/${fileName}`;

        resolve({
          url: objectUrl,
          path,
          fileName,
          contentType: file.type || 'image/jpeg',
          size: file.size,
          uploadedAt: new Date().toISOString(),
          category,
        });
      }
    }, 100);
  });

  return {
    promise,
    cancel: () => {
      isCancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    },
  };
};

/**
 * Uploads a single media file to Firebase Storage with progress tracking and cancellation support.
 */
export const uploadMediaWithProgress = (
  file: File | Blob,
  options: UploadOptions = {},
  onProgress?: UploadProgressCallback
): UploadTaskHandle => {
  const category = options.category || 'news';
  const customName = options.customFileName;
  const originalName = file instanceof File ? file.name : 'upload.jpg';
  const fileName = customName ? customName : generateUniqueFileName(originalName);

  // File validation if standard File object is passed
  if (file instanceof File) {
    const validation = validateMediaFile(file, {
      maxSizeBytes: options.maxSizeBytes,
      allowedMimeTypes: options.allowedMimeTypes,
    });
    if (!validation.isValid) {
      return {
        promise: Promise.reject(new Error(validation.error || 'अमान्य फ़ाइल')),
        cancel: () => {},
      };
    }
  }

  // Use simulation fallback if Firebase is not fully configured
  if (!isFirebaseConfigured || !storage) {
    return simulateLocalUpload(file, fileName, category, onProgress);
  }

  const folder = STORAGE_FOLDERS[category] || 'media/other';
  const storagePath = `${folder}/${fileName}`;
  const storageReference = ref(storage, storagePath);

  const metadata: UploadMetadata = {
    contentType: file.type || 'image/jpeg',
    customMetadata: {
      category,
      originalName,
      uploaderUid: auth.currentUser?.uid || 'anonymous',
      ...(options.metadata || {}),
    },
  };

  const uploadTask: UploadTask = uploadBytesResumable(storageReference, file, metadata);

  const promise = new Promise<MediaUploadResult>((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = snapshot.totalBytes > 0
          ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          : 0;
        if (onProgress) {
          onProgress(progress, snapshot.bytesTransferred, snapshot.totalBytes);
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({
            url: downloadUrl,
            path: storagePath,
            fileName,
            contentType: file.type || 'image/jpeg',
            size: file.size,
            uploadedAt: new Date().toISOString(),
            category,
          });
        } catch (urlError) {
          reject(urlError);
        }
      }
    );
  });

  return {
    promise,
    cancel: () => {
      uploadTask.cancel();
    },
  };
};

/**
 * Uploads a single media file asynchronously and returns its download URL and metadata.
 */
export const uploadMediaFile = async (
  file: File | Blob,
  options: UploadOptions = {}
): Promise<MediaUploadResult> => {
  const task = uploadMediaWithProgress(file, options);
  return await task.promise;
};

/**
 * Uploads multiple media files in batch (e.g. for photo galleries or multi-image stories).
 */
export const uploadMultipleMediaFiles = async (
  files: File[],
  options: UploadOptions = {},
  onFileProgress?: (fileIndex: number, progressPercent: number) => void
): Promise<MediaUploadResult[]> => {
  const results: MediaUploadResult[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const task = uploadMediaWithProgress(file, options, (progress) => {
      if (onFileProgress) {
        onFileProgress(i, progress);
      }
    });

    const result = await task.promise;
    results.push(result);
  }

  return results;
};

/**
 * Retrieves the public download URL for a given storage path.
 */
export const getMediaDownloadUrl = async (storagePath: string): Promise<string> => {
  if (!isFirebaseConfigured || !storage) {
    return storagePath;
  }
  const storageReference = ref(storage, storagePath);
  return await getDownloadURL(storageReference);
};

/**
 * Deletes a media file from Firebase Storage given its storage path or download URL.
 */
export const deleteMediaFile = async (storagePathOrUrl: string): Promise<boolean> => {
  if (!storagePathOrUrl) return false;

  // If local blob/data URL, revoke and succeed
  if (storagePathOrUrl.startsWith('blob:')) {
    URL.revokeObjectURL(storagePathOrUrl);
    return true;
  }
  if (storagePathOrUrl.startsWith('data:')) {
    return true;
  }

  if (!isFirebaseConfigured || !storage) {
    return true;
  }

  try {
    let storageReference;
    if (storagePathOrUrl.startsWith('http://') || storagePathOrUrl.startsWith('https://')) {
      storageReference = ref(storage, storagePathOrUrl);
    } else {
      storageReference = ref(storage, storagePathOrUrl);
    }

    await deleteObject(storageReference);
    return true;
  } catch (error) {
    console.error('Error deleting media file from Storage:', error);
    return false;
  }
};

/**
 * Storage Service export bundling all utilities.
 */
export const storageService = {
  uploadMediaFile,
  uploadMediaWithProgress,
  uploadMultipleMediaFiles,
  validateMediaFile,
  getMediaDownloadUrl,
  deleteMediaFile,
  generateUniqueFileName,
};

export default storageService;
