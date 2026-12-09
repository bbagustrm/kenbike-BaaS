import { AdminContentSkeleton } from "@/features/admin";

/**
 * Per-page Suspense boundary: the admin layout's Suspense does not apply to
 * navigation between admin pages (the layout stays mounted).
 */
export default function Loading() {
  return <AdminContentSkeleton />;
}
