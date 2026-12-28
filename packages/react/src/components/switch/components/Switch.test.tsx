import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Switch } from './Switch';
import { SwitchControl } from './SwitchControl';
import { SwitchThumb } from './SwitchThumb';

const getSwitch = () => screen.getByRole('switch') as HTMLInputElement;

const DarkMode = () => {
  const [dark, setDark] = useState(false);

  return (
    <SwitchControl>
      <Switch aria-label="Dark mode" checked={dark} onCheckedChange={setDark} />
      <SwitchThumb>{dark ? 'moon' : 'sun'}</SwitchThumb>
    </SwitchControl>
  );
};

describe('Switch', () => {
  it('renders a native checkbox input with the switch role and the base class', () => {
    render(<Switch aria-label="Wi-Fi" />);

    expect(getSwitch().tagName).toBe('INPUT');
    expect(getSwitch().type).toBe('checkbox');
    expect(getSwitch().className).toBe('jarl-switch');
    expect(getSwitch().hasAttribute('style')).toBe(false);
  });

  it('keeps its type and its role even if others are passed', () => {
    // @ts-expect-error `type` and `role` are not part of the API
    render(<Switch aria-label="Wi-Fi" role="checkbox" type="radio" />);

    expect(getSwitch().type).toBe('checkbox');
  });

  it('has no indeterminate state', () => {
    // @ts-expect-error `indeterminate` is not part of the API: a switch is on or off
    render(<Switch aria-label="Wi-Fi" indeterminate />);

    expect(getSwitch().indeterminate).toBe(false);
    expect(getSwitch().hasAttribute('data-indeterminate')).toBe(false);
  });

  describe('with children', () => {
    it('wraps the input and the children in a label that names it', () => {
      render(<Switch>Wi-Fi</Switch>);

      const label = screen.getByRole('switch', { name: 'Wi-Fi' }).parentElement as HTMLElement;

      expect(label.tagName).toBe('LABEL');
      expect(label.className).toBe('jarl-switch-label');
      expect(label.lastElementChild?.tagName).toBe('SPAN');
    });

    it('changes when the text is clicked', () => {
      render(<Switch>Wi-Fi</Switch>);

      fireEvent.click(screen.getByText('Wi-Fi'));

      expect(getSwitch().checked).toBe(true);
    });

    it('sends ref, className and the rest of the props to the input, not to the label', () => {
      const ref = createRef<HTMLInputElement>();
      render(
        <Switch className="my-class" id="my-id" ref={ref}>
          Wi-Fi
        </Switch>,
      );

      expect(ref.current).toBe(getSwitch());
      expect(getSwitch().className).toBe('jarl-switch my-class');
      expect(getSwitch().id).toBe('my-id');
      expect((getSwitch().parentElement as HTMLElement).attributes).toHaveLength(1);
    });

    it('renders only the input when children are empty', () => {
      const { container } = render(<Switch aria-label="Wi-Fi">{false}</Switch>);

      expect(container.firstElementChild?.tagName).toBe('INPUT');
    });
  });

  it('keeps its own state when uncontrolled, and reports each change', () => {
    const onChange = vi.fn();
    const onCheckedChange = vi.fn();
    render(
      <Switch
        aria-label="Wi-Fi"
        defaultChecked
        onChange={onChange}
        onCheckedChange={onCheckedChange}
      />,
    );

    fireEvent.click(getSwitch());

    expect(getSwitch().checked).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it('does not change when controlled and the consumer does not update checked', () => {
    render(<Switch aria-label="Wi-Fi" checked={false} onCheckedChange={() => {}} />);

    fireEvent.click(getSwitch());

    expect(getSwitch().checked).toBe(false);
  });

  it('does not change when onClick cancels it', () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        aria-label="Wi-Fi"
        onCheckedChange={onCheckedChange}
        onClick={(event) => event.preventDefault()}
      />,
    );

    fireEvent.click(getSwitch());

    expect(getSwitch().checked).toBe(false);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('does not change when disabled, also when it can take the focus', () => {
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Wi-Fi" disabled focusable onCheckedChange={onCheckedChange} />);

    fireEvent.click(getSwitch());

    expect(getSwitch().checked).toBe(false);
    expect(getSwitch().disabled).toBe(false);
    expect(getSwitch().getAttribute('aria-disabled')).toBe('true');
    expect(getSwitch().getAttribute('data-disabled')).toBe('true');
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('exposes the invalid state', () => {
    render(<Switch aria-label="Wi-Fi" invalid />);

    expect(getSwitch().getAttribute('aria-invalid')).toBe('true');
    expect(getSwitch().getAttribute('data-invalid')).toBe('true');
  });

  it('is announced as disabled with aria-disabled={false}', () => {
    render(
      <Switch aria-disabled={false} disabled focusable>
        Wi-Fi
      </Switch>,
    );

    expect(getSwitch().getAttribute('aria-disabled')).toBe('true');
  });
});

describe.each([
  ['SwitchControl', SwitchControl, 'jarl-switch-control'],
  ['SwitchThumb', SwitchThumb, 'jarl-switch-thumb'],
])('%s', (_, Part, baseClass) => {
  it('renders one span with its class, and forwards ref, className and the rest', () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <Part className="my-class" data-testid="part" ref={ref}>
        A
      </Part>,
    );
    const part = screen.getByTestId('part');

    expect(ref.current).toBe(part);
    expect(part.tagName).toBe('SPAN');
    expect(part.className).toBe(`${baseClass} my-class`);
    expect(part.hasAttribute('style')).toBe(false);
  });
});

describe('Switch with content in its thumb', () => {
  it('shows the content the consumer chooses for each state', () => {
    render(<DarkMode />);
    expect(screen.getByText('sun')).toBeDefined();

    fireEvent.click(getSwitch());

    expect(getSwitch().checked).toBe(true);
    expect(screen.getByText('moon')).toBeDefined();
  });

  it('keeps the content out of the name, also inside a label', () => {
    render(
      <label>
        Dark mode
        <SwitchControl>
          <Switch />
          <SwitchThumb>sun</SwitchThumb>
        </SwitchControl>
      </label>,
    );

    expect(screen.getByRole('switch', { name: 'Dark mode' })).toBe(getSwitch());
  });

  it('keeps the content out of the name with aria-hidden={undefined}', () => {
    render(
      <label>
        Dark mode
        <SwitchControl>
          <Switch />
          <SwitchThumb aria-hidden={undefined}>sun</SwitchThumb>
        </SwitchControl>
      </label>,
    );

    expect(screen.getByText('sun').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('switch', { name: 'Dark mode' })).toBe(getSwitch());
  });

  it('keeps the aria-hidden it is given', () => {
    render(<SwitchThumb aria-hidden={false}>sun</SwitchThumb>);

    expect(screen.getByText('sun').getAttribute('aria-hidden')).toBe('false');
  });
});
