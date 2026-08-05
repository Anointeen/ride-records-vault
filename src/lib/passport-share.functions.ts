import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getSharedPassport = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ token: z.string().min(1).max(200) }).parse(data))
  .handler(async ({ data }) => {
    const { resolveSharedPassport } = await import("@/lib/passport-share.server");
    return resolveSharedPassport(data.token);
  });
