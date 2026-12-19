import { sanitizeAttribution } from "./handler.ts";
Deno.test(
  "fanlink attribution never stores private or unapproved query fields",
  () => {
    const result = sanitizeAttribution({
      utm_source: "tiktok",
      email: "private",
      redirect: "https://evil.test",
      navigation_kind: "auto_redirect",
    });
    if (
      JSON.stringify(result) !==
      JSON.stringify({ utm_source: "tiktok", navigation_kind: "auto_redirect" })
    )
      throw new Error("Attribution validation failed");
  },
);
