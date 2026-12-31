'use client';

import { IconCheck } from '@tabler/icons-react';
import { type CSSProperties, type KeyboardEvent, memo, useCallback, useRef, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import { CopyButton } from '@/components/ui/CopyButton';
import {
  BASE_COLORS,
  COLORS,
  type ColorUse,
  contrastRatio,
  formatRatio,
  getLargeTextExample,
  getUse,
  PALETTES,
  readableOn,
  type Shade,
} from '@/lib/colors';
import { hasModifier } from '@/lib/tabs';

import './ColorExplorer.css';

const USES: Record<ColorUse, string> = {
  text: 'Text',
  large: 'Large text, icons',
  none: 'Not for text',
};

const STEPS = PALETTES[0]?.shades.map(({ step }) => step) ?? [];

interface Row {
  cells: { column: number; shade: Shade }[];
  name: string;
}

/** `white` is over the lightest shades and `black` over the darkest. */
const BASE_ROW: Row = {
  name: 'base',
  cells: BASE_COLORS.map((shade, index) => ({
    column: index === 0 ? 0 : STEPS.length - 1,
    shade,
  })),
};

const ROWS: Row[] = [
  BASE_ROW,
  ...PALETTES.map(({ name, shades }) => ({
    name,
    cells: shades.map((shade, column) => ({ column, shade })),
  })),
];

const getColor = (name: string) => COLORS.get(name) as Shade;

/** The color an arrow, Home or End moves to, or undefined for other keys. It stops at the edges. */
const getColorFromKey = (current: string, key: string) => {
  const y = ROWS.findIndex(({ cells }) => cells.some(({ shade }) => shade.name === current));
  const { cells } = ROWS[y] as Row;
  const x = cells.findIndex(({ shade }) => shade.name === current);
  const column = cells[x]?.column ?? 0;

  /** The base row has two colors: the closest one. */
  const inRow = (row: Row | undefined) =>
    row?.cells.toSorted((a, b) => Math.abs(a.column - column) - Math.abs(b.column - column))[0];

  switch (key) {
    case 'ArrowLeft':
      return cells[Math.max(x - 1, 0)]?.shade.name;
    case 'ArrowRight':
      return cells[Math.min(x + 1, cells.length - 1)]?.shade.name;
    case 'ArrowUp':
      return (inRow(ROWS[y - 1]) ?? cells[x])?.shade.name;
    case 'ArrowDown':
      return (inRow(ROWS[y + 1]) ?? cells[x])?.shade.name;
    case 'Home':
      return cells[0]?.shade.name;
    case 'End':
      return cells.at(-1)?.shade.name;
    default:
      return undefined;
  }
};

interface GridProps {
  background: string;
  onFocusChange: (name: string | null) => void;
  onHoverChange: (name: string | null) => void;
  onSelect: (name: string) => void;
}

/** Apart from what changes with the pointer, which moves over many colors. */
const Grid = memo(({ background, onFocusChange, onHoverChange, onSelect }: GridProps) => {
  const [tabStop, setTabStop] = useState(background);
  const cellRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pointerRef = useRef({ x: -1, y: -1 });
  const { hex } = getColor(background);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, name: string) => {
    const target = hasModifier(event) ? undefined : getColorFromKey(name, event.key);

    if (target) {
      event.preventDefault();
      cellRefs.current[target]?.focus();
    }
  };

  const renderCell = ({ column, shade }: Row['cells'][number]) => {
    const isBackground = shade.name === background;
    const ratio = contrastRatio(shade.hex, hex);
    const use = getUse(ratio);

    return (
      <Button
        // `black` is over the last step, and not next to `white`.
        aria-colindex={column + 2}
        aria-label={
          isBackground
            ? shade.name
            : `${shade.name}, ${formatRatio(ratio)} to 1, ${USES[use].toLowerCase()}`
        }
        aria-selected={isBackground}
        className="color-explorer__cell"
        data-use={use}
        key={shade.name}
        onBlur={() => onFocusChange(null)}
        onClick={() => onSelect(shade.name)}
        onFocus={(event) => {
          setTabStop(shade.name);
          // A click focuses it too, and the pointer already says which one it is.
          if (event.currentTarget.matches(':focus-visible')) {
            onFocusChange(shade.name);
          }
        }}
        onKeyDown={(event) => handleKeyDown(event, shade.name)}
        onPointerLeave={() => onHoverChange(null)}
        // Not `onPointerEnter`, which also comes when the page scrolls under a pointer that is still. Safari
        // sends a move then too, from the same place.
        onPointerMove={({ clientX, clientY, pointerType }) => {
          const { x, y } = pointerRef.current;

          if (pointerType === 'mouse' && (clientX !== x || clientY !== y)) {
            onHoverChange(shade.name);
          }
        }}
        ref={(element) => {
          cellRefs.current[shade.name] = element;
        }}
        role="gridcell"
        style={{ '--column': column + 1 } as CSSProperties}
        tabIndex={shade.name === tabStop ? 0 : -1}
        {...buttonTheme({ variant: 'ghost' })}
      >
        <span
          aria-hidden
          className="color-explorer__swatch"
          style={{ backgroundColor: shade.hex }}
        />
        {isBackground && <IconCheck aria-hidden className="color-explorer__check" size={16} />}
      </Button>
    );
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: a grid to move in with the arrows, not a table to read.
    <div
      aria-colcount={STEPS.length + 1}
      aria-label="Background color"
      className="color-explorer__grid"
      onPointerMove={({ clientX, clientY }) => {
        pointerRef.current = { x: clientX, y: clientY };
      }}
      role="grid"
    >
      {ROWS.map((row) => (
        // biome-ignore lint/a11y/useSemanticElements: as the grid.
        // biome-ignore lint/a11y/useFocusableInteractive: its cells take the focus.
        <div className="color-explorer__row" key={row.name} role="row">
          {/* biome-ignore lint/a11y/useSemanticElements: as the grid. */}
          {/* biome-ignore lint/a11y/useFocusableInteractive: its cells take the focus. */}
          <span aria-colindex={1} className="color-explorer__row-name" role="rowheader">
            {row.name}
          </span>
          {row.cells.map(renderCell)}
          {row === BASE_ROW && (
            <span aria-hidden className="color-explorer__base-names">
              {BASE_COLORS.map(({ name }) => (
                <span key={name}>{name}</span>
              ))}
            </span>
          )}
        </div>
      ))}
      {/* The name of each color already says its step, and `white` and `black` have none. */}
      <div aria-hidden className="color-explorer__row color-explorer__steps">
        {STEPS.map((step, index) => (
          <span key={step} style={{ '--column': index + 1 } as CSSProperties}>
            {step}
          </span>
        ))}
      </div>
    </div>
  );
});

Grid.displayName = 'Grid';

const Pair = ({
  background,
  color,
  isPointed,
}: {
  background: Shade;
  color: Shade;
  isPointed: boolean;
}) => {
  const ratio = contrastRatio(color.hex, background.hex);

  return (
    <div className="color-explorer__pair" data-pointed={isPointed || undefined}>
      <dt>
        <span aria-hidden className="color-explorer__pair-sample" style={{ color: color.hex }} />
        <span className="color-explorer__pair-name">{color.name}</span>
      </dt>
      <dd className="color-explorer__ratio">{formatRatio(ratio)}:1</dd>
      <dd className="color-explorer__use">{USES[getUse(ratio)]}</dd>
    </div>
  );
};

const Token = ({ code }: { code: string }) => (
  <div className="color-explorer__token">
    <code>{code}</code>
    <CopyButton getText={() => code} label={`Copy ${code}`} />
  </div>
);

/** Paints itself with the color you select, and shows how well the other ones read on it. */
export const ColorExplorer = () => {
  const [backgroundName, setBackgroundName] = useState('blue-600');
  /** The background before this one, only on a touch screen: a tap cannot point at a color without selecting it. */
  const [previous, setPrevious] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const background = getColor(backgroundName);
  const pointed = hovered ?? focused;
  const compared = pointed === null || pointed === backgroundName ? (previous ?? pointed) : pointed;
  const third =
    compared !== null &&
    compared !== backgroundName &&
    BASE_COLORS.every(({ name }) => name !== compared)
      ? getColor(compared)
      : getLargeTextExample(background);

  // The last one to move: the pointer may stay over a color while the arrows go on.
  const handleFocusChange = useCallback((name: string | null) => {
    setFocused(name);
    setHovered(null);
  }, []);

  const handleSelect = useCallback(
    (name: string) => {
      if (name === backgroundName) {
        return;
      }

      const { hex } = getColor(name);
      const before = window.matchMedia('(hover: none)').matches ? backgroundName : null;
      const names = new Set([...BASE_COLORS.map((base) => base.name), ...(before ? [before] : [])]);
      const ratios = [...names].map(
        (each) => `${each} ${formatRatio(contrastRatio(getColor(each).hex, hex))} to 1`,
      );

      setBackgroundName(name);
      setPrevious(before);
      setAnnouncement(`${name} is the background. ${ratios.join(', ')}.`);
    },
    [backgroundName],
  );

  return (
    <div
      className="color-explorer"
      style={
        {
          '--background': background.hex,
          '--ink': readableOn(background.hex).hex,
        } as CSSProperties
      }
    >
      <div className="color-explorer__header">
        <div>
          <p className="color-explorer__name">{background.name}</p>
          <p className="color-explorer__hex">{background.hex}</p>
        </div>
        <dl className="color-explorer__pairs">
          {[...BASE_COLORS, ...(third ? [third] : [])].map((color, index) => (
            <Pair
              background={background}
              color={color}
              isPointed={color.name === compared}
              // The third one changes its color, not its place.
              key={index < BASE_COLORS.length ? color.name : 'third'}
            />
          ))}
        </dl>
      </div>

      <ul aria-label="What the sizes mean" className="color-explorer__legend">
        <li data-use="text">Text, 4.5:1</li>
        <li data-use="large">Large text, icons, 3:1</li>
        <li data-use="none">Not for text</li>
      </ul>

      <Grid
        background={backgroundName}
        onFocusChange={handleFocusChange}
        onHoverChange={setHovered}
        onSelect={handleSelect}
      />

      <div className="color-explorer__tokens">
        <Token code={`var(${background.cssVariable})`} />
        <Token
          code={
            background.step === background.name
              ? `palette.${background.name}`
              : `palette.${background.name.replace('-', '[')}]`
          }
        />
      </div>

      <output aria-live="polite" className="visually-hidden">
        {announcement}
      </output>
    </div>
  );
};
