import { LifeBuoy } from "lucide-react";
import { connection } from "next/server";
import { getEnv } from "@/lib/env";

/** Header "Help" link to the customer help chat. Renders nothing when HELP_CHAT_URL is unset. */
export async function HelpLink() {
  // Read the env per request so each deployment's URL is used, not the value present at build time.
  await connection();
  const url = getEnv().HELP_CHAT_URL;
  if (!url) return null;

  return (
    <li>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="nav-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <LifeBuoy size={15} aria-hidden="true" />
        Help<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </li>
  );
}
