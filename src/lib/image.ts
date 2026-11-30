// Prépare la photo d'identité : recadrage centré au format 35 x 45 mm (7:9),
// réduction et conversion en JPEG pour rester très en dessous de la limite d'un document Firestore.

const OUT_WIDTH = 420;
const OUT_HEIGHT = 540;
const MIN_WIDTH = 300;
const MIN_HEIGHT = 380;
const MAX_INPUT_BYTES = 8 * 1024 * 1024;
const MAX_OUTPUT_CHARS = 250_000;

export class PhotoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PhotoError';
  }
}

export async function prepareIdPhoto(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new PhotoError('Unsupported format. Please use a JPG, PNG or WebP photo.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new PhotoError('The photo is larger than 8 MB. Please choose a smaller file.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError('This image could not be read. Please try another file.');
  }

  if (bitmap.width < MIN_WIDTH || bitmap.height < MIN_HEIGHT) {
    bitmap.close();
    throw new PhotoError(
      `Photo too small (minimum ${MIN_WIDTH} × ${MIN_HEIGHT} pixels).`,
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = OUT_WIDTH;
  canvas.height = OUT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new PhotoError('Your browser cannot process this image.');
  }

  // Fond blanc : un PNG transparent deviendrait noir une fois converti en JPEG.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, OUT_WIDTH, OUT_HEIGHT);

  const scale = Math.max(OUT_WIDTH / bitmap.width, OUT_HEIGHT / bitmap.height);
  const srcW = OUT_WIDTH / scale;
  const srcH = OUT_HEIGHT / scale;
  const srcX = (bitmap.width - srcW) / 2;
  const srcY = (bitmap.height - srcH) / 2;
  ctx.drawImage(bitmap, srcX, srcY, srcW, srcH, 0, 0, OUT_WIDTH, OUT_HEIGHT);
  bitmap.close();

  for (const quality of [0.85, 0.75, 0.65]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_OUTPUT_CHARS) return dataUrl;
  }
  throw new PhotoError('The photo is still too large after processing. Please try another one.');
}

// Copie de la pièce d'identité ou du passeport (facultative) : PDF ou image. Elle est stockée dans le
// document Firestore (limite 1 Mo, photo comprise), d'où le plafond de 500 Ko après traitement.
const DOC_MAX_BYTES = 500 * 1024;
const DOC_MAX_SIDE = 1600;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new PhotoError('This file could not be read. Please try another one.'));
    reader.readAsDataURL(file);
  });
}

export async function prepareIdDocument(file: File): Promise<string> {
  if (file.type === 'application/pdf') {
    if (file.size > DOC_MAX_BYTES) {
      throw new PhotoError(
        'This PDF is larger than 500 KB. Compress it, or upload a photo or scan as an image (JPG, PNG or WebP): images are reduced automatically.',
      );
    }
    return readAsDataUrl(file);
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new PhotoError('Unsupported format. Please use a PDF, JPG, PNG or WebP file.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new PhotoError('The file is larger than 8 MB. Please choose a smaller one.');
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError('This image could not be read. Please try another file.');
  }
  const scale = Math.min(1, DOC_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new PhotoError('Your browser cannot process this image.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.55, 0.4]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= Math.floor((DOC_MAX_BYTES * 4) / 3)) return dataUrl;
  }
  throw new PhotoError('The image is still too large after processing. Please try another one.');
}

// Image d'une formation téléversée depuis l'administration : recadrée en 3:2 et stockée en JPEG
// dans le catalogue Firestore (un seul document de 1 Mo pour toutes les formations, lu à chaque
// visite du site) : d'où des images légères, ~45 Ko au plus.
const COURSE_MAX_CHARS = 60_000;

// Logo du site (admin) : PNG, JPG, WebP ou SVG, réduit à 512 px au plus, transparence conservée
// (PNG, sinon WebP), 200 000 caractères au plus (document Firestore lu à chaque visite).
const LOGO_MAX_CHARS = 200_000;

async function loadLogoSource(file: File): Promise<{ img: CanvasImageSource; w: number; h: number; close: () => void }> {
  if (file.type === 'image/svg+xml') {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const w = img.naturalWidth || 512;
      const h = img.naturalHeight || 512;
      return { img, w, h, close: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      throw new PhotoError('Ce fichier SVG n’a pas pu être lu. Essayez un PNG.');
    }
  }
  try {
    const bitmap = await createImageBitmap(file);
    return { img: bitmap, w: bitmap.width, h: bitmap.height, close: () => bitmap.close() };
  } catch {
    throw new PhotoError('Cette image n’a pas pu être lue. Essayez un autre fichier.');
  }
}

export async function prepareLogo(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp|svg\+xml)$/.test(file.type)) {
    throw new PhotoError('Format non pris en charge. Utilisez une image PNG, JPG, WebP ou SVG.');
  }
  if (file.size > MAX_INPUT_BYTES) throw new PhotoError('L’image dépasse 8 Mo.');
  const src = await loadLogoSource(file);
  try {
    for (const max of [512, 384, 256]) {
      const scale = Math.min(1, max / Math.max(src.w, src.h));
      const w = Math.max(1, Math.round(src.w * scale));
      const h = Math.max(1, Math.round(src.h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.drawImage(src.img, 0, 0, w, h);
      const png = canvas.toDataURL('image/png');
      if (png.length <= LOGO_MAX_CHARS) return png;
      for (const quality of [0.9, 0.8, 0.7]) {
        const webp = canvas.toDataURL('image/webp', quality);
        if (webp.startsWith('data:image/webp') && webp.length <= LOGO_MAX_CHARS) return webp;
      }
    }
  } finally {
    src.close();
  }
  throw new PhotoError('Le logo reste trop lourd après réduction. Essayez une image plus simple.');
}

// Icône de l'onglet (admin) : image carrée (recadrée au centre), PNG 64 x 64, transparence conservée.
export async function prepareFavicon(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp|svg\+xml)$/.test(file.type)) {
    throw new PhotoError('Format non pris en charge. Utilisez une image PNG, JPG, WebP ou SVG.');
  }
  if (file.size > MAX_INPUT_BYTES) throw new PhotoError('L’image dépasse 8 Mo.');
  const src = await loadLogoSource(file);
  try {
    const side = Math.min(src.w, src.h);
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new PhotoError('Cette image n’a pas pu être préparée.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src.img, (src.w - side) / 2, (src.h - side) / 2, side, side, 0, 0, 64, 64);
    const png = canvas.toDataURL('image/png');
    if (png.length > 20_000) throw new PhotoError('L’icône reste trop lourde. Essayez une image plus simple.');
    return png;
  } finally {
    src.close();
  }
}

// Arrière-plan de la page de certificat (admin) : JPEG de 1600 px au plus, ~340 000 caractères au plus.
const BACKGROUND_MAX_CHARS = 340_000;

export async function prepareBackground(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new PhotoError('Format non pris en charge. Utilisez une image JPG, PNG ou WebP.');
  }
  if (file.size > MAX_INPUT_BYTES) throw new PhotoError('L’image dépasse 8 Mo.');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError('Cette image n’a pas pu être lue. Essayez un autre fichier.');
  }
  try {
    // On garde d'abord les dimensions d'origine (mode « taille réelle ») en baissant la qualité ;
    // l'image n'est réduite qu'en dernier recours, ou si elle dépasse 1600 px.
    for (const max of [1600, 1280, 1024, 800]) {
      const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(bitmap, 0, 0, w, h);
      for (const quality of [0.85, 0.75, 0.65, 0.55, 0.45]) {
        const jpeg = canvas.toDataURL('image/jpeg', quality);
        if (jpeg.length <= BACKGROUND_MAX_CHARS) return jpeg;
      }
    }
  } finally {
    bitmap.close();
  }
  throw new PhotoError('L’image reste trop lourde après réduction. Essayez une image plus simple.');
}

export async function prepareCourseImage(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new PhotoError('Unsupported format. Please use a JPG, PNG or WebP image.');
  }
  if (file.size > MAX_INPUT_BYTES) throw new PhotoError('The image is larger than 8 MB.');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError('This image could not be read. Please try another file.');
  }
  for (const [w, h] of [[640, 427], [480, 320], [360, 240]]) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) break;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const scale = Math.max(w / bitmap.width, h / bitmap.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, w, h);
    for (const quality of [0.8, 0.7, 0.6, 0.5]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= COURSE_MAX_CHARS) {
        bitmap.close();
        return dataUrl;
      }
    }
  }
  bitmap.close();
  throw new PhotoError('The image is still too large after processing. Please try another one.');
}
