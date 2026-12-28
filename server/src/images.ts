import type { RequestHandler } from 'express';
import sharp from 'sharp';

async function clean(value: unknown) {
  if (
    typeof value !== 'string' ||
    value.length > 4000000 ||
    !/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value)
  )
    throw Error();
  const img = sharp(Buffer.from(value.split(',')[1], 'base64'), { limitInputPixels: 24000000 });
  const meta = await img.metadata();
  if (!['jpeg', 'png', 'webp'].includes(meta.format ?? '') || (meta.pages ?? 1) > 1) throw Error();
  const bytes = await img
    .rotate()
    .resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toBuffer();
  return 'data:image/jpeg;base64,' + bytes.toString('base64');
}

// Decode and re-encode images. Never persist metadata, raw upload URLs or active content.
export const normalizeImages: RequestHandler = async (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== 'object') return next();
  try {
    if (body.photos) {
      if (!Array.isArray(body.photos) || body.photos.length > 4) throw Error();
      for (let i = 0; i < body.photos.length; i++) body.photos[i] = await clean(body.photos[i]);
    }
    for (const key of ['photo_data', 'before_photo', 'after_photo'])
      if (body[key]) body[key] = await clean(body[key]);
  } catch {
    res.status(400).json({ error: 'Choose a valid JPEG, PNG or WebP photo under 3 MB.' });
    return;
  }
  next();
};
