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
 * How full a class is, as the design system's capacity bar (Table note: "capacity is an oc-progress bar").
 * Chosen over the coloured squares on 9 December 2026 (decision 64). The figure beside it stays as text, and the
 * bar's name says whether the class is below its minimum, so colour is never the only signal.
 */
export const FillStrip = ({ enrolled, maximum, minimum, cancelled, size = 'small' }: Props) => {
  const fill = classFill({ enrolled, maximum, minimum, cancelled });
  if (!fill || maximum === null) return null;
  const label = `${enrolled} of ${maximum} places filled, ${fill.words}`;
  return (
    <span className="oc-progress fill" data-band={fill.band} data-size={size} role="img" aria-label={label} title={label}>
      <span className="oc-progress__track"><span className="oc-progress__fill" style={{ width: `${Math.min(100, Math.round((fill.filled / maximum) * 100))}%` }} /></span>
    </span>
  );
};
