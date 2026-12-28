import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

import { Button } from '@/components/button/components/Button';
import { InputGroup } from '@/components/input/components/InputGroup';
import { InputGroupAddon } from '@/components/input/components/InputGroupAddon';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/tooltip';
import type { ButtonProps } from '@/components/button/types/Button.types';

import { InputNumber } from './InputNumber';
import { InputNumberDecrement } from './InputNumberDecrement';
import { InputNumberIncrement } from './InputNumberIncrement';

const getField = () => screen.getByRole('spinbutton') as HTMLInputElement;
const getButton = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;

const AddOne = (props: ButtonProps) => <Button {...props}>Add one</Button>;

const Stepper = (props: {
  defaultValue?: number;
  max?: number;
  min?: number;
  disabled?: boolean;
}) => (
  <InputGroup>
    <InputNumber aria-label="Quantity" id="qty" {...props} />
    <InputGroupAddon>
      <InputNumberDecrement />
      <InputNumberIncrement />
    </InputGroupAddon>
  </InputGroup>
);

describe('InputNumberIncrement and InputNumberDecrement', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('render buttons out of the tab order, with a label, a class and the field they control', () => {
    render(<Stepper />);

    const increment = getButton('Increase');
    const decrement = getButton('Decrease');

    expect(increment.type).toBe('button');
    expect(increment.tabIndex).toBe(-1);
    expect(increment.className).toBe('jarl-input-number-increment');
    expect(decrement.className).toBe('jarl-input-number-decrement');
    expect(increment.getAttribute('aria-controls')).toBe('qty');
    expect(increment.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('take your label, class and content', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" />
        <InputNumberIncrement aria-label="More" className="custom">
          +
        </InputNumberIncrement>
      </InputGroup>,
    );

    const button = getButton('More');

    expect(button.className).toBe('jarl-input-number-increment custom');
    expect(button.textContent).toBe('+');
  });

  it('step once on a click without a press (keyboard, screen readers)', () => {
    render(<Stepper defaultValue={1} />);

    fireEvent.click(getButton('Increase'));
    expect(getField().value).toBe('2');

    fireEvent.click(getButton('Decrease'));
    expect(getField().value).toBe('1');
  });

  it('step on a press, keep the focus in the field and repeat while held', () => {
    render(<Stepper defaultValue={0} />);

    const increment = getButton('Increase');

    fireEvent.pointerDown(increment, { button: 0, pointerType: 'mouse' });
    expect(getField().value).toBe('1');
    expect(document.activeElement).toBe(getField());
    expect(fireEvent.mouseDown(increment)).toBe(false);

    // One act per tick: React renders between ticks, as it does in a browser.
    for (const ms of [400, 60, 60, 60]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }
    expect(getField().value).toBe('4');

    fireEvent.pointerUp(window);
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(getField().value).toBe('4');
  });

  it('do not step twice for a press and its click', () => {
    render(<Stepper defaultValue={0} />);

    fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType: 'mouse' });
    fireEvent.pointerUp(window);
    fireEvent.click(getButton('Increase'), { detail: 1 });

    expect(getField().value).toBe('1');
  });

  it('are disabled at the limits, and stop holding there', () => {
    render(<Stepper defaultValue={8} max={10} min={8} />);

    expect(getButton('Decrease').disabled).toBe(true);

    fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType: 'mouse' });
    for (let tick = 0; tick < 20; tick++) {
      act(() => {
        vi.advanceTimersByTime(100);
      });
    }

    expect(getField().value).toBe('10');
    expect(getButton('Increase').disabled).toBe(true);
  });

  it.each([
    ['the part', (disabled: boolean) => <InputNumberIncrement disabled={disabled} />],
    [
      'a focusable part',
      (disabled: boolean) => <InputNumberIncrement disabled={disabled} focusable />,
    ],
    [
      'the Button in render',
      (disabled: boolean) => <InputNumberIncrement render={<Button disabled={disabled} />} />,
    ],
    [
      'a focusable Button in render',
      (disabled: boolean) => (
        <InputNumberIncrement render={<Button disabled={disabled} focusable />} />
      ),
    ],
    ['the field', () => <InputNumberIncrement />],
  ])('stop holding when %s is disabled', (name, getIncrement) => {
    const getGroup = (disabled: boolean) => (
      <InputGroup>
        <InputNumber
          aria-label="Quantity"
          defaultValue={0}
          disabled={disabled && name === 'the field'}
        />
        {getIncrement(disabled)}
      </InputGroup>
    );
    const wait = (ticks: number) => {
      for (let tick = 0; tick < ticks; tick++) {
        act(() => {
          vi.advanceTimersByTime(60);
        });
      }
    };
    const { rerender } = render(getGroup(false));

    fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType: 'mouse' });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    wait(3);
    expect(getField().value).toBe('4');

    rerender(getGroup(true));
    wait(10);
    expect(getField().value).toBe('4');

    // The hold is over: it does not go on when the button is enabled again.
    rerender(getGroup(false));
    wait(10);
    expect(getField().value).toBe('4');
  });

  it('stop holding when a disabled element replaces the one in render', () => {
    const getGroup = (button: ReactElement<ButtonProps>) => (
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={0} />
        <InputNumberIncrement render={button} />
      </InputGroup>
    );
    const { rerender } = render(getGroup(<Button key="save" />));

    fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType: 'mouse' });
    rerender(getGroup(<Button disabled key="saving" />));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(getField().value).toBe('1');
  });

  it.each([false, true])(
    'keep the disabled of the element in render (focusable: %s)',
    (focusable) => {
      render(
        <InputGroup>
          <InputNumber aria-label="Quantity" defaultValue={1} />
          <InputNumberIncrement render={<Button disabled focusable={focusable} />} />
        </InputGroup>,
      );

      const increment = getButton('Increase');

      expect(increment.hasAttribute('data-disabled')).toBe(true);

      fireEvent.pointerDown(increment, { button: 0, pointerType: 'mouse' });
      fireEvent.click(increment);

      expect(getField().value).toBe('1');
    },
  );

  describe.each([
    [
      'the part',
      (disabled: boolean) => <InputNumberIncrement aria-disabled={disabled || undefined} />,
    ],
    [
      'the <button> in render',
      (disabled: boolean) => (
        <InputNumberIncrement
          render={<button aria-disabled={disabled || undefined} type="button" />}
        />
      ),
    ],
    [
      'the Button in render',
      (disabled: boolean) => (
        <InputNumberIncrement render={<Button aria-disabled={disabled || undefined} />} />
      ),
    ],
  ])('with only aria-disabled on %s', (_name, getIncrement) => {
    const getGroup = (disabled: boolean) => (
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={1} />
        {getIncrement(disabled)}
      </InputGroup>
    );

    it('do not step on a click without a press', () => {
      render(getGroup(true));

      fireEvent.click(getButton('Increase'));

      expect(getField().value).toBe('1');
    });

    it('do not step when a finger is lifted after it is set, nor on the next click', () => {
      const { rerender } = render(getGroup(false));

      fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType: 'touch' });
      rerender(getGroup(true));
      fireEvent.pointerUp(getButton('Increase'), { pointerType: 'touch' });
      fireEvent.click(getButton('Increase'), { detail: 1 });
      expect(getField().value).toBe('1');

      // The press is over: a click with a detail and no press of its own does not step.
      rerender(getGroup(false));
      fireEvent.click(getButton('Increase'), { detail: 1 });
      expect(getField().value).toBe('1');
    });
  });

  it('run the onClick of the element in render until the limit, with focusable', () => {
    const onClick = vi.fn();
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={9} max={10} />
        <InputNumberIncrement focusable render={<Button onClick={onClick} />} />
      </InputGroup>,
    );

    fireEvent.click(getButton('Increase'));
    expect(onClick).toHaveBeenCalledTimes(1);

    fireEvent.click(getButton('Increase'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('do not run onClick for the mouse press that reaches the limit', () => {
    const onClick = vi.fn();
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={9} max={10} />
        <InputNumberIncrement focusable onClick={onClick} render={<Button onClick={onClick} />} />
      </InputGroup>,
    );
    const increment = getButton('Increase');

    fireEvent.pointerDown(increment, { button: 0, pointerType: 'mouse' });
    fireEvent.pointerUp(increment, { button: 0, pointerType: 'mouse' });
    fireEvent.click(increment);

    expect(getField().value).toBe('10');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('are announced as disabled at the limit, with a focusable Button in a render function', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={10} max={10} />
        <InputNumberIncrement render={(props) => <Button {...props} focusable />} />
      </InputGroup>,
    );

    expect(getButton('Increase').disabled).toBe(false);
    expect(getButton('Increase').getAttribute('aria-disabled')).toBe('true');
  });

  it.each([
    ['the part', <InputNumberIncrement aria-disabled={false} focusable key="part" />],
    [
      'the Button in render',
      <InputNumberIncrement key="render" render={<Button aria-disabled={false} focusable />} />,
    ],
  ])(
    'are announced as disabled at the limit, with aria-disabled={false} on %s',
    (_name, button) => {
      render(
        <InputGroup>
          <InputNumber aria-label="Quantity" defaultValue={10} max={10} />
          {button}
        </InputGroup>,
      );

      expect(getButton('Increase').disabled).toBe(false);
      expect(getButton('Increase').getAttribute('aria-disabled')).toBe('true');
    },
  );

  it('look disabled at the limit, with focusable and a Button in render', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={9} max={10} />
        <InputNumberIncrement focusable render={<Button />} />
      </InputGroup>,
    );

    const increment = getButton('Increase');

    expect(increment.hasAttribute('data-disabled')).toBe(false);

    fireEvent.click(increment);

    expect(increment.getAttribute('aria-disabled')).toBe('true');
    expect(increment.getAttribute('data-disabled')).toBe('true');
  });

  it('do not take the focus from the field at the limit, with a focusable button in render', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={10} max={10} />
        <InputNumberIncrement render={<Button focusable />} />
      </InputGroup>,
    );

    expect(getButton('Increase').getAttribute('aria-disabled')).toBe('true');
    expect(fireEvent.mouseDown(getButton('Increase'))).toBe(false);
  });

  it('do not take the focus from the field at the limit, with focusable', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={10} max={10} />
        <InputNumberIncrement focusable tabIndex={0} />
      </InputGroup>,
    );

    // False: the browser does not move the focus.
    expect(fireEvent.mouseDown(getButton('Increase'))).toBe(false);
  });

  it('step on a mouse press unless your onPointerDown prevents it', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={1} />
        <InputNumberIncrement onPointerDown={(event) => event.preventDefault()} />
      </InputGroup>,
    );

    fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType: 'mouse' });
    fireEvent.pointerUp(getButton('Increase'), { button: 0, pointerType: 'mouse' });
    fireEvent.click(getButton('Increase'), { detail: 1 });

    expect(getField().value).toBe('1');
  });

  it('are disabled with the field', () => {
    render(<Stepper defaultValue={1} disabled />);

    expect(getButton('Increase').disabled).toBe(true);
    expect(getButton('Decrease').disabled).toBe(true);
  });

  it('stop repeating when the pointer leaves the button', () => {
    render(<Stepper defaultValue={0} />);

    fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType: 'mouse' });
    fireEvent.pointerLeave(getButton('Increase'));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(getField().value).toBe('1');
  });

  it('leave the focus where it is on touch, so the virtual keyboard stays closed', () => {
    render(<Stepper defaultValue={0} />);

    const increment = getButton('Increase');

    fireEvent.pointerDown(increment, { button: 0, pointerType: 'touch' });
    expect(getField().value).toBe('0');

    fireEvent.pointerUp(increment, { pointerType: 'touch' });
    // Touch leaves the button when the finger is lifted, before the click.
    fireEvent.pointerLeave(increment, { pointerType: 'touch' });
    fireEvent.click(increment, { detail: 1 });

    expect(getField().value).toBe('1');
    expect(document.activeElement).not.toBe(getField());
  });

  it.each(['touch', 'pen'])('do not step when a %s press turns into a scroll', (pointerType) => {
    render(<Stepper defaultValue={0} />);

    fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType });
    fireEvent.pointerCancel(getButton('Increase'), { pointerType });
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(getField().value).toBe('0');
  });

  it('repeat while a touch is held, and do not step again when it is released', () => {
    render(<Stepper defaultValue={0} />);

    const increment = getButton('Increase');

    fireEvent.pointerDown(increment, { button: 0, pointerType: 'touch' });
    for (const ms of [400, 60, 60]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }
    expect(getField().value).toBe('2');

    fireEvent.pointerUp(increment, { pointerType: 'touch' });
    fireEvent.click(increment, { detail: 1 });

    expect(getField().value).toBe('2');
  });

  it.each(['mouse', 'touch'])(
    'step once when assistive technologies send a %s press and a click with no detail',
    (pointerType) => {
      render(<Stepper defaultValue={5} />);

      const increment = getButton('Increase');

      fireEvent.pointerDown(increment, { button: 0, pointerType });
      fireEvent.pointerUp(increment, { pointerType });
      fireEvent.click(increment, { detail: 0 });
      expect(getField().value).toBe('6');

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      fireEvent.click(increment, { detail: 0 });
      expect(getField().value).toBe('7');
    },
  );

  it('run no handler and do not step while you disable them', () => {
    const onPointerDown = vi.fn();

    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={1} />
        <InputNumberIncrement disabled onPointerDown={onPointerDown} />
      </InputGroup>,
    );

    fireEvent.pointerDown(getButton('Increase'), { button: 0, pointerType: 'mouse' });
    fireEvent.click(getButton('Increase'));

    expect(onPointerDown).not.toHaveBeenCalled();
    expect(getField().value).toBe('1');
  });

  it('are named by their content when they have one', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" />
        <InputNumberIncrement>Add one</InputNumberIncrement>
      </InputGroup>,
    );

    expect(getButton('Add one').hasAttribute('aria-label')).toBe(false);
  });

  it('ignore presses with other buttons', () => {
    render(<Stepper defaultValue={1} />);

    fireEvent.pointerDown(getButton('Increase'), { button: 2 });

    expect(getField().value).toBe('1');
  });

  it('render the element in render', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={1} />
        <InputNumberIncrement render={<button className="themed" type="button" />} />
      </InputGroup>,
    );

    const button = getButton('Increase');

    expect(button.className).toBe('jarl-input-number-increment themed');

    fireEvent.click(button);
    expect(getField().value).toBe('2');
  });

  it('take the label, the tab stop and the content of the element in render', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={1} />
        <InputNumberIncrement
          render={
            <Button aria-label="One more" tabIndex={0}>
              +
            </Button>
          }
        />
      </InputGroup>,
    );

    const button = getButton('One more');

    expect(button.tabIndex).toBe(0);
    expect(button.textContent).toBe('+');

    fireEvent.click(button);
    expect(getField().value).toBe('2');
  });

  it('keep their icon with only a label in the element in render', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" />
        <InputNumberIncrement render={<Button aria-label="One more" />} />
      </InputGroup>,
    );

    expect(getButton('One more').querySelector('svg')).not.toBeNull();
    expect(getButton('One more').tabIndex).toBe(-1);
  });

  it.each([null, false])(
    'keep their icon and label with an element that has no content: %s',
    (none) => {
      render(
        <InputGroup>
          <InputNumber aria-label="Quantity" />
          <InputNumberIncrement render={<Button>{none}</Button>} />
        </InputGroup>,
      );

      expect(getButton('Increase').querySelector('svg')).not.toBeNull();
    },
  );

  it('take the props of the element in render with a tooltip in between', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" />
        <Tooltip>
          <InputNumberIncrement
            render={
              <TooltipTrigger
                render={
                  <Button aria-label="One more" tabIndex={0}>
                    +
                  </Button>
                }
              />
            }
          />
          <TooltipContent>Up to ten</TooltipContent>
        </Tooltip>
      </InputGroup>,
    );

    expect(getButton('One more').tabIndex).toBe(0);
    expect(getButton('One more').textContent).toBe('+');
  });

  it('take your label over the content of a component in render', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" />
        <InputNumberIncrement aria-label="Add one guest" render={<AddOne />} />
      </InputGroup>,
    );

    expect(getButton('Add one guest').textContent).toBe('Add one');
  });

  it('are named by the text of the element in render', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" />
        <InputNumberIncrement render={<Button>Add one</Button>} />
      </InputGroup>,
    );

    expect(getButton('Add one').hasAttribute('aria-label')).toBe(false);
  });

  it('use their own label, tab stop and content over those of the element in render', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" />
        <InputNumberIncrement
          aria-label="Part"
          render={
            <Button aria-label="Element" tabIndex={0}>
              element
            </Button>
          }
          tabIndex={-1}
        >
          part
        </InputNumberIncrement>
      </InputGroup>,
    );

    expect(getButton('Part').tabIndex).toBe(-1);
    expect(getButton('Part').textContent).toBe('part');
  });

  it('throw a clear error outside an InputGroup', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<InputNumberIncrement />)).toThrow(
      'Jarl: InputNumberIncrement must be used inside an InputGroup, next to an InputNumber.',
    );
  });

  it('are disabled in a group without an InputNumber', () => {
    render(
      <InputGroup>
        <InputNumberIncrement />
      </InputGroup>,
    );

    expect(getButton('Increase').disabled).toBe(true);
  });
});
