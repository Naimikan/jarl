'use client';

import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

import { BASE_COLORS, PALETTES } from '@/lib/colors';
import { setColorSelection } from './selection';

import './ColorOverview.css';

/** Every token at a glance. A shade opens in the explorer above. */
export const ColorOverview = () => (
  <div className="color-overview">
    <div className="color-overview__row">
      <p className="color-overview__name">base</p>
      <ul className="color-overview__base">
        {BASE_COLORS.map((color) => (
          <li key={color.name}>
            <span
              aria-hidden
              className="color-overview__swatch"
              style={{ backgroundColor: color.hex }}
            />
            <span>
              {color.name} <code>{color.hex}</code>
            </span>
          </li>
        ))}
      </ul>
    </div>

    {PALETTES.map((palette) => (
      <div className="color-overview__row" key={palette.name}>
        <p className="color-overview__name" id={`overview-${palette.name}`}>
          {palette.name}
        </p>
        <ul aria-labelledby={`overview-${palette.name}`} className="color-overview__shades">
          {palette.shades.map((shade) => (
            <li key={shade.step}>
              <Button
                aria-label={`${shade.name}, ${shade.hex}. Open in the explorer`}
                className="color-overview__shade"
                onClick={() => {
                  setColorSelection({ palette: palette.name, step: shade.step, focus: true });
                  document.getElementById('color-explorer')?.scrollIntoView({ block: 'start' });
                }}
                title={`${shade.name} ${shade.hex}`}
                {...buttonTheme({ variant: 'ghost' })}
              >
                <span
                  aria-hidden
                  className="color-overview__swatch"
                  style={{ backgroundColor: shade.hex }}
                />
              </Button>
            </li>
          ))}
        </ul>
      </div>
    ))}

    <div aria-hidden className="color-overview__row color-overview__steps">
      <span />
      <ul className="color-overview__shades">
        {PALETTES[0]?.shades.map((shade) => (
          <li key={shade.step}>{shade.step}</li>
        ))}
      </ul>
    </div>
  </div>
);
