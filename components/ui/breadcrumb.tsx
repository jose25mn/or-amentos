export function Breadcrumb({ items }: { items: string[] }) {
  return (
    <nav className="text-xs text-[var(--muted-foreground)]">
      {items.map((item, index) => (
        <span key={item}>
          {index > 0 ? " / " : ""}
          {item}
        </span>
      ))}
    </nav>
  );
}
