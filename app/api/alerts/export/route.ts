import { Readable } from "node:stream";
import { connection } from "next/server";
import { alertExportQuerySchema } from "@/features/alerts/schemas/export-query";
import { createAlertsExport } from "@/features/alerts/services/create-alerts-export";
import { zipChunks } from "@/features/recording-export/lib/zip-stream";
import { UnauthorizedError } from "@/lib/auth/session";

const HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

const attachment = (type: string, filename: string) => ({
  headers: {
    ...HEADERS,
    "Content-Type": type,
    "Content-Disposition": `attachment; filename="${filename}"`,
  },
});

export const GET = async (request: Request) => {
  await connection();
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = alertExportQuerySchema.safeParse({
    ...params,
    until: params.until ?? null,
  });
  if (!parsed.success) {
    return Response.json({ error: "Invalid export request" }, { status: 400 });
  }
  try {
    const result = await createAlertsExport(parsed.data);
    if (result.kind === "xlsx") {
      return new Response(
        Readable.toWeb(result.stream) as ReadableStream,
        attachment(
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          `${result.stem}.xlsx`,
        ),
      );
    }
    if (result.parts.length === 1) {
      return new Response(
        await result.parts[0].build(),
        attachment("application/pdf", `${result.stem}.pdf`),
      );
    }
    const iterator = zipChunks(
      result.parts.map((part) => ({
        name: part.name,
        open: async () => Readable.from([await part.build()]),
      })),
      "pdf",
    )[Symbol.asyncIterator]();
    return new Response(
      new ReadableStream<Uint8Array>({
        async pull(controller) {
          const { value, done } = await iterator.next();
          if (done) controller.close();
          else controller.enqueue(value);
        },
        async cancel() {
          await iterator.return?.(undefined);
        },
      }),
      attachment("application/zip", `${result.stem}.zip`),
    );
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[api/alerts/export]", error);
    return Response.json({ error: "Failed to export alarms" }, { status: 502 });
  }
};
