"use client";
import Image from "next/image";
import { useState } from "react";
import { DetailLabel } from "@/components/shared/detail-fields";

export const AlertPlate = ({ src }: { src: string }) => {
  const [hasFailed, setHasFailed] = useState(false);
  if (hasFailed) return null;
  return (
    <div className="mt-4 flex flex-col gap-2">
      <DetailLabel>Plate</DetailLabel>
      <div className="relative h-20 w-fit overflow-hidden border bg-sidebar">
        <Image
          src={src}
          alt="Plate"
          width={240}
          height={80}
          unoptimized
          className="h-full w-auto object-contain"
          onError={() => setHasFailed(true)}
        />
      </div>
    </div>
  );
};
