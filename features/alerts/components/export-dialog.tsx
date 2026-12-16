"use client";
import { DownloadIcon, LoaderIcon } from "lucide-react";
import { useId, useState } from "react";
import { Pick } from "@/components/shared/pick";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogSection,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useExportAlerts } from "../hooks/use-export-alerts";
import {
  ALERT_EXPORT_EXCEL_IMAGE_MAX_ROWS,
  ALERT_EXPORT_PDF_PART_ROWS,
  type AlertExportFilters,
  type AlertExportFormat,
  NOTE_MAX_LENGTH,
} from "../schemas/export-query";

const FORMAT_ITEMS = [
  { value: "xlsx", label: "Excel" },
  { value: "pdf", label: "PDF" },
];

const DEFAULT_NOTE = "Please review the alarms in this report.";

const ExportForm = ({
  count,
  query,
  onClose,
}: {
  count: number;
  query: AlertExportFilters;
  onClose: () => void;
}) => {
  const formId = useId();
  const [format, setFormat] = useState<AlertExportFormat>("xlsx");
  const [note, setNote] = useState(DEFAULT_NOTE);
  const exporter = useExportAlerts(onClose);
  const isSplit = format === "pdf" && count > ALERT_EXPORT_PDF_PART_ROWS;
  const hasNoImages =
    format === "xlsx" && count > ALERT_EXPORT_EXCEL_IMAGE_MAX_ROWS;
  return (
    <DialogContent size="sm">
      <DialogHeader icon={DownloadIcon}>
        <DialogTitle>Export alarms</DialogTitle>
        <DialogDescription>
          Download the alarms that match the filters as an Excel or PDF file.
        </DialogDescription>
      </DialogHeader>
      <Separator />
      <DialogBody>
        <DialogSection>
          <Field>
            <FieldLabel>Format</FieldLabel>
            <Pick
              label="Format"
              items={FORMAT_ITEMS}
              value={format}
              onChange={(next) => setFormat(next as AlertExportFormat)}
              isDisabled={exporter.isPending}
              className="w-full"
            />
            {hasNoImages && (
              <FieldDescription>
                {`An Excel file with more than ${ALERT_EXPORT_EXCEL_IMAGE_MAX_ROWS.toLocaleString("en-US")} alarms is downloaded without the logo and snapshots.`}
              </FieldDescription>
            )}
            {isSplit && (
              <FieldDescription>
                {`A PDF holds up to ${ALERT_EXPORT_PDF_PART_ROWS} alarms, so this export is downloaded as a zip of PDF files.`}
              </FieldDescription>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${formId}-note`}>Note</FieldLabel>
            <Textarea
              id={`${formId}-note`}
              value={note}
              maxLength={NOTE_MAX_LENGTH}
              placeholder="e.g. Please review the high-risk alarms."
              disabled={exporter.isPending}
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
        </DialogSection>
      </DialogBody>
      <Separator />
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={count === 0 || exporter.isPending}
          onClick={() => exporter.mutate({ query, format, note })}
        >
          {exporter.isPending ? (
            <LoaderIcon className="animate-spin" />
          ) : (
            <DownloadIcon />
          )}
          Export
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

export const ExportDialog = ({
  open,
  onOpenChange,
  ...form
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  query: AlertExportFilters;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <ExportForm {...form} onClose={() => onOpenChange(false)} />
  </Dialog>
);
