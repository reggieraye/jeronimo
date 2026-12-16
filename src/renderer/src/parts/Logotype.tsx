import mark from '../assets/jeronimo.png';

/**
 * The mark: the name written by hand. The picture holds only its shape, and the
 * ink of the page fills it, so one drawing serves every language.
 */
export function Logotype({ size = 'small' }: { size?: 'small' | 'large' | 'largest' }) {
  const shape = `url("${mark}")`;
  return <span className={`logotype ${size}`} role="img" aria-label="Jeronimo" style={{ maskImage: shape, WebkitMaskImage: shape }} />;
}
