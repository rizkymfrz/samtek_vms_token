"use client";
import { useState } from "react";

export type ExportSelection = { start: number; end: number };

export const useExportSelection = () => {
  const [isSelecting, setIsSelecting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selection, setSelection] = useState<ExportSelection | null>(null);
  return {
    isSelecting,
    selection,
    isOpen,
    open: () => setIsOpen(true),
    select: setSelection,
    start: () => setIsSelecting(true),
    stop: () => {
      setIsSelecting(false);
      setIsOpen(false);
      setSelection(null);
    },
  };
};
