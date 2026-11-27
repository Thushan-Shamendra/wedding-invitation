import { useId } from "react";
import Image from "next/image";
import { getInvitationImageSource, prepareInvitationImage } from "@/utils/invitationImage";

interface InvitationImageFieldProps {
  image: string;
  disabled: boolean;
  processing: boolean;
  error?: string;
  onChange: (image: string) => void;
  onProcessing: (processing: boolean) => void;
  onError: (error: string) => void;
}

export function InvitationImageField({ image, disabled, processing, error, onChange, onProcessing, onError }: InvitationImageFieldProps) {
  const id = useId();

  async function selectImage(file?: File) {
    if (!file) return;
    onError("");
    onProcessing(true);
    try {
      onChange(await prepareInvitationImage(file));
    } catch (err) {
      onError(err instanceof Error ? err.message : "The image could not be prepared.");
    } finally {
      onProcessing(false);
    }
  }

  return (
    <div className="space-y-3">
      <label htmlFor={id} className="block text-sm font-medium text-[#26231F]">Invitation Photo</label>
      <p id={`${id}-hint`} className="text-xs text-[#746E66]">
        Download this photo from the Share Invitation dialog and attach it manually if needed. Upload a JPG, PNG, or WebP up to 15 MB. The full image is kept without cropping.
      </p>
      <div className="rounded-2xl border border-[#E8E3DA] bg-[#FAF8F5] p-3">
        <Image src={getInvitationImageSource(image)} alt="Invitation photo preview" width={1200} height={1312} unoptimized className="mx-auto max-h-72 w-auto max-w-full rounded-xl object-contain" />
      </div>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled || processing}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        className="block w-full text-xs text-[#746E66] file:mr-2 file:rounded-lg file:border file:border-[#E8E3DA] file:bg-[#F8F6F1] file:px-3 file:py-2 file:font-medium file:text-[#26231F]"
        onChange={(event) => {
          void selectImage(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      {processing && <p role="status" className="text-xs text-[#746E66]">Preparing invitation photo…</p>}
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-rose-700">{error}</p>}
      {image ? (
        <button type="button" disabled={disabled || processing} onClick={() => { onError(""); onChange(""); }} className="text-xs font-medium text-[#8C703E] underline disabled:opacity-50">Use default photo</button>
      ) : <p className="text-xs text-[#8C703E]">Using the default botanical invitation photo.</p>}
    </div>
  );
}
