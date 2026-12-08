'use client';

import { useState } from 'react';

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  const src = images[active] ?? '/placeholder.svg';
  return (
    <div className="stack">
      {/* Plain <img> keeps vendor-hosted images working without a loader config. */}
      <img
        src={src}
        alt={alt}
        style={{ width: '100%', borderRadius: 12, aspectRatio: '1', objectFit: 'cover' }}
      />
      <div style={{ display: 'flex', gap: 8 }}>
        {images.map((img, i) => (
          <button
            key={img}
            onClick={() => setActive(i)}
            style={{
              border: i === active ? '2px solid var(--brand)' : '1px solid var(--line)',
              padding: 0,
              borderRadius: 8,
            }}
            aria-label={`Image ${i + 1}`}
          >
            <img
              src={img}
              alt=""
              width={64}
              height={64}
              style={{ borderRadius: 6, display: 'block' }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
