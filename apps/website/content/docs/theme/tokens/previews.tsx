import type { CSSProperties, ReactNode } from 'react';

import { Button } from '@jarl-ui/react/button';
import { Checkbox } from '@jarl-ui/react/checkbox';
import { buttonTheme } from '@jarl-ui/theme';

import { getThemeScopeCss } from '@/lib/theme-scope';

import './previews.css';

type Variables = CSSProperties & Record<`--jarl-${string}`, string>;

interface SceneProps {
  children: ReactNode;
  /** What the code of the example sets on `:root`. */
  root?: Variables;
}

const Scene = ({ children, root }: SceneProps) => (
  <>
    <style href="theme-scope" precedence="default">
      {getThemeScopeCss()}
    </style>
    <div className="theme-scope token-preview" style={root}>
      {children}
    </div>
  </>
);

const Form = ({ root }: { root: Variables }) => (
  // The palette shade is only the text in light mode, so both are shown in light mode.
  <Scene root={{ ...root, colorScheme: 'light' }}>
    <div className="token-preview__row">
      <Button className="token-preview__focused" {...buttonTheme({ variant: 'solid' })}>
        Save
      </Button>
      <Button>Cancel</Button>
    </div>
    <Checkbox>Remember me</Checkbox>
  </Scene>
);

export const SemanticColor = () => (
  <Form root={{ '--jarl-color-surface': 'light-dark(#fff3d6, #2b2110)' }} />
);

export const PaletteShade = () => <Form root={{ '--jarl-palette-gray-950': '#a3480f' }} />;

const Modes = ({ text }: { text: string }) =>
  (['light', 'dark'] as const).map((colorScheme) => (
    <Scene key={colorScheme} root={{ '--jarl-color-text': text, colorScheme }}>
      <div className="token-preview__card">3 invoices</div>
    </Scene>
  ));

export const BothModes = () => <Modes text="light-dark(#1f2937, #e5e7eb)" />;

export const OneMode = () => <Modes text="#1f2937" />;

const Sidebar = ({ style }: { style: Variables }) => (
  <Scene>
    <div className="token-preview__sidebar" style={style}>
      <code>.sidebar</code>
      <Checkbox defaultChecked>Drafts</Checkbox>
      <Checkbox defaultChecked>Archived</Checkbox>
    </div>
  </Scene>
);

export const ComponentVariable = () => (
  <Sidebar style={{ '--jarl-checkbox-checked-bg': 'var(--jarl-palette-blue-500)' }} />
);

export const ColorOnContainer = () => (
  <Sidebar style={{ '--jarl-color-inverse': 'var(--jarl-palette-blue-500)' }} />
);

const Card = ({ titleColor }: { titleColor: string }) => (
  <Scene root={{ '--jarl-color-focus': 'light-dark(#b95100, #ff9963)' }}>
    <div className="token-preview__card">
      <div className="token-preview__title" style={{ color: titleColor }}>
        Invoices
      </div>
      The focus ring is now orange
    </div>
    <Button className="token-preview__focused">Pay</Button>
  </Scene>
);

export const OwnRole = () => <Card titleColor="var(--jarl-color-text)" />;

export const BorrowedRole = () => <Card titleColor="var(--jarl-color-focus)" />;
