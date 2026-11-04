const NFL_PHOTO_PREFIX = '/upload/f_auto,q_auto/';

// The league's photos are 3400 px originals; its CDN returns a face-centered square of any size.
export function playerPhotoUrl(photoUrl: string, size: number): string {
  if (!photoUrl.includes(NFL_PHOTO_PREFIX)) return photoUrl;
  return photoUrl.replace(
    NFL_PHOTO_PREFIX,
    `/upload/f_auto,q_auto,c_thumb,g_face,w_${size},h_${size}/`
  );
}
