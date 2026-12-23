import { Camera } from '@capacitor/camera';

import { squarePicture } from './avatar';

export type PictureSource = 'camera' | 'library';

// Takes or chooses a photo and crops it for the account picture, or gives undefined if the user backs out.
export const getPicture = async (source: PictureSource): Promise<string | undefined> => {
  const options = { targetWidth: 600, targetHeight: 600, quality: 85 };
  try {
    const photo =
      source === 'camera' ? await Camera.takePhoto(options) : (await Camera.chooseFromGallery(options)).results[0];
    return photo?.webPath ? await squarePicture(photo.webPath) : undefined;
  } catch {
    // Closing the camera or the picker without a photo
    return undefined;
  }
};
