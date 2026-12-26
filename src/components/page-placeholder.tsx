export function PagePlaceholder({ section, title }: { section: string; title: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-muted-foreground text-sm">{section}</p>
        <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
      </div>
      <div className="text-muted-foreground rounded-xl border border-dashed p-12 text-center text-sm">
        This screen has not been built yet.
      </div>
    </div>
  );
}
