import Link from "next/link";
import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  actionLabel = "Log your first trade",
  actionHref = "/trades/new",
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="empty-state card">
      {icon}
      <h3>{title}</h3>
      <p className="max-w-sm text-sm leading-relaxed">{description}</p>
      <Link href={actionHref} className="btn btn-primary mt-5">
        {actionLabel}
      </Link>
    </div>
  );
}
