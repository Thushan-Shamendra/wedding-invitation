"use client";

/* eslint-disable @next/next/no-img-element -- Gallery images come from the authenticated upload API. */
import { useEffect, useState } from "react";
import { Camera, Eye, ImagePlus, Pencil, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { GalleryPhoto } from "@/types";
import { galleryService, PhotoDetails } from "@/services/galleryService";
import { prepareGalleryImage } from "@/utils/galleryImage";

const defaults: PhotoDetails = { caption: "", order: 1, positionX: 50, positionY: 50 };
const sortPhotos = (photos: GalleryPhoto[]) => [...photos].sort((a, b) => a.order - b.order || a._id.localeCompare(b._id));

export default function GalleryPage() {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<GalleryPhoto | null>(null);
  const [details, setDetails] = useState<PhotoDetails>(defaults);
  const [upload, setUpload] = useState<{ image: string; thumbnail: string } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<GalleryPhoto | null>(null);
  const busy = processing || saving;

  async function loadPhotos() {
    setLoading(true);
    setLoadError("");
    try { setPhotos(await galleryService.getPhotos()); }
    catch (err) { setLoadError(err instanceof Error ? err.message : "Could not load photos."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void loadPhotos(); }, []);

  function openEditor(photo?: GalleryPhoto) {
    setEditing(photo || null);
    setDetails(photo ? { caption: photo.caption, order: photo.order, positionX: photo.positionX, positionY: photo.positionY } : {
      ...defaults, order: Math.min(999999, Math.max(0, ...photos.map((item) => item.order)) + 1),
    });
    setUpload(null);
    setError("");
    setNotice("");
    setEditorOpen(true);
  }

  async function selectFile(file?: File) {
    if (!file) return;
    setProcessing(true);
    setError("");
    setUpload(null);
    try { setUpload(await prepareGalleryImage(file)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not prepare this photo."); }
    finally { setProcessing(false); }
  }

  async function savePhoto(event: React.FormEvent) {
    event.preventDefault();
    if (!editing && !upload) { setError("Choose a photo to upload."); return; }
    setSaving(true);
    setError("");
    try {
      const saved = editing ? await galleryService.update(editing._id, details) : await galleryService.upload({ ...details, ...upload! });
      setPhotos((current) => sortPhotos([...current.filter((photo) => photo._id !== saved._id), saved]));
      setEditorOpen(false);
      setNotice(editing ? "Photo details and position saved." : "Photo added to your gallery.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save this photo."); }
    finally { setSaving(false); }
  }

  async function removePhoto() {
    if (!deleting) return;
    setSaving(true);
    setError("");
    try {
      await galleryService.remove(deleting._id);
      setPhotos((current) => current.filter((photo) => photo._id !== deleting._id));
      setDeleting(null);
      setNotice("Photo removed from your gallery.");
    } catch (err) {
      setDeleting(null);
      setError(err instanceof Error ? err.message : "Could not remove this photo.");
    } finally { setSaving(false); }
  }

  const limit = 20;
  const full = photos.length >= limit;
  const percent = Math.min(100, Math.round(photos.length / limit * 100));
  const preview = upload?.image || (editing ? galleryService.imageUrl(editing) : "");

  return (
    <AdminLayout title="Photo Gallery">
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl">Moments of Love</h1>
            <p className="mt-2 max-w-xl text-base text-[#746E66]">Add your favourite photos and choose their order and framing on the invitation.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/schedule?preview=true" target="_blank" className="inline-flex items-center gap-2 rounded-lg border border-[#E8E3DA] bg-white px-4 py-2.5 text-sm font-medium"><Eye size={17} /> Preview invitation</Link>
            <Button onClick={() => openEditor()} disabled={loading || !!loadError || busy || full} leftIcon={<ImagePlus size={18} />}>Add photo</Button>
          </div>
        </div>

        {!loading && !loadError && (
          <div className="rounded-xl border border-[#E8E3DA] bg-white p-4 text-sm">
            <div className="flex justify-between font-medium" aria-live="polite">
              <span>{photos.length} / {limit} photos</span>
              <span className="text-[#876326]">{percent}% full</span>
            </div>
            <div role="progressbar" aria-label="Gallery capacity" aria-valuenow={percent} className="mt-2 h-2 overflow-hidden rounded-full bg-[#F3EEE5]">
              <div className="h-full rounded-full bg-[#C9A96E] transition-all" style={{ width: `${percent}%` }} />
            </div>
            {full && <p className="mt-2 text-[#746E66]">Gallery full. Remove a photo before adding another.</p>}
          </div>
        )}
        {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
        {error && !editorOpen && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
        {loading ? <p role="status" className="py-12 text-center text-[#746E66]">Loading gallery…</p> : loadError ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-white p-6"><p className="mb-4 text-rose-800">{loadError}</p><Button onClick={() => void loadPhotos()}>Try again</Button></div>
        ) : !photos.length ? (
          <div className="rounded-3xl border border-dashed border-[#C9A96E] bg-white px-6 py-16 text-center">
            <Camera className="mx-auto mb-4 h-10 w-10 text-[#B39358]" />
            <h2 className="font-serif text-2xl">Your favourite moments belong here</h2>
            <p className="mx-auto mt-3 mb-6 max-w-md text-base text-[#746E66]">Upload your first photo to create a gallery for your guests.</p>
            <Button onClick={() => openEditor()} leftIcon={<Upload size={17} />}>Upload first photo</Button>
          </div>
        ) : (
          <>
            <p className="text-sm text-[#746E66]">Lower display orders appear first. Photos with the same order appear in upload order.</p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {photos.map((photo, index) => (
                <article key={photo._id} className="overflow-hidden rounded-2xl border border-[#E8E3DA] bg-white shadow-xs">
                  <div className="relative aspect-square overflow-hidden bg-[#EFEAE1]">
                    <img src={galleryService.imageUrl(photo, true)} alt={photo.caption || `Gallery photo ${index + 1}`} loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: `${photo.positionX}% ${photo.positionY}%` }} />
                    <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-sm font-medium shadow-sm">Order {photo.order}</span>
                  </div>
                  <div className="space-y-4 p-4">
                    <p className="min-h-6 break-words text-base text-[#26231F]">{photo.caption || "No caption"}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" onClick={() => openEditor(photo)} disabled={busy} leftIcon={<Pencil size={15} />}>Edit position</Button>
                      <Button variant="ghost" onClick={() => { setError(""); setNotice(""); setDeleting(photo); }} disabled={busy} aria-label={`Delete ${photo.caption || `photo ${index + 1}`}`}><Trash2 size={17} /></Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      <Modal isOpen={editorOpen} onClose={() => { if (!busy) setEditorOpen(false); }} title={editing ? "Edit photo & position" : "Add gallery photo"} subtitle="Saved photos appear on your invitation immediately when it is published." maxWidth="lg">
        <form onSubmit={savePhoto} className="space-y-5">
          {!editing && (
            <div className="space-y-2">
              <label htmlFor="gallery-photo" className="block text-sm font-medium">Choose photo</label>
              <input id="gallery-photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-describedby="gallery-file-hint" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#F8F6F1] file:px-4 file:py-2.5 file:text-[#26231F]" onChange={(event) => { void selectFile(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
              <p id="gallery-file-hint" className="text-sm text-[#746E66]">JPG, PNG, or WebP up to 15 MB. Photos are resized automatically.</p>
            </div>
          )}
          {processing && <p role="status" className="text-sm text-[#746E66]">Preparing your photo…</p>}
          {preview && (
            <div className="grid items-start gap-5 sm:grid-cols-2">
              <div className="overflow-hidden rounded-2xl bg-[#EFEAE1]">
                <img src={preview} alt="Gallery framing preview" className="aspect-square w-full object-cover" style={{ objectPosition: `${details.positionX}% ${details.positionY}%` }} />
              </div>
              <div className="space-y-5">
                <p className="text-sm text-[#746E66]">Adjust which part of the photo stays visible in the square gallery tile. The full photo is shown in the viewer.</p>
                {([['positionX', 'Horizontal position'], ['positionY', 'Vertical position']] as const).map(([field, label]) => (
                  <div key={field}>
                    <label htmlFor={`photo-${field}`} className="mb-2 flex justify-between gap-2 text-sm font-medium"><span>{label}</span><span>{details[field]}%</span></label>
                    <input id={`photo-${field}`} type="range" min="0" max="100" value={details[field]} disabled={busy} className="w-full accent-[#B39358]" onChange={(event) => setDetails((current) => ({ ...current, [field]: Number(event.target.value) }))} />
                  </div>
                ))}
                <button type="button" disabled={busy} className="text-sm text-[#8C703E] underline" onClick={() => setDetails((current) => ({ ...current, positionX: 50, positionY: 50 }))}>Center photo</button>
              </div>
            </div>
          )}
          <Input label="Caption (optional)" maxLength={200} value={details.caption} disabled={busy} placeholder="A moment we will always remember" onChange={(event) => setDetails((current) => ({ ...current, caption: event.target.value }))} />
          <Input label="Display order" type="number" min="0" max="999999" step="1" required value={Number.isNaN(details.order) ? "" : details.order} disabled={busy} helperText="Lower numbers appear earlier in the gallery." onChange={(event) => setDetails((current) => ({ ...current, order: event.target.value === "" ? NaN : Number(event.target.value) }))} />
          {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          <div className="flex justify-end gap-3 border-t border-[#E8E3DA] pt-5">
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={processing || (!editing && !upload)} isLoading={saving} loadingText="Saving photo…">{editing ? "Save changes" : "Add photo"}</Button>
          </div>
        </form>
      </Modal>
      <ConfirmationModal isOpen={!!deleting} onClose={() => { if (!saving) setDeleting(null); }} onConfirm={removePhoto} title="Delete gallery photo?" message="This photo will be removed from the invitation gallery." confirmText="Delete photo" isLoading={saving} danger />
    </AdminLayout>
  );
}
