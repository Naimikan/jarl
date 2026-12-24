import { expect, userEvent, waitFor, within } from 'storybook/test';

/** Overlays render in the top layer, but their elements stay in the document, so query the body. */
export const getPage = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

/** Waits until an overlay has finished opening: axe skips the contrast of what is still at opacity 0. */
export const expectVisible = async (element: HTMLElement) => {
  await waitFor(() => {
    expect(element).toBeVisible();
    expect(element).not.toHaveAttribute('data-starting-style');
    expect(element.getAnimations({ subtree: true })).toHaveLength(0);
  });
  return element;
};

/** Checks that an element looks like another one: its colors, its border and its cursor. */
export const expectSameLook = async (element: Element, reference: Element) => {
  const { backgroundColor, borderTopColor, color, cursor } = getComputedStyle(reference);

  await waitFor(() =>
    expect(element).toHaveStyle({ backgroundColor, borderTopColor, color, cursor }),
  );
};

/**
 * Opens a dialog from its trigger with the keyboard, checks that focus moves into it, that Escape closes
 * it and gives focus back to the trigger, and opens it again so the story's axe check sees it open.
 */
export const openDialogWithKeyboard = async (
  canvasElement: HTMLElement,
  trigger: string,
  dialog: { modal?: boolean; name: string; role?: 'dialog' | 'alertdialog' },
) => {
  const page = getPage(canvasElement);
  const button = page.getByRole('button', { name: trigger });
  const role = dialog.role ?? 'dialog';

  button.focus();
  await userEvent.keyboard('{Enter}');
  const element = await page.findByRole(role, { name: dialog.name });
  await waitFor(() => expect(element).toContainElement(document.activeElement as HTMLElement));

  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(page.queryByRole(role, { name: dialog.name })).toBeNull());
  await waitFor(() => expect(button).toHaveFocus());

  await userEvent.keyboard('{Enter}');
  await expectVisible(element);
  await expect(button).toHaveAttribute('aria-expanded', 'true');

  // Only a modal dialog makes the rest of the page inert.
  if (dialog.modal ?? true) {
    await expect(element).toHaveAttribute('aria-modal', 'true');
    await expect(button.closest('[inert]')).not.toBeNull();
  } else {
    await expect(element).not.toHaveAttribute('aria-modal', 'true');
    await expect(button.closest('[inert]')).toBeNull();
  }

  return element;
};
