// Serves /api/* from the Express app on hosts that only run Next.js, such as Vercel, where
// server/index.ts (the custom server) never starts. Locally the custom server answers /api
// before Next.js sees it, so this route isn't reached there.
import type { NextApiRequest, NextApiResponse } from "next";
import { createApp } from "../../server/app.ts";

const app = createApp();

export const config = {
  // Express parses bodies itself (express.json in server/routes) and always sends a response.
  api: { bodyParser: false, externalResolver: true },
};

// Next.js adds its own status/send/json/redirect to the response. Remove them so Express's
// versions (on the prototype Express installs) behave exactly as they do on the custom server.
const NEXT_RESPONSE_HELPERS = ["status", "send", "json", "redirect"] as const;

export default function handler(req: NextApiRequest, res: NextApiResponse): Promise<void> {
  for (const helper of NEXT_RESPONSE_HELPERS) delete (res as Partial<NextApiResponse>)[helper];

  // Keep the function alive until Express has finished the response.
  return new Promise((resolve) => {
    res.once("close", () => resolve());
    app(req, res);
  });
}
