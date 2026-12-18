import cloudinary from '../config/cloudinary.config.js';
import ApiError from '../utils/ApiError.js';

const EXTERNAL_TIMEOUT_MS = 5000;

/**
 * Inject Cloudinary auto format & quality optimization (f_auto,q_auto)
 */
export const optimizeCloudinaryUrl = (url) => {
    if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
        return url;
    }
    if (url.includes('/upload/f_auto') || url.includes('/upload/q_auto')) {
        return url;
    }
    return url.replace('/upload/', '/upload/f_auto,q_auto/');
};

/**
 * Upload file buffer directly to Cloudinary using upload stream (5s timeout + f_auto,q_auto)
 */
export const uploadToCloudinary = (fileBuffer, options = {}) => {
    return new Promise((resolve, reject) => {
        const uploadFolder = options.folder || 'nexus_app';
        const resourceType = options.resource_type || 'auto';
        let settled = false;

        const timer = setTimeout(() => {
            if (!settled) {
                settled = true;
                reject(new ApiError(504, 'Media upload timed out. Please try again.'));
            }
        }, options.timeoutMs || EXTERNAL_TIMEOUT_MS);

        const uploadOptions = {
            folder: uploadFolder,
            resource_type: resourceType,
            timeout: options.timeoutMs || EXTERNAL_TIMEOUT_MS,
            ...(resourceType === 'image' || resourceType === 'auto'
                ? { transformation: [{ quality: 'auto', fetch_format: 'auto' }] }
                : {}),
            ...options
        };

        const uploadStream = cloudinary.uploader.upload_stream(
            uploadOptions,
            (error, result) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);

                if (error) {
                    console.error('[CLOUDINARY ERROR]', error);
                    return reject(new ApiError(500, `Cloudinary Upload Failed: ${error.message}`));
                }
                resolve({
                    url: optimizeCloudinaryUrl(result.secure_url),
                    public_id: result.public_id,
                    resource_type: result.resource_type,
                    format: result.format,
                    bytes: result.bytes,
                    width: result.width,
                    height: result.height,
                    duration: result.duration || 0
                });
            }
        );

        uploadStream.on('error', (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            reject(new ApiError(500, `Cloudinary Stream Error: ${err.message}`));
        });

        uploadStream.end(fileBuffer);
    });
};

/**
 * Delete asset from Cloudinary by publicId (with 5s timeout guard)
 */
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
    let timer;
    try {
        const result = await Promise.race([
            cloudinary.uploader.destroy(publicId, { resource_type: resourceType }),
            new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error('Cloudinary delete timed out')), EXTERNAL_TIMEOUT_MS);
            })
        ]);
        return result;
    } catch (error) {
        console.error('[CLOUDINARY DELETE ERROR]', error.message);
        throw new ApiError(500, `Cloudinary Delete Failed: ${error.message}`);
    } finally {
        clearTimeout(timer);
    }
};
