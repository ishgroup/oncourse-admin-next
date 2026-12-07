import { classFill } from './classRules';

interface Props {
  enrolled: number;
  maximum: number | null;
  minimum: number | null;
  cancelled?: boolean;
  /** 'large' on a class's own page; 'small' in lists and tables. */
  size?: 'small' | 'large';
}

/**
 * How full a class is, drawn as one square per place (a bar for big classes), coloured by band.
 * The figure beside it stays as text: colour is never the only signal.
 */
export const FillStrip = ({ enrolled, maximum, minimum, cancelled, size = 'small' }: Props) => {
  const fill = classFill({ enrolled, maximum, minimum, cancelled });
  if (!fill || maximum === null) return null;
  const label = `${enrolled} of ${maximum} places filled, ${fill.words}`;
  return (
    <span className="fill" data-band={fill.band} data-size={size} role="img" aria-label={label} title={label}>
      {fill.squares
        ? Array.from({ length: maximum }, (_, index) => <span key={index} className={index < fill.filled ? 'fill-place fill-taken' : 'fill-place'} />)
        : <span className="fill-bar"><span style={{ width: `${Math.round((fill.filled / maximum) * 100)}%` }} /></span>}
    </span>
  );
};
