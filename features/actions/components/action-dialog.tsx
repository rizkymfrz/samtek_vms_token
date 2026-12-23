"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImageIcon, PowerIcon, ShieldCheckIcon, ZapIcon } from "lucide-react";
import { type ReactNode, useId, useMemo } from "react";
import { Controller, type FieldPath, useForm, useWatch } from "react-hook-form";
import { DialogToggles } from "@/components/shared/dialog-toggles";
import { Pick } from "@/components/shared/pick";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogDivider,
  DialogFooter,
  DialogHeader,
  DialogSection,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  actionDraftSchema,
  type Draft,
  emptyDraft,
  toDraft,
} from "../lib/edit-action";
import { PROTOCOL_LABEL } from "../lib/protocols";
import type { ActionRecord, ActionServerOption } from "../types";

export type DialogTarget = "new" | ActionRecord | null;

const NO_SERVER = "none";

const PROTOCOL_ITEMS = Object.entries(PROTOCOL_LABEL).map(([value, label]) => ({
  value,
  label,
}));

const METHOD_ITEMS = ["GET", "POST", "PUT", "PATCH", "DELETE"].map((value) => ({
  value,
  label: value,
}));

const FORMAT_ITEMS = [
  { value: "json", label: "JSON" },
  { value: "text", label: "Text" },
];

const FUNCTION_ITEMS = [
  { value: "write_single_coil", label: "Write coil" },
  { value: "write_single_register", label: "Write register" },
];

const COIL_ITEMS = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

const Form = ({
  target,
  servers,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: "new" | ActionRecord;
  servers: ActionServerOption[];
  isPending: boolean;
  error: string | null;
  onSave: (draft: Draft, original: ActionRecord | null) => void | Promise<void>;
  onClose: () => void;
}) => {
  const editing = target === "new" ? null : target;
  const formId = useId();
  const schema = useMemo(() => actionDraftSchema(!!editing), [editing]);
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<Draft>({
    resolver: zodResolver(schema),
    defaultValues: editing ? toDraft(editing) : emptyDraft(),
  });
  const protocol = useWatch({ control, name: "protocol" });
  const modbusFunction = useWatch({ control, name: "function" });
  const clearHeaders = useWatch({ control, name: "clearHeaders" });
  const serverItems = [
    { value: NO_SERVER, label: "Select an edge server" },
    ...servers.map((server) => ({ value: server.id, label: server.name })),
  ];
  const text = (
    name: FieldPath<Draft>,
    label: string,
    options: { placeholder?: string; hint?: string; numeric?: boolean } = {},
  ) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`${formId}-${name}`}>{label}</FieldLabel>
      <Input
        id={`${formId}-${name}`}
        autoComplete="off"
        inputMode={options.numeric ? "numeric" : undefined}
        placeholder={options.placeholder}
        {...register(name)}
        aria-invalid={!!errors[name]}
      />
      {options.hint && <FieldDescription>{options.hint}</FieldDescription>}
      {errors[name] && <FieldError>{errors[name]?.message}</FieldError>}
    </Field>
  );
  const area = (
    name: "query" | "headers" | "bodyTemplate",
    label: string,
    options: { placeholder?: string; hint?: ReactNode } = {},
  ) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`${formId}-${name}`}>{label}</FieldLabel>
      <Textarea
        id={`${formId}-${name}`}
        spellCheck={false}
        rows={4}
        className="max-h-60 font-mono"
        placeholder={options.placeholder}
        {...register(name)}
        aria-invalid={!!errors[name]}
      />
      {options.hint && <FieldDescription>{options.hint}</FieldDescription>}
      {errors[name] && <FieldError>{errors[name]?.message}</FieldError>}
    </Field>
  );
  const pick = (
    name: "method" | "bodyFormat" | "function" | "value",
    label: string,
    items: { value: string; label: string }[],
    onChange?: (value: string) => void,
  ) => (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Pick
            label={label}
            items={items}
            value={String(field.value)}
            onChange={(value) => {
              field.onChange(value);
              onChange?.(value);
            }}
            className="w-full"
          />
        )}
      />
    </Field>
  );
  const toggle = (
    name: "includeImage" | "tlsVerify",
    icon: ReactNode,
    label: string,
    description: string,
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <ToggleCard
          id={`${formId}-${name}`}
          icon={icon}
          label={label}
          description={description}
          checked={field.value}
          onCheckedChange={field.onChange}
        />
      )}
    />
  );
  const savedHeaders = editing?.headerNames ?? [];
  return (
    <>
      <DialogHeader icon={ZapIcon}>
        <DialogTitle>{editing ? "Edit action" : "Add action"}</DialogTitle>
        <DialogDescription>
          {editing
            ? "Change the details of this action."
            : "Add a target that an edge server forwards alarms to."}
        </DialogDescription>
      </DialogHeader>
      <Separator />
      <DialogBody>
        <form
          id={formId}
          noValidate
          className="contents"
          onSubmit={handleSubmit((draft) => onSave(draft, editing))}
        >
          <DialogSection>
            {!editing && (
              <Field data-invalid={!!errors.serverId}>
                <FieldLabel>Edge server</FieldLabel>
                <Controller
                  control={control}
                  name="serverId"
                  render={({ field }) => (
                    <Pick
                      label="Edge server"
                      items={serverItems}
                      value={field.value ?? NO_SERVER}
                      onChange={(value) =>
                        field.onChange(value === NO_SERVER ? null : value)
                      }
                      className="w-full"
                    />
                  )}
                />
                {errors.serverId && (
                  <FieldError>{errors.serverId.message}</FieldError>
                )}
              </Field>
            )}
            {text("name", "Action name", { placeholder: "e.g. Ops webhook" })}
            <Field>
              <FieldLabel>Protocol</FieldLabel>
              <Controller
                control={control}
                name="protocol"
                render={({ field }) => (
                  <Pick
                    label="Protocol"
                    items={PROTOCOL_ITEMS}
                    value={field.value}
                    isDisabled={!!editing}
                    onChange={(value) =>
                      field.onChange(value as Draft["protocol"])
                    }
                    className="w-full"
                  />
                )}
              />
            </Field>
          </DialogSection>
          <DialogDivider />
          <DialogSection>
            {protocol === "modbus_tcp" ? (
              <>
                {text("host", "Host", { placeholder: "e.g. 192.168.1.50" })}
                {text("port", "Port", { numeric: true })}
                {text("unitId", "Unit ID", { numeric: true })}
                {pick("function", "Function", FUNCTION_ITEMS, (value) =>
                  setValue("value", value === "write_single_coil" ? "on" : "0"),
                )}
                {text("address", "Address", { numeric: true })}
                {modbusFunction === "write_single_coil"
                  ? pick("value", "Value", COIL_ITEMS)
                  : text("value", "Value", { numeric: true })}
                {text("pulseMs", "Pulse (ms)", {
                  numeric: true,
                  hint: "0 holds the value until you release it.",
                })}
                {modbusFunction === "write_single_register" &&
                  text("releaseValue", "Release value", { numeric: true })}
              </>
            ) : (
              <>
                {protocol === "http" && pick("method", "Method", METHOD_ITEMS)}
                {text("url", "URL", {
                  placeholder:
                    protocol === "http"
                      ? "e.g. https://ops.example.com/hooks/alarm"
                      : "e.g. wss://ops.example.com/alarms",
                  hint: "Credentials in the address are not allowed. Use a header.",
                })}
                {protocol === "http" &&
                  area("query", "Query (optional)", {
                    placeholder: "kind={{kind}}",
                  })}
                {area("headers", "Headers (optional)", {
                  placeholder: "Authorization: Bearer …",
                  hint: clearHeaders
                    ? "The saved headers are removed when you save."
                    : savedHeaders.length > 0
                      ? `Saved: ${savedHeaders.join(", ")}. Leave blank to keep them.`
                      : undefined,
                })}
                {savedHeaders.length > 0 && (
                  <Controller
                    control={control}
                    name="clearHeaders"
                    render={({ field }) => (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => field.onChange(!field.value)}
                      >
                        {field.value ? "Keep headers" : "Clear headers"}
                      </Button>
                    )}
                  />
                )}
                {pick("bodyFormat", "Body format", FORMAT_ITEMS)}
                {area("bodyTemplate", "Body template (optional)", {
                  hint: "Leave blank to send the alarm as it is.",
                })}
                {text("maxBodyBytes", "Maximum body size (bytes)", {
                  numeric: true,
                })}
              </>
            )}
            {text("timeoutSeconds", "Timeout (seconds)")}
            {error && <FieldError>{error}</FieldError>}
          </DialogSection>
        </form>
      </DialogBody>
      <DialogToggles>
        {protocol !== "modbus_tcp" && (
          <>
            {toggle(
              "includeImage",
              <ImageIcon />,
              "Include images",
              "Send the alarm images along with the alarm.",
            )}
            {toggle(
              "tlsVerify",
              <ShieldCheckIcon />,
              "Verify TLS certificate",
              "Turn off only for a self-signed certificate.",
            )}
          </>
        )}
        <Controller
          control={control}
          name="isEnabled"
          render={({ field }) => (
            <ToggleCard
              id={`${formId}-enabled`}
              icon={<PowerIcon />}
              label="Enabled"
              description="A disabled action is not sent any alarms."
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </DialogToggles>
      <Separator />
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form={formId} disabled={isPending}>
          {editing ? "Save" : "Add action"}
        </Button>
      </DialogFooter>
    </>
  );
};

export const ActionDialog = ({
  target,
  servers,
  isPending,
  error,
  onSave,
  onClose,
}: {
  target: DialogTarget;
  servers: ActionServerOption[];
  isPending: boolean;
  error: string | null;
  onSave: (draft: Draft, original: ActionRecord | null) => void | Promise<void>;
  onClose: () => void;
}) => {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="md">
        {target && (
          <Form
            key={target === "new" ? "new" : target.id}
            target={target}
            servers={servers}
            isPending={isPending}
            error={error}
            onSave={onSave}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
