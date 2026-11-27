export const DEFAULT_INVITATION_IMAGE = "/wedding/default-invitation.png";
export const MAX_INVITATION_IMAGE_BYTES = 512 * 1024;

export function getInvitationImageSource(image?: string | null): string {
  return image?.trim() || DEFAULT_INVITATION_IMAGE;
}

export async function prepareInvitationImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error("Choose a JPG, PNG, or WebP image up to 15 MB.");
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("This image could not be opened. Choose another file.");
    });

    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext("2d", { alpha: false });
    if (!context || !canvas.width || !canvas.height) throw new Error("This image could not be prepared.");

    context.fillStyle = "#fffaf3";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    for (const quality of [.9, .82, .72, .6]) {
      const encoded = canvas.toDataURL("image/jpeg", quality);
      const base64 = encoded.split(",")[1] || "";
      const bytes = base64.length * 3 / 4 - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
      if (encoded.startsWith("data:image/jpeg;base64,") && bytes <= MAX_INVITATION_IMAGE_BYTES) return encoded;
    }
    throw new Error("This image is too detailed to save. Choose a smaller image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function loadInvitationImageFile(image?: string | null, signal?: AbortSignal): Promise<File> {
  const response = await fetch(getInvitationImageSource(image), { signal });
  if (!response.ok) throw new Error("The invitation photo could not be loaded. Reopen this dialog to retry.");

  const blob = await response.blob();
  const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const extension = extensions[blob.type];
  if (!extension || !blob.size) throw new Error("The invitation photo could not be opened.");
  return new File([blob], `wedding-invitation.${extension}`, { type: blob.type });
}

export function downloadInvitationImage(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
