import type { CSSProperties, RefObject } from 'react';
import type { Figure, LoadedPack, Spot } from '../../../shared/types';
import { artUrl } from '../screens/Landing';

const turned = (spot: Spot, dx: number, dy: number): [number, number] => {
  const angle = ((spot.tilt ?? 0) * Math.PI) / 180;
  return [spot.x + dx * Math.cos(angle) - dy * Math.sin(angle), spot.y + dx * Math.sin(angle) + dy * Math.cos(angle)];
};

/** The lower lip and chin: everything under the line of the mouth, as a shape to cut from the picture. */
function jaw(mouth: Spot): string {
  const points: [number, number][] = [turned(mouth, -mouth.rx, 0), turned(mouth, mouth.rx, 0)];
  for (let i = 1; i < 12; i += 1) {
    const a = (Math.PI * i) / 12;
    points.push(turned(mouth, mouth.rx * Math.cos(a), mouth.ry * 2.4 * Math.sin(a)));
  }
  return `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(', ')})`;
}

/** A closed lid is the cheek just under the eye, moved up over it, so that it has the texture of the print. */
function lid(eye: Spot): CSSProperties {
  const drop = eye.ry * 2.4;
  return { clipPath: `ellipse(${eye.rx}% ${eye.ry}% at ${eye.x}% ${eye.y + drop}%)`, transform: `translateY(${-drop}%)` };
}

const box = (spot: Spot): CSSProperties => ({
  left: `${spot.x - spot.rx}%`,
  top: `${spot.y - spot.ry}%`,
  width: `${spot.rx * 2}%`,
  height: `${spot.ry * 2}%`,
  rotate: `${spot.tilt ?? 0}deg`,
});

/**
 * The conversation partner: a bust cut from an old print, which sways slightly,
 * blinks, and opens its mouth with the loudness of the voice. The loudness is
 * set on the element as --open, so that speaking does not redraw the page.
 */
export function Character({ pack, figure, element }: { pack: LoadedPack; figure: Figure; element: RefObject<HTMLDivElement | null> }) {
  const record = pack.art.find((a) => a.id === figure.art);
  if (!record) return null;
  const url = artUrl(pack, record.id);
  return (
    <figure className="character-figure">
      <div className="character" ref={element}>
        <div className="character-sway">
          <img src={url} alt={record.caption[0]} />
          <span className="character-mouth" style={box({ ...figure.mouth, rx: figure.mouth.rx * 0.8 })} />
          <img src={url} alt="" className="character-jaw" style={{ clipPath: jaw(figure.mouth) }} />
          {figure.eyes.map((eye, i) => (
            <span key={i} className="character-lid">
              <img src={url} alt="" style={lid(eye)} />
              <span className="character-lash" style={box(eye)} />
            </span>
          ))}
        </div>
      </div>
      <figcaption>
        <p className="t-gloss">{record.caption[0]}</p>
      </figcaption>
    </figure>
  );
}
