import Image from "next/image";
import type { Profile } from "@/lib/api/client";

type Props = Pick<Profile, "photo_url" | "photo_alt" | "photo_is_placeholder"> & { sizes: string; eager?: boolean };

export function TeacherPhoto({ photo_url, photo_alt, photo_is_placeholder, sizes, eager }: Props) {
  if (!photo_url) {
    return (
      <div className="relative grid aspect-4/5 place-items-center border border-control bg-cobalt-wash">
        <svg className="absolute inset-0 size-full stroke-rule" viewBox="0 0 4 5" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M0 0 4 5M4 0 0 5" fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
        <p className="type-small relative bg-cobalt-wash px-2 py-1">Photo of Rajesh goes here</p>
      </div>
    );
  }
  return (
    <div className="relative isolate aspect-4/5 overflow-hidden bg-cobalt-wash">
      <Image
        src={photo_url}
        alt={photo_is_placeholder ? "Placeholder portrait, not Rajesh" : (photo_alt ?? "")}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        // Only /media files go through the image optimiser. The admin may also hold a full address.
        unoptimized={!photo_url.startsWith("/media/")}
        className="object-cover object-[50%_20%] mix-blend-multiply contrast-[1.08] grayscale forced-colors:mix-blend-normal forced-colors:filter-none"
      />
      {photo_is_placeholder ? (
        <p className="type-small absolute bottom-0 left-0 bg-paper px-2 py-1">Placeholder photo</p>
      ) : null}
    </div>
  );
}
