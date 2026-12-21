// @vitest-environment node

import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

import { Button, useButton } from './components/button';
import { Checkbox, useCheckbox } from './components/checkbox';
import { useDialog } from './components/dialog';
import { useAnchored, useFloating } from './components/floating';
import { Input, InputNumber } from './components/input';
import { Modal } from './components/modal';
import { Portal } from './internals/portal';

const NonNativeButton = () => <div {...useButton({ nativeButton: false })}>Save</div>;

const NonNativeCheckbox = () => <div {...useCheckbox({ nativeInput: false })}>Accept</div>;

const FloatingExample = ({ defaultOpen }: { defaultOpen: boolean }) => (
  <div {...useFloating({ defaultOpen }).getFloatingProps()}>Panel</div>
);

const AnchoredExample = ({ defaultOpen }: { defaultOpen: boolean }) => {
  const { getFloatingProps, getTriggerProps } = useAnchored({ defaultOpen, openOn: 'click' });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Trigger
      </button>
      <div {...getFloatingProps()}>Tip</div>
    </>
  );
};

const DialogExample = ({ defaultOpen }: { defaultOpen: boolean }) => {
  const { getDialogProps, getTitleProps } = useDialog({ defaultOpen });

  return (
    <div {...getDialogProps()}>
      <h2 {...getTitleProps()}>Title</h2>
    </div>
  );
};

const ModalExample = ({ opened }: { opened: boolean }) => (
  <Modal onCloseRequested={() => {}} opened={opened}>
    <Modal.Backdrop />
    <Modal.Content>
      <Modal.CloseButton />
      <Modal.Header>
        <Modal.Title>Title</Modal.Title>
      </Modal.Header>
      <Modal.Body>Body</Modal.Body>
      <Modal.Footer>Footer</Modal.Footer>
    </Modal.Content>
  </Modal>
);

// Elements that render in place. The components carry the class the theme styles; the hooks leave it
// to the element they are spread on.
const inPlace: [name: string, element: ReactElement, expected: string][] = [
  ['Button', <Button key="b">Save</Button>, 'jarl-button'],
  [
    'Button disabled and focusable',
    <Button disabled focusable key="b">
      Save
    </Button>,
    'jarl-button',
  ],
  ['useButton on a non-native element', <NonNativeButton key="b" />, 'role="button"'],
  ['Checkbox', <Checkbox aria-label="Accept" key="c" />, 'jarl-checkbox'],
  [
    'Checkbox indeterminate',
    <Checkbox aria-label="Accept" indeterminate key="c" />,
    'jarl-checkbox',
  ],
  ['useCheckbox on a non-native element', <NonNativeCheckbox key="c" />, 'role="checkbox"'],
  ['Input', <Input key="i" name="name" />, 'jarl-input'],
  ['InputNumber', <InputNumber key="i" name="amount" />, 'jarl-input'],
  // Floating elements stay where they are rendered: the browser shows them in the top layer.
  ['useFloating closed', <FloatingExample defaultOpen={false} key="f" />, 'popover="manual"'],
  ['useFloating open', <FloatingExample defaultOpen key="f" />, 'data-state="open"'],
  ['useAnchored closed', <AnchoredExample defaultOpen={false} key="a" />, 'anchor-name:'],
  ['useAnchored open', <AnchoredExample defaultOpen key="a" />, 'position-area:bottom'],
  ['useDialog closed', <DialogExample defaultOpen={false} key="d" />, 'role="dialog"'],
  ['useDialog open', <DialogExample defaultOpen key="d" />, 'aria-modal="true"'],
];

// Portals render nothing on the server (there is no document to attach them to) and fill in after
// hydration.
const portals: [name: string, element: ReactElement][] = [
  ['Modal opened', <ModalExample key="m" opened />],
  ['Modal closed', <ModalExample key="m" opened={false} />],
  ['Portal', <Portal key="p">Content</Portal>],
];

describe('server rendering', () => {
  // React reports server rendering problems (an effect hook misused, an invalid nesting) as errors.
  beforeEach(() => {
    vi.spyOn(console, 'error');
  });

  afterEach(() => {
    expect(console.error).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('imports every entry point without a DOM', async () => {
    // The root entry re-exports every other one in package.json.
    const entry = await import('./index');

    expect(Object.keys(entry).length).toBeGreaterThan(0);
  });

  it.each(inPlace)('renders %s', (_name, element, expected) => {
    expect(renderToString(element)).toContain(expected);
  });

  it.each(portals)('renders %s as nothing', (_name, element) => {
    expect(renderToString(element)).toBe('');
  });
});
