import type { Profile } from "./api/client";

/** Links to his experience and certificates show only once there is something real to read. */
export const hasRecord = ({ milestones, credentials }: Pick<Profile, "milestones" | "credentials">) =>
  [...milestones, ...credentials].some((entry) => !entry.is_placeholder);
