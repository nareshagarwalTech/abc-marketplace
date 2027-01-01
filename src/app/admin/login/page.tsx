import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Staff sign-in" };

export default function AdminLoginPage() {
  return (
    <div className="max-w-sm space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Staff portal</h1>
        <p className="text-sm text-muted-foreground">
          For ABC Co staff. Demo: choose who you are; everyone shares one passcode.
        </p>
      </div>
      <LoginForm />
    </div>
  );
}
