import { prepareInvitationImage } from "./invitationImage";

export async function prepareGalleryImage(file: File): Promise<{ image: string; thumbnail: string }> {
  const image = await prepareInvitationImage(file);
  const source = new window.Image();
  source.src = image;
  await source.decode();
  const scale = Math.min(1, 480 / Math.max(source.naturalWidth, source.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This photo could not be prepared.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  for (const quality of [.8, .65, .5, .35]) {
    const thumbnail = canvas.toDataURL("image/jpeg", quality);
    if (thumbnail.length < 48 * 1024 * 4 / 3) return { image, thumbnail };
  }
  throw new Error("This photo is too detailed. Choose a smaller photo.");
}
