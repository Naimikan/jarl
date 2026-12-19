'use client';

import { type KeyboardEvent, useEffect, useId, useRef } from 'react';

import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

import { CopyButton } from '@/components/ui/CopyButton';
import {
  BASE_COLORS,
  contrastLevel,
  contrastRatio,
  PALETTES,
  type PaletteName,
  readableOn,
} from '@/lib/colors';
import { setColorSelection, useColorSelection } from './selection';

import './ColorExplorer.css';

/** The index to move to for a roving-tabindex key, or undefined for other keys. */
const nextIndex = (key: string, index: number, length: number, vertical = false) => {
  const previous = vertical ? ['ArrowLeft', 'ArrowUp'] : ['ArrowLeft'];
  const next = vertical ? ['ArrowRight', 'ArrowDown'] : ['ArrowRight'];

  if (previous.includes(key)) {
    return (index - 1 + length) % length;
  }

  if (next.includes(key)) {
    return (index + 1) % length;
  }

  if (key === 'Home') {
    return 0;
  }

  return key === 'End' ? length - 1 : undefined;
};

const Contrast = ({ hex, against }: { hex: string; against: (typeof BASE_COLORS)[number] }) => {
  const ratio = contrastRatio(hex, against.hex);
  const level = contrastLevel(ratio);

  return (
    <div className="color-detail__contrast-row">
      <dt>
        <span aria-hidden className="color-detail__dot" style={{ backgroundColor: against.hex }} />
        With {against.name}
      </dt>
      <dd>
        <span className="color-detail__ratio">{ratio.toFixed(2)}:1</span>
        <span className="color-detail__level">{level ?? 'Fails AA'}</span>
      </dd>
    </div>
  );
};

/**
 * Pick a palette (tabs) and a shade (radio group) and see its value, contrast and CSS variable, plus
 * Jarl buttons in that palette.
 */
export const ColorExplorer = () => {
  const { palette: paletteName, step, focus } = useColorSelection();
  const id = useId();
  const tabRefs = useRef<Partial<Record<PaletteName, HTMLButtonElement | null>>>({});
  const shadeRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const palette =
    PALETTES.find((each) => each.name === paletteName) ?? (PALETTES[0] as (typeof PALETTES)[0]);
  const shade =
    palette.shades.find((each) => each.step === step) ??
    (palette.shades[0] as (typeof palette.shades)[0]);
  const textColor = readableOn(shade.hex);

  // Selected from the "All colors" overview: bring the explorer into view on the chosen shade.
  useEffect(() => {
    if (focus) {
      shadeRefs.current[step]?.focus({ preventScroll: true });
    }
  }, [focus, step]);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = PALETTES.findIndex((each) => each.name === paletteName);
    const target = nextIndex(event.key, index, PALETTES.length);

    if (target !== undefined) {
      event.preventDefault();
      const name = (PALETTES[target] as (typeof PALETTES)[0]).name;
      setColorSelection({ palette: name });
      tabRefs.current[name]?.focus();
    }
  };

  const handleShadeKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = palette.shades.findIndex((each) => each.step === step);
    const target = nextIndex(event.key, index, palette.shades.length, true);

    if (target !== undefined) {
      event.preventDefault();
      const next = (palette.shades[target] as (typeof palette.shades)[0]).step;
      setColorSelection({ step: next });
      shadeRefs.current[next]?.focus();
    }
  };

  return (
    <div className="color-explorer" id="color-explorer">
      <div aria-label="Palettes" className="color-explorer__tabs" role="tablist">
        {PALETTES.map((each) => (
          <Button
            aria-controls={`${id}-panel`}
            aria-selected={each.name === paletteName}
            className="color-explorer__tab"
            id={`${id}-${each.name}-tab`}
            key={each.name}
            onClick={() => setColorSelection({ palette: each.name })}
            onKeyDown={handleTabKeyDown}
            ref={(element) => {
              tabRefs.current[each.name] = element;
            }}
            role="tab"
            tabIndex={each.name === paletteName ? 0 : -1}
            {...buttonTheme({ variant: 'ghost' })}
          >
            <span
              aria-hidden
              className="color-explorer__tab-dot"
              style={{ backgroundColor: each.shades.find((s) => s.step === '500')?.hex }}
            />
            {each.name}
          </Button>
        ))}
      </div>

      <div
        aria-labelledby={`${id}-${paletteName}-tab`}
        className="color-explorer__panel"
        id={`${id}-panel`}
        role="tabpanel"
      >
        <div
          aria-label={`${palette.name} shades`}
          className="color-explorer__shades"
          role="radiogroup"
        >
          {palette.shades.map((each) => (
            <Button
              aria-checked={each.step === step}
              aria-label={each.name}
              className="color-explorer__shade"
              key={each.step}
              onClick={() => setColorSelection({ step: each.step })}
              onKeyDown={handleShadeKeyDown}
              ref={(element) => {
                shadeRefs.current[each.step] = element;
              }}
              role="radio"
              tabIndex={each.step === step ? 0 : -1}
              {...buttonTheme({ variant: 'ghost' })}
            >
              <span
                aria-hidden
                className="color-explorer__swatch"
                style={{ backgroundColor: each.hex }}
              />
              <span aria-hidden>{each.step}</span>
            </Button>
          ))}
        </div>

        <div className="color-detail">
          <div
            className="color-detail__sample"
            style={{ backgroundColor: shade.hex, color: textColor.hex }}
          >
            <span className="color-detail__sample-text">Aa</span>
            <span className="color-detail__sample-caption">{textColor.name} text</span>
          </div>

          <div className="color-detail__info">
            <p className="color-detail__name">{shade.name}</p>
            <p className="color-detail__hex">{shade.hex}</p>
            <dl className="color-detail__contrast">
              {BASE_COLORS.map((base) => (
                <Contrast against={base} hex={shade.hex} key={base.name} />
              ))}
            </dl>
          </div>

          <div className="color-detail__tokens">
            <p className="color-detail__label">CSS variable</p>
            <div className="color-detail__token">
              <code>{`var(${shade.cssVariable})`}</code>
              <CopyButton getText={() => `var(${shade.cssVariable})`} />
            </div>
            <p className="color-detail__label">JavaScript</p>
            <div className="color-detail__token">
              <code>{`colors.${palette.name}[${shade.step}]`}</code>
              <CopyButton getText={() => `colors.${palette.name}[${shade.step}]`} />
            </div>
          </div>
        </div>

        <div className="color-explorer__preview">
          <p className="color-detail__label">Buttons with data-color="{palette.name}"</p>
          <div className="color-explorer__buttons">
            <Button {...buttonTheme({ color: palette.name })}>Solid</Button>
            <Button {...buttonTheme({ color: palette.name, variant: 'outline' })}>Outline</Button>
            <Button {...buttonTheme({ color: palette.name, variant: 'ghost' })}>Ghost</Button>
            <Button disabled {...buttonTheme({ color: palette.name })}>
              Disabled
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
