import { readPhotoSelection } from '../photo-source';
import type { PhotoRecord } from '../records';

jest.mock('expo-image-picker', () => ({}));

test('a failed read keeps earlier selections and other readable photos in selection order', async () => {
  const saved: PhotoRecord = { kind: 'photo', id: 'old', sourceRef: 'old', title: 'Previous photo' };
  const asset = { id: 'missing', filename: 'Missing.jpg', uri: 'file:///missing.jpg', width: 10, height: 10 };
  const available = { ...saved, sourceRef: 'available', id: 'available' };
  const read = jest.fn().mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValueOnce(available);
  const selection = await readPhotoSelection([saved, asset, { ...asset, id: 'available' }], read);
  expect(selection).toEqual({ photos: [saved, available], failed: 1 });
  expect(read).toHaveBeenCalledTimes(2);
});
