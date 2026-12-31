import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { apiClient } from "@/api/client";

export type ServerCall = {
  method: string;
  path: string;
  params: Record<string, unknown>;
  body: unknown;
  headers: Record<string, unknown>;
  timeout: number | undefined;
};

type Reply = {
  status: number;
  data?: unknown;
  headers?: Record<string, string>;
};
type Handler = (call: ServerCall) => Reply | Promise<Reply>;

let routes = new Map<string, Handler>();
let calls: ServerCall[] = [];

export const reply = (
  data?: unknown,
  headers?: Record<string, string>,
): Reply => ({ status: 200, data, headers });

export const fail = (status: number, message = `서버 메시지 ${status}`) => ({
  status,
  data: { message },
});

/** 응답 없이 끊긴 요청. */
export const offline = (): Reply => {
  throw new Error("offline");
};

/** `on("GET /user/me", …)`. 같은 경로를 다시 등록하면 바뀐다. */
export function on(route: string, handler: Handler | Reply) {
  routes.set(route, typeof handler === "function" ? handler : () => handler);
}

/** 차례대로 응답하고, 다 쓰면 마지막 응답을 반복한다. */
export function inOrder(...replies: (Reply | Handler)[]): Handler {
  let index = 0;
  return (call) => {
    const next = replies[Math.min(index, replies.length - 1)];
    index += 1;
    return typeof next === "function" ? next(call) : next;
  };
}

/** 응답 시점을 테스트에서 정한다. */
export function deferred() {
  let resolve!: (value: Reply) => void;
  const promise = new Promise<Reply>((done) => {
    resolve = done;
  });
  return { handler: () => promise, resolve };
}

export function callsTo(route: string) {
  return calls.filter((call) => `${call.method} ${call.path}` === route);
}

export function clearCalls() {
  calls = [];
}

function parseBody(data: unknown) {
  if (typeof data !== "string") {
    return data;
  }
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}

async function adapter(config: InternalAxiosRequestConfig) {
  const call: ServerCall = {
    method: (config.method ?? "get").toUpperCase(),
    path: config.url ?? "",
    params: config.params ?? {},
    body: parseBody(config.data),
    headers: { ...config.headers },
    timeout: config.timeout,
  };
  calls.push(call);

  const handler = routes.get(`${call.method} ${call.path}`);
  let result: Reply;
  if (!handler) {
    result = fail(
      404,
      `테스트에 등록하지 않은 요청: ${call.method} ${call.path}`,
    );
  } else {
    try {
      result = await handler(call);
    } catch {
      throw new AxiosError("Network Error", "ERR_NETWORK", config);
    }
  }

  const response = {
    status: result.status,
    statusText: "",
    data: result.data,
    headers: result.headers ?? {},
    config,
  };
  if (result.status >= 400) {
    throw new AxiosError(
      `Request failed with status code ${result.status}`,
      "ERR_BAD_RESPONSE",
      config,
      null,
      response,
    );
  }
  return response;
}

export function resetServer() {
  routes = new Map();
  calls = [];
  apiClient.defaults.adapter = adapter;
  axios.defaults.adapter = adapter;
}
