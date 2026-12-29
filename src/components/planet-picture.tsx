import type { CSSProperties } from 'react';

import { SIZES, type View } from '@/lib/views';

type Props = { slug: string; name: string; view: View };

/** The planet, whole or cut open, or with a pin that shows its ground. */
export const PlanetPicture = ({ slug, name, view }: Props) => {
  const [phone, tablet, desk] = SIZES[slug] ?? [173, 285, 450];
  return (
    <div
      className="planet"
      style={{ '--phone': `${phone}px`, '--tablet': `${tablet}px`, '--desk': `${desk}px` } as CSSProperties}
    >
      {/* oxlint-disable-next-line nextjs/no-img-element -- a drawing has nothing to optimise */}
      <img
        key={view === 'structure' ? 'inside' : 'whole'}
        src={`/planets/${slug}${view === 'structure' ? '-inside' : ''}.svg`}
        alt={name}
        width={desk}
        height={desk}
        className="planet-body"
      />
      {view === 'surface' && (
        // oxlint-disable-next-line nextjs/no-img-element -- already the size it is shown at
        <img src={`/planets/${slug}-surface.webp`} alt="" width={163} height={199} className="planet-pin" />
      )}
    </div>
  );
};
