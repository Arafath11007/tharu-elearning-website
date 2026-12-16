import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/api/client";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Called by the API after a save in the admin. Every page is made again on its next visit. */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const given = request.headers.get("x-revalidate-secret");
  if (!secret || !given || !timingSafeEqual(digest(given), digest(secret))) {
    return Response.json({ error: "Wrong secret" }, { status: 401 });
  }
  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
  return Response.json({ revalidated: true });
}
