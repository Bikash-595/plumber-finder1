// Client-side image upload to Cloudinary using an UNSIGNED upload preset (no secret in the browser). Configure with
// two public env vars in the app's .env(.local):
//   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloud-name
//   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=your-unsigned-preset
// In the Cloudinary dashboard: Settings → Upload → add an unsigned preset. `f_auto,q_auto` makes Cloudinary serve
// WebP/AVIF automatically to browsers that support it, and `w_1600` caps huge photos for fast pages.

export const CLOUDINARY = {
  cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "",
  preset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "",
};

export const cloudinaryReady = () => Boolean(CLOUDINARY.cloudName && CLOUDINARY.preset);

/** Uploads one image and returns a CDN URL that auto-serves WebP at a sensible max width. Throws on failure. */
export async function uploadToCloudinary(file: File): Promise<string> {
  if (!cloudinaryReady()) throw new Error("Image upload isn't set up yet. Add your Cloudinary env vars to enable it.");
  if (!file.type.startsWith("image/")) throw new Error("That file isn't an image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Image is larger than 10 MB.");
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", CLOUDINARY.preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`, { method: "POST", body: form });
  if (!res.ok) throw new Error("Upload failed — check your Cloudinary preset is unsigned.");
  const data = (await res.json()) as { secure_url?: string };
  if (!data.secure_url) throw new Error("Upload failed — no URL returned.");
  return data.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_1600/");
}
