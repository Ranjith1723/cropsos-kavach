// Limit pixel count before sending a field photo, and check exposure locally.
export async function photo(file: File) {
  if (file.size > 18000000 || !/^image\/(jpeg|png|webp)$/.test(file.type))
    throw new Error('Choose a JPEG, PNG or WebP image up to 18 MB.');
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1120 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const src = canvas.toDataURL('image/jpeg', 0.78);
    canvas.width = 32;
    canvas.height = 32;
    ctx.drawImage(image, 0, 0, 32, 32);
    const pixels = ctx.getImageData(0, 0, 32, 32).data;
    let brightness = 0;
    for (let i = 0; i < pixels.length; i += 4)
      brightness += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3072;
    return { src, warning: brightness < 32 || brightness > 232 || Math.min(image.width, image.height) < 300 };
  } finally {
    image.close();
  }
}
