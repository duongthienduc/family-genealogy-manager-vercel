/**
 * Generates a Cloudinary thumbnail URL from a full image URL.
 * Uses 'f_auto,q_auto' for automatic format and quality optimization.
 * 
 * @param url The original Cloudinary secure_url
 * @param width Target width (default 150px for small avatars)
 * @param height Target height (default 150px)
 */
export const getThumbnailUrl = (url?: string, width = 150, height = 150): string => {
  if (!url) return '';
  if (!url.includes('cloudinary.com')) return url; // Return original if not cloudinary

  // Cloudinary URLs usually look like: 
  // https://res.cloudinary.com/<cloud_name>/image/upload/v<version>/<public_id>.<format>
  // We want to inject transformations after 'upload/'
  
  const uploadIndex = url.indexOf('/upload/');
  if (uploadIndex === -1) return url;

  const prefix = url.substring(0, uploadIndex + 8); // includes '/upload/'
  const suffix = url.substring(uploadIndex + 8);
  
  // Transformation string: fill crop, gravity face (smart cropping), auto format, auto quality
  const transformation = `c_fill,g_face,w_${width},h_${height},f_auto,q_auto`;

  return `${prefix}${transformation}/${suffix}`;
};