import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFloating } from '@/components/floating/hooks/useFloating';

import { Modal } from './Modal';
import type { ModalProps } from '../types/Modal.types';

const modalElement = (props: Partial<ModalProps>) => (
  <Modal onCloseRequested={() => {}} opened {...props}>
    <Modal.Content>
      <Modal.CloseButton />
    </Modal.Content>
  </Modal>
);

// A popover inside the modal, open from the start.
const ModalWithPopover = ({
  closeOnEscape,
  onCloseRequested,
}: {
  closeOnEscape?: boolean;
  onCloseRequested: () => void;
}) => {
  const popover = useFloating({ closeOnEscape, defaultOpen: true });

  return (
    <Modal onCloseRequested={onCloseRequested} opened>
      <Modal.Content>
        <div data-testid="popover" {...popover.getFloatingProps()} />
      </Modal.Content>
    </Modal>
  );
};

describe('Modal', () => {
  describe('with a floating element inside', () => {
    beforeEach(() => {
      HTMLElement.prototype.showPopover = () => {};
      HTMLElement.prototype.hidePopover = () => {};
    });

    afterEach(() => {
      Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
      Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
    });

    it('closes only the floating element on Escape', () => {
      const onCloseRequested = vi.fn();

      render(<ModalWithPopover onCloseRequested={onCloseRequested} />);

      act(() => {
        fireEvent.keyDown(document.body, { key: 'Escape' });
      });

      expect(screen.getByTestId('popover').dataset.state).toBe('closed');
      expect(onCloseRequested).not.toHaveBeenCalled();

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(onCloseRequested).toHaveBeenCalledOnce();
    });

    it('stays open on Escape while a floating element that ignores it is open', () => {
      const onCloseRequested = vi.fn();

      render(<ModalWithPopover closeOnEscape={false} onCloseRequested={onCloseRequested} />);

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(onCloseRequested).not.toHaveBeenCalled();
    });

    it('closes only the floating element on a press outside', () => {
      const onCloseRequested = vi.fn();

      render(<ModalWithPopover onCloseRequested={onCloseRequested} />);

      act(() => {
        fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
        fireEvent.pointerUp(document.body, { pointerType: 'mouse' });
      });

      expect(screen.getByTestId('popover').dataset.state).toBe('closed');
      expect(onCloseRequested).not.toHaveBeenCalled();

      fireEvent.pointerDown(document.body, { pointerType: 'mouse' });

      expect(onCloseRequested).toHaveBeenCalledOnce();
    });
  });

  describe('callbacks', () => {
    it('calls the latest onCloseRequested after a re-render', () => {
      const first = vi.fn();
      const second = vi.fn();
      const { rerender } = render(modalElement({ onCloseRequested: first }));

      rerender(modalElement({ onCloseRequested: second }));
      fireEvent.click(screen.getByRole('button'));

      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
    });

    it('calls the latest onEscape after a re-render', () => {
      const first = vi.fn();
      const second = vi.fn();
      const { rerender } = render(modalElement({ onEscape: first }));

      rerender(modalElement({ onEscape: second }));
      fireEvent.keyDown(window, { key: 'Escape' });

      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
    });

    it('calls the latest onClickOutside after a re-render', () => {
      const first = vi.fn();
      const second = vi.fn();
      const { rerender } = render(modalElement({ onClickOutside: first }));

      rerender(modalElement({ onClickOutside: second }));
      fireEvent.pointerDown(document.body);

      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
    });
  });
});
