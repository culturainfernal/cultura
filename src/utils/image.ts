import { getFirebaseIdToken } from '../lib/gmailAuth';

export function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no compatible.'));
      img.onload = () => {
        const maxSide = 1280;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(typeof reader.result === 'string' ? reader.result : '');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadCoveragePhotosUpdate(
  coverage: {
    id: string;
    titulo: string;
    categoria: string;
    credito?: string;
    fecha: string;
    extracto: string;
    parrafos: string[];
  },
  files: File[]
): Promise<{
  id: string;
  titulo: string;
  fecha: string;
  categoria: string;
  credito?: string;
  extracto: string;
  parrafos: string[];
  youtubeIds: string[];
  imagen_url: string;
  galeria_urls: string[];
  isCustomCoverage: true;
  url: string;
}> {
  const imageFiles = files.filter((f) => f.type.startsWith('image/')).slice(0, 6);
  if (imageFiles.length === 0) {
    throw new Error('Seleccioná archivos de imagen válidos (JPG, PNG o WebP).');
  }

  const compressed = (await Promise.all(imageFiles.map((f) => compressImageFile(f)))).filter(
    Boolean
  );

  if (compressed.length === 0) {
    throw new Error('No pudimos procesar las imágenes seleccionadas.');
  }

  const idToken = await getFirebaseIdToken();
  if (!idToken) {
    throw new Error('Iniciá sesión en Redacción Cultura Infernal para subir fotografías.');
  }

  const res = await fetch('/api/coberturas', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      id: coverage.id,
      titulo: coverage.titulo,
      categoria: coverage.categoria,
      credito: coverage.credito || '',
      fecha: coverage.fecha,
      extracto: coverage.extracto,
      parrafos: coverage.parrafos,
      galeria_urls: compressed,
    }),
  });

  const data = (await res.json()) as {
    cobertura?: {
      id: string;
      titulo: string;
      fecha: string;
      categoria: string;
      credito?: string;
      extracto: string;
      parrafos: string[];
      youtubeIds: string[];
      imagen_url: string;
      galeria_urls: string[];
      isCustomCoverage: true;
      url: string;
    };
    error?: string;
  };

  if (!res.ok || !data.cobertura) {
    throw new Error(data.error || 'No se pudieron guardar las fotos en la cobertura.');
  }

  return data.cobertura;
}
