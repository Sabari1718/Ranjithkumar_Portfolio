/** A heading with its last word in lime. */
export function Accented({ text }: { text: string }) {
  const at = text.trimEnd().lastIndexOf(" ");
  if (at < 0) return <span className="text-accent">{text}</span>;
  return (
    <>
      {text.slice(0, at)} <span className="text-accent">{text.slice(at + 1)}</span>
    </>
  );
}
