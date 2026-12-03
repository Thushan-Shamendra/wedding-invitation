import api, { API_BASE_URL } from "./api";
import { GalleryPhoto } from "@/types";

export type PhotoDetails = Pick<GalleryPhoto, "caption" | "order" | "positionX" | "positionY">;
interface PhotoResponse { success: boolean; data: GalleryPhoto }

export const galleryService = {
  async getPhotos(): Promise<GalleryPhoto[]> {
    const response = await api.get<{ success: boolean; data: GalleryPhoto[] }>("/gallery", { requiresAuth: false });
    return response.data;
  },
  imageUrl(photo: GalleryPhoto, thumbnail = false): string {
    return `${API_BASE_URL}/gallery/${encodeURIComponent(photo._id)}/image${thumbnail ? "?size=thumbnail" : ""}`;
  },
  async upload(data: PhotoDetails & { image: string; thumbnail: string }): Promise<GalleryPhoto> {
    return (await api.post<PhotoResponse>("/gallery", data)).data;
  },
  async update(id: string, data: PhotoDetails): Promise<GalleryPhoto> {
    return (await api.put<PhotoResponse>(`/gallery/${encodeURIComponent(id)}`, data)).data;
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/gallery/${encodeURIComponent(id)}`);
  },
};
