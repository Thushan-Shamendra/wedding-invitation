"use client";

/* eslint-disable @next/next/no-img-element -- Serve gallery thumbnails and full photos directly from the image API. */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Heart, X, ZoomIn } from "lucide-react";
import { GalleryPhoto } from "@/types";
import { galleryService } from "@/services/galleryService";

function PhotoViewer({ photos, initialIndex, onClose }: { photos: GalleryPhoto[]; initialIndex: number; onClose: () => void }) {
  const [index, setIndex] = useState(initialIndex);
  const [failedId, setFailedId] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<number | null>(null);
  const photo = photos[index];
  const move = (step: number) => setIndex((current) => (current + step + photos.length) % photos.length);

  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element?.showModal();
    return () => {
      element?.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  return (
    <dialog ref={dialog} className="wedding-photo-viewer" aria-label="Wedding photo viewer" onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={(event) => {
      if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
      if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
    }}>
      <div className="wedding-viewer-toolbar">
        <span aria-live="polite">{index + 1} / {photos.length}</span>
        <button type="button" onClick={onClose} aria-label="Close photo viewer" autoFocus><X /></button>
      </div>
      <div className="wedding-viewer-stage" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => {
        if (touchStart.current !== null) {
          const distance = event.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(distance) > 50) move(distance > 0 ? -1 : 1);
        }
        touchStart.current = null;
      }}>
        {photos.length > 1 && <button type="button" className="wedding-viewer-previous" onClick={() => move(-1)} aria-label="Previous photo"><ChevronLeft /></button>}
        {failedId === photo._id ? <p role="alert">This photo could not be loaded. Please try another photo.</p> : <img key={photo._id} src={galleryService.imageUrl(photo)} alt={photo.caption || `Wedding photo ${index + 1}`} onError={() => setFailedId(photo._id)} />}
        {photos.length > 1 && <button type="button" className="wedding-viewer-next" onClick={() => move(1)} aria-label="Next photo"><ChevronRight /></button>}
      </div>
      <p className="wedding-viewer-caption" aria-live="polite">{photo.caption || "A moment to remember"}</p>
    </dialog>
  );
}

export function PhotoGallery({ photos }: { photos: GalleryPhoto[] }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  return (
    <div className="wedding-gallery">
      <div className="wedding-gallery-intro">
        <h3>Moments of Love</h3>
        <p>A glimpse into our beautiful journey together — click any photo to view full screen.</p>
        <span className="wedding-gallery-divider" aria-hidden="true"><Heart /></span>
      </div>
      <div className="wedding-gallery-grid">
        {photos.map((photo, index) => (
          <button type="button" key={photo._id} className="wedding-gallery-tile" aria-label={`View ${photo.caption || `wedding photo ${index + 1}`} full screen`} onClick={() => setSelectedIndex(index)}>
            <img src={galleryService.imageUrl(photo, true)} alt={photo.caption || `Wedding photo ${index + 1}`} loading="lazy" decoding="async" style={{ objectPosition: `${photo.positionX}% ${photo.positionY}%` }} />
            <span className="wedding-gallery-zoom" aria-hidden="true"><ZoomIn /></span>
          </button>
        ))}
      </div>
      {selectedIndex !== null && <PhotoViewer photos={photos} initialIndex={selectedIndex} onClose={() => setSelectedIndex(null)} />}
    </div>
  );
}
