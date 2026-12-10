import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

type BeforeUserCreatedEvent = {
  user?: {
    app_metadata?: {
      provider?: string;
    };
  };
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return json({ error: { message: "Method not allowed." } }, 405);
  }

  const rawSecret = Deno.env.get("BEFORE_USER_CREATED_HOOK_SECRET");
  if (!rawSecret) {
    // Fail closed: never allow account creation if hook verification is not configured.
    return json({ error: { message: "Signup security hook is not configured." } }, 500);
  }

  const payload = await req.text();
  const secret = rawSecret.replace(/^v1,whsec_/, "");
  const headers = Object.fromEntries(req.headers);
  const webhook = new Webhook(secret);

  try {
    const event = webhook.verify(payload, headers) as BeforeUserCreatedEvent;
    const provider = event.user?.app_metadata?.provider;

    if (provider === "google") {
      return json(
        {
          error: {
            http_code: 403,
            message:
              "Google sign-in is available only for an existing TaskBuddy Customer account. Complete mobile-verified signup first, then link Google.",
          },
        },
        403,
      );
    }

    // Other account-creation flows are unchanged.
    return json({});
  } catch {
    // Invalid webhook signature or payload: reject the request.
    return json({ error: { message: "Invalid Auth hook signature or payload." } }, 400);
  }
});
