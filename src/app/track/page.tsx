import type { Metadata } from "next";
import { TrackForm } from "./track-form";

export const metadata: Metadata = { title: "Track my trade-in" };

export default function TrackPage() {
  return (
    <div className="max-w-xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Track my trade-in</h1>
        <p className="text-sm text-muted-foreground">
          Enter your quote reference and the email you used when you accepted.
        </p>
      </div>
      <TrackForm />
    </div>
  );
}
