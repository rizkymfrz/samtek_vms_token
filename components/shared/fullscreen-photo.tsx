"use client";
import Image from "next/image";
import { type ReactNode, useRef } from "react";
import { FullscreenToggle } from "@/components/shared/fullscreen-toggle";
import { useFullscreen } from "@/hooks/use-fullscreen";

export const FullscreenPhoto = ({
  src,
  alt,
  children,
}: {
  src: string | null;
  alt: string;
  children: ReactNode;
}) => {
  const root = useRef<HTMLDivElement>(null);
  const { isFullscreen, toggle } = useFullscreen(root);
  return (
    <div ref={root} className="relative [&:fullscreen]:bg-background">
      {children}
      {src && isFullscreen && (
        <div className="absolute inset-0 bg-background">
          <Image
            src={src}
            alt={alt}
            fill
            unoptimized
            sizes="100vw"
            className="object-contain"
          />
        </div>
      )}
      {src && (
        <div className="absolute top-2 right-2">
          <FullscreenToggle isFullscreen={isFullscreen} onToggle={toggle} />
        </div>
      )}
    </div>
  );
};
