import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted">We couldn&apos;t find what you were looking for.</p>
      <Link href="/" className="btn-secondary">
        Back to home
      </Link>
    </div>
  );
}
