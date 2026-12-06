export const mediaConfig = {
  webp: {
    quality: parseInt(process.env.WEBP_QUALITY || '75'),
    effort: parseInt(process.env.WEBP_EFFORT || '6'),
    nearLossless: process.env.WEBP_NEAR_LOSSLESS === 'true',
    smartSubsample: true,
  },
  jpeg: {
    quality: parseInt(process.env.JPEG_QUALITY || '85'),
    progressive: true,
    mozjpeg: true,
  },
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
  allowedMimeTypes: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
    'text/plain',
  ],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'],
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  baseUrl: process.env.UPLOAD_BASE_URL || '/uploads',
}

