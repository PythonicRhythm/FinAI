import { flareState } from "@flare-ts/core";

export const CurrentUser = flareState<{ id: string; email: string }>(
  "CurrentUser",
);
