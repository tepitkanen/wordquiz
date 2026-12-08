/**
 * Bilingual label: Finnish part tagged lang="fi" so screen readers pronounce it correctly.
 * One wrapping span, so a flex parent (e.g. a button) lays it out as one item.
 */
export function Bi({ fi, en }: { fi: string; en: string }) {
  return (
    <span>
      <span lang="fi">{fi}</span> / {en}
    </span>
  );
}
