import { expect, userEvent, waitFor, within } from 'storybook/test';

/** Overlays render in the top layer, but their elements stay in the document, so query the body. */
export const getPage = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

/**
 * Opens a dialog from its trigger with the keyboard, checks that focus moves into it, that Escape closes
 * it and gives focus back to the trigger, and opens it again so the story's axe check sees it open.
 */
export const openDialogWithKeyboard = async (
  canvasElement: HTMLElement,
  trigger: string,
  dialog: { name: string; role?: 'dialog' | 'alertdialog' },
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
  return page.findByRole(role, { name: dialog.name });
};
