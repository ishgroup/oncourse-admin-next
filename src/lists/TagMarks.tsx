/**
 * A record's tags as small coloured marks beside its name. Colour alone is never the message: the marks
 * carry the tag names in words for screen readers and on hover, where the college's tags name them.
 */
export const TagMarks = ({ colours, names }: { colours: readonly string[]; names?: ReadonlyMap<string, readonly string[]> }) => {
  if (colours.length === 0) return null;
  const words = colours.map(colour => names?.get(colour)?.join(' or ')).filter((name): name is string => Boolean(name));
  const label = words.length > 0 ? `Tags: ${words.join(', ')}` : `${colours.length} ${colours.length === 1 ? 'tag' : 'tags'}`;
  return (
    <span className="tag-marks" role="img" aria-label={label} title={label}>
      {colours.map(colour => <span key={colour} className="tag-mark" style={{ background: colour }} />)}
    </span>
  );
};
