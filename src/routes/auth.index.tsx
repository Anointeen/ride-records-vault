import { createFileRoute, redirect } from "@tanstack/react-router";

/** Legacy /auth entry point — always lands on the dedicated Sign In screen. */
export const Route = createFileRoute("/auth/")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search["redirect"] === "string" ? (search["redirect"] as string) : undefined,
  }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/auth/sign-in", search, replace: true });
  },
});
