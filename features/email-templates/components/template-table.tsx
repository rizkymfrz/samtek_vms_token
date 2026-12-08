import {
  EllipsisIcon,
  MailIcon,
  PowerIcon,
  Trash2Icon,
  TypeIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  analyticLabel,
  useAnalyticDirectory,
} from "@/features/analytic-catalog";
import { kindLabel } from "../lib/describe-template";
import type { TemplateRecord } from "../types";

export const TemplateTable = ({
  templates,
  isToggling,
  onSelect,
  onToggle,
  onDelete,
}: {
  templates: TemplateRecord[];
  isToggling: boolean;
  onSelect: (template: TemplateRecord) => void;
  onToggle: (template: TemplateRecord) => void;
  onDelete: (template: TemplateRecord) => void;
}) => {
  const catalog = useAnalyticDirectory();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead icon={MailIcon}>Template</TableHead>
          <TableHead icon={TypeIcon}>Subject</TableHead>
          <TableHead icon={PowerIcon}>Active</TableHead>
          <TableHead icon={EllipsisIcon} className="text-right">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {templates.map((template) => {
          const name = analyticLabel(catalog, template.analyticId);
          return (
            <TableRow
              key={template.id}
              tabIndex={0}
              onClick={() => onSelect(template)}
              onKeyDown={(event) =>
                event.target === event.currentTarget &&
                event.key === "Enter" &&
                onSelect(template)
              }
              className="cursor-pointer outline-none focus-visible:bg-muted"
            >
              <TableCell>
                <div className="flex flex-col items-start gap-1">
                  <span className="font-medium">{name}</span>
                  <Badge variant="secondary">{kindLabel(template.kind)}</Badge>
                </div>
              </TableCell>
              <TableCell className="max-w-96 truncate text-muted-foreground">
                {template.subjectTemplate}
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                <Switch
                  checked={template.isActive}
                  disabled={isToggling}
                  aria-label={`Turn the ${name} template on or off`}
                  onCheckedChange={() => onToggle(template)}
                />
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="destructive"
                    size="icon"
                    aria-label={`Delete the ${name} template`}
                    title={`Delete the ${name} template`}
                    onClick={() => onDelete(template)}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
