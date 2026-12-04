import type { Readable } from "node:stream";
import axios, { isAxiosError } from "axios";
import type { z } from "zod";
import { env } from "@/config/env";

export type EdgeTarget = {
  id: string;
  name: string;
  hostAddress: string | null;
  localHostAddress: string | null;
  webrtcUrl: string | null;
  webrtcUrlLocal: string | null;
};

export class EdgeError extends Error {
  constructor(
    readonly edgeId: string,
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

const http = axios.create({ timeout: env.EDGE_TIMEOUT_MS });

const baseUrl = (edge: EdgeTarget) => {
  const address = edge.localHostAddress || edge.hostAddress;
  if (!address) throw new EdgeError(edge.id, "Edge has no address");
  return /^https?:\/\//.test(address) ? address : `http://${address}`;
};

const bodyMessage = (data: unknown) => {
  const message = (data as { error?: { message?: unknown } } | null)?.error
    ?.message;
  return typeof message === "string" ? message : null;
};

const toEdgeError = (edge: EdgeTarget, error: unknown, isExposed = false) => {
  if (error instanceof EdgeError) return error;
  if (isAxiosError(error)) {
    if (error.response) {
      return new EdgeError(
        edge.id,
        (isExposed ? bodyMessage(error.response.data) : null) ??
          `Edge responded with ${error.response.status}`,
        error.response.status,
      );
    }
    return new EdgeError(
      edge.id,
      error.code === "ECONNABORTED" ? "Edge timed out" : "Edge unreachable",
    );
  }
  return new EdgeError(edge.id, "Invalid response from edge");
};

export const getFromEdge = async <S extends z.ZodType>(
  edge: EdgeTarget,
  path: string,
  schema: S,
  params?: Record<string, string | number>,
  options: { isExposed?: boolean; timeout?: number } = {},
): Promise<z.output<S>> => {
  try {
    const { data } = await http.get<unknown>(path, {
      baseURL: baseUrl(edge),
      params,
      timeout: options.timeout,
    });
    return schema.parse(data);
  } catch (error) {
    throw toEdgeError(edge, error, options.isExposed);
  }
};

export const getBinaryFromEdge = async (edge: EdgeTarget, path: string) => {
  try {
    const { data } = await http.get<ArrayBuffer>(path, {
      baseURL: baseUrl(edge),
      responseType: "arraybuffer",
    });
    return data;
  } catch (error) {
    throw toEdgeError(edge, error);
  }
};

export const postJsonToEdge = async <S extends z.ZodType>(
  edge: EdgeTarget,
  path: string,
  body: unknown,
  schema: S,
): Promise<z.output<S>> => {
  try {
    const { data } = await http.post<unknown>(path, body, {
      baseURL: baseUrl(edge),
    });
    return schema.parse(data);
  } catch (error) {
    throw toEdgeError(edge, error, true);
  }
};

export const getStreamFromEdge = async (edge: EdgeTarget, path: string) => {
  try {
    const { data, headers } = await http.get<Readable>(path, {
      baseURL: baseUrl(edge),
      responseType: "stream",
    });
    return { stream: data, headers };
  } catch (error) {
    throw toEdgeError(edge, error);
  }
};

export const postFormToEdge = async <S extends z.ZodType>(
  edge: EdgeTarget,
  path: string,
  form: FormData,
  schema: S,
): Promise<z.output<S>> => {
  try {
    const { data } = await http.post<unknown>(path, form, {
      baseURL: baseUrl(edge),
    });
    return schema.parse(data);
  } catch (error) {
    throw toEdgeError(edge, error, true);
  }
};

export const deleteFromEdge = async (edge: EdgeTarget, path: string) => {
  try {
    await http.delete(path, { baseURL: baseUrl(edge) });
  } catch (error) {
    throw toEdgeError(edge, error, true);
  }
};
