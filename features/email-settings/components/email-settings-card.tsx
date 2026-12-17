"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailIcon, SendIcon, Trash2Icon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PasswordInput } from "@/components/shared/password-input";
import { ToggleCard } from "@/components/shared/toggle-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useFailureToast } from "@/hooks/use-failure-toast";
import {
  useEmailSettings,
  useEmailSettingsActions,
} from "../hooks/use-email-settings";
import {
  type Draft,
  draftSchema,
  toDraft,
  toPayload,
} from "../lib/edit-settings";
import type { EmailSettings } from "../types";

const Message = ({ children }: { children: string }) => (
  <p className="p-4 text-center text-xs text-muted-foreground">{children}</p>
);

const Form = ({ settings }: { settings: EmailSettings }) => {
  const formId = useId();
  const { save, clear, test, saveError, clearError, testError } =
    useEmailSettingsActions();
  const schema = useMemo(
    () => draftSchema(settings.hasPassword),
    [settings.hasPassword],
  );
  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<Draft>({
    resolver: zodResolver(schema),
    defaultValues: toDraft(settings),
  });
  const [testTo, setTestTo] = useState("");
  const [isClearing, setIsClearing] = useState(false);
  useFailureToast("Failed to save the email settings", [saveError]);
  useFailureToast("Failed to clear the email settings", [clearError]);
  const submit = handleSubmit((draft) => {
    const payload = toPayload(draft, settings);
    if (Object.keys(payload).length === 0) {
      reset(toDraft(settings));
      return;
    }
    save.mutate(payload, {
      onSuccess: (saved) => reset(toDraft(saved)),
    });
  });
  const testHint = !settings.isConfigured
    ? "Save the settings first to send a test email."
    : isDirty
      ? "The test uses the saved settings. Save your changes first."
      : null;
  const canTest = settings.isConfigured && testTo.trim() !== "" && !isDirty;
  return (
    <>
      <form id={formId} noValidate onSubmit={submit}>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.host}>
            <FieldLabel htmlFor={`${formId}-host`}>SMTP host</FieldLabel>
            <Input
              id={`${formId}-host`}
              placeholder="e.g. smtp.example.com"
              autoComplete="off"
              {...register("host")}
              aria-invalid={!!errors.host}
            />
            {errors.host && <FieldError>{errors.host.message}</FieldError>}
          </Field>
          <Field data-invalid={!!errors.port}>
            <FieldLabel htmlFor={`${formId}-port`}>Port</FieldLabel>
            <Input
              id={`${formId}-port`}
              inputMode="numeric"
              autoComplete="off"
              {...register("port")}
              aria-invalid={!!errors.port}
            />
            {errors.port && <FieldError>{errors.port.message}</FieldError>}
          </Field>
          <Field data-invalid={!!errors.username}>
            <FieldLabel htmlFor={`${formId}-username`}>Username</FieldLabel>
            <Input
              id={`${formId}-username`}
              placeholder="e.g. noreply@example.com"
              autoComplete="off"
              {...register("username")}
              aria-invalid={!!errors.username}
            />
            {errors.username && (
              <FieldError>{errors.username.message}</FieldError>
            )}
          </Field>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor={`${formId}-password`}>Password</FieldLabel>
            <PasswordInput
              id={`${formId}-password`}
              placeholder={
                settings.hasPassword
                  ? "Leave empty to keep the saved password"
                  : ""
              }
              autoComplete="new-password"
              {...register("password")}
              aria-invalid={!!errors.password}
            />
            {errors.password && (
              <FieldError>{errors.password.message}</FieldError>
            )}
          </Field>
          <Field data-invalid={!!errors.from} className="sm:col-span-2">
            <FieldLabel htmlFor={`${formId}-from`}>Sender</FieldLabel>
            <Input
              id={`${formId}-from`}
              placeholder="e.g. Samtek <noreply@example.com>"
              autoComplete="off"
              {...register("from")}
              aria-invalid={!!errors.from}
            />
            {errors.from && <FieldError>{errors.from.message}</FieldError>}
          </Field>
          <Controller
            control={control}
            name="isSecure"
            render={({ field }) => (
              <ToggleCard
                id={`${formId}-secure`}
                icon={<MailIcon />}
                label="Secure connection"
                description="Connect with TLS from the first byte, as on port 465."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <ToggleCard
                id={`${formId}-active`}
                icon={<SendIcon />}
                label="Send emails"
                description="A disabled email server keeps its settings but sends no emails."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </CardContent>
      </form>
      <CardFooter className="gap-2">
        {settings.isConfigured && (
          <Button
            type="button"
            variant="destructive"
            disabled={clear.isPending}
            onClick={() => setIsClearing(true)}
          >
            <Trash2Icon />
            Clear settings
          </Button>
        )}
        <div className="ml-auto flex gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={!isDirty || save.isPending}
            onClick={() => reset(toDraft(settings))}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={!isDirty || save.isPending}
          >
            {save.isPending ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </CardFooter>
      <Separator />
      <CardContent className="grid gap-2">
        <Field>
          <FieldLabel htmlFor={`${formId}-test`}>Test email</FieldLabel>
          <div className="flex gap-2">
            <Input
              id={`${formId}-test`}
              type="email"
              placeholder="e.g. officer@example.com"
              autoComplete="off"
              value={testTo}
              onChange={(event) => {
                setTestTo(event.target.value);
                test.reset();
              }}
            />
            <Button
              type="button"
              variant="secondary"
              disabled={!canTest || test.isPending}
              aria-describedby={testHint ? `${formId}-test-hint` : undefined}
              onClick={() => test.mutate(testTo.trim())}
            >
              <SendIcon />
              {test.isPending ? "Sending…" : "Send test email"}
            </Button>
          </div>
        </Field>
        {testHint && (
          <p
            id={`${formId}-test-hint`}
            className="text-xs text-muted-foreground"
          >
            {testHint}
          </p>
        )}
        {test.isSuccess && (
          <p className="text-xs text-muted-foreground">Test email sent.</p>
        )}
        {testError && <p className="text-xs text-destructive">{testError}</p>}
      </CardContent>
      <ConfirmDialog
        icon={Trash2Icon}
        variant="destructive"
        isOpen={isClearing}
        title="Clear this email server?"
        description="Emails stop being sent until new settings are saved."
        confirmLabel="Clear email server"
        onClose={() => setIsClearing(false)}
        onConfirm={() => {
          clear.mutate();
          setIsClearing(false);
        }}
      />
    </>
  );
};

export const EmailSettingsCard = () => {
  const { settings, isLoading, isForbidden, loadError } = useEmailSettings();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MailIcon className="size-4" />
          Email server
          {settings && !settings.isConfigured && (
            <Badge variant="secondary">Not set</Badge>
          )}
        </CardTitle>
        <CardDescription>
          The SMTP server the API sends alarm emails with, for all edge servers
        </CardDescription>
      </CardHeader>
      {isLoading && <Message>Loading…</Message>}
      {isForbidden && (
        <Message>
          You do not have permission to view the email settings.
        </Message>
      )}
      {loadError && !isForbidden && <Message>{loadError}</Message>}
      {settings && (
        <Form key={settings.updatedAt ?? "unset"} settings={settings} />
      )}
    </Card>
  );
};
