import type { ComponentProps } from "react";
import { FALLBACK_GROUP_ICON, GROUP_ICONS } from "../lib/group-icons";

export const GroupIcon = ({
  slug,
  ...props
}: { slug: string } & ComponentProps<"svg">) => {
  const Icon = GROUP_ICONS[slug] ?? FALLBACK_GROUP_ICON;
  return <Icon {...props} />;
};
