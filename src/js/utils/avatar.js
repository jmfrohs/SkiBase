/*
MIT License

Copyright (c) 2026 jmfrohs & lBader44
*/

const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SOURCE_SIZE = 10 * 1024 * 1024;
const OUTPUT_SIZE = 512;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image-invalid"));
    };
    image.src = url;
  });
}

export async function createAvatarDataUrl(file) {
  if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
    throw new Error("image-type");
  }
  if (file.size > MAX_SOURCE_SIZE) {
    throw new Error("image-size");
  }

  const image = await loadImage(file);
  const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
  if (!sourceSize) throw new Error("image-invalid");

  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const context = canvas.getContext("2d");
  context.fillStyle = "#181b20";
  context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  context.drawImage(
    image,
    (image.naturalWidth - sourceSize) / 2,
    (image.naturalHeight - sourceSize) / 2,
    sourceSize,
    sourceSize,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
  );

  return canvas.toDataURL("image/jpeg", 0.86);
}

export function renderAvatar(image, fallback, avatar) {
  if (avatar) {
    image.src = avatar;
    image.classList.remove("hidden");
    fallback.classList.add("hidden");
    return;
  }

  image.removeAttribute("src");
  image.classList.add("hidden");
  fallback.classList.remove("hidden");
}
