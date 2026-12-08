import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { PreviewResult } from "../types";

export const TemplatePreview = ({
  result,
  isLoading,
}: {
  result: PreviewResult | null;
  isLoading: boolean;
}) => {
  return (
    <div className="flex min-h-96 flex-1 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium">Preview</span>
        {isLoading && <Spinner className="size-3.5" />}
      </div>
      {result ? (
        <>
          <Input readOnly aria-label="Subject preview" value={result.subject} />
          <iframe
            sandbox=""
            title="Email preview"
            srcDoc={result.html}
            className="min-h-80 w-full flex-1 rounded border bg-card"
          />
          <p className="text-xs text-muted-foreground">
            The preview shows a sample alarm with high risk and both images.
          </p>
        </>
      ) : (
        <p className="flex flex-1 items-center justify-center rounded border p-4 text-center text-xs text-muted-foreground">
          Write a subject and a body to see the email.
        </p>
      )}
    </div>
  );
};
