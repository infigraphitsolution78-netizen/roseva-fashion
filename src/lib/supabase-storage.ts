// Supabase Storage server-side upload/delete for the roseva-media bucket.
// All calls are server-only — the secret key never reaches the client.

export function storageConfigured(): boolean {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY && process.env.SUPABASE_STORAGE_BUCKET);
}

function headers() {
  return {
    apikey: process.env.SUPABASE_SECRET_KEY!,
    Authorization: `Bearer ${process.env.SUPABASE_SECRET_KEY}`,
  };
}

function publicUrl(path: string): string {
  const base = process.env.SUPABASE_URL!.replace(/\/$/, "");
  const bucket = process.env.SUPABASE_STORAGE_BUCKET!;
  return `${base}/storage/v1/object/public/${bucket}/${path}`;
}

export async function uploadToStorage(
  file: File,
  folder: string
): Promise<{ url: string; path: string }> {
  if (!storageConfigured()) throw new Error("Supabase Storage is not configured");
  const bucket = process.env.SUPABASE_STORAGE_BUCKET!;
  const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

  const res = await fetch(`${process.env.SUPABASE_URL}/storage/v1/object/${bucket}/${path}`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" },
    body: file,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Storage upload failed: ${res.status} ${text.slice(0, 200)}`);
  }
  return { url: publicUrl(path), path };
}

export async function deleteFromStorage(path: string): Promise<void> {
  if (!storageConfigured() || !path) return;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET!;
  await fetch(`${process.env.SUPABASE_URL}/storage/v1/object/${bucket}/${path}`, {
    method: "DELETE",
    headers: headers(),
  }).catch(() => {});
}
