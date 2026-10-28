export function PlaceholderPage({ titulo }: { titulo: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center text-text-sec">
      <h2 className="mb-2 text-base font-semibold text-text">{titulo}</h2>
      <p className="text-[13px]">Em construção — chega na próxima fase.</p>
    </div>
  );
}