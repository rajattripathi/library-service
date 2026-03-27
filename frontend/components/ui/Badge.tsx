import clsx from "clsx";

type BadgeVariant = "active" | "returned" | "overdue" | "neutral";

const styles: Record<BadgeVariant, string> = {
  active: "bg-green-100 text-green-800",
  returned: "bg-gray-100 text-gray-700",
  overdue: "bg-red-100 text-red-800",
  neutral: "bg-blue-100 text-blue-800",
};

export function Badge({
  variant = "neutral",
  children,
}: {
  variant?: BadgeVariant;
  children: React.ReactNode;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[variant]
      )}
    >
      {children}
    </span>
  );
}
