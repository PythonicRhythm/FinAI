import type { JsonValue } from "@flare-ts/lib/schema";

export function serialize<T>(data: T): JsonValue {
  return JSON.parse(JSON.stringify(data)) as JsonValue;
}
