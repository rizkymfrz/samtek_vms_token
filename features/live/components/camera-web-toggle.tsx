import { GlobeIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CAMERA_WEB_ENABLED } from "@/config/camera-web";

export const CameraWebToggle = ({ id }: { id: string }) => {
  if (!CAMERA_WEB_ENABLED) return null;
  return (
    <Button
      variant="secondary"
      size="icon-sm"
      aria-label="Open camera web page"
      title="Open camera web page"
      nativeButton={false}
      render={<Link href={`/cameras/${id}/web`} />}
    >
      <GlobeIcon />
    </Button>
  );
};
