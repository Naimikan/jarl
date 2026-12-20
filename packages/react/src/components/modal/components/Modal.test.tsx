import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Modal } from './Modal';
import type { ModalProps } from '../types/Modal.types';

const modalElement = (props: Partial<ModalProps>) => (
  <Modal onCloseRequested={() => {}} opened {...props}>
    <Modal.Content>
      <Modal.CloseButton />
    </Modal.Content>
  </Modal>
);

describe('Modal', () => {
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
      fireEvent.mouseDown(document.body);

      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
    });
  });
});
