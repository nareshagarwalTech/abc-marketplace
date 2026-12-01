import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Admin sign-in" };

export default function AdminLoginPage() {
  return (
    <div className="max-w-sm space-y-6">
      <h1 className="text-2xl font-semibold">Admin sign-in</h1>
      <LoginForm />
    </div>
  );
}
