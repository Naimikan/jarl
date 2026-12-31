# @jarl-ui/react

## 0.2.2

### Patch Changes

- [#293](https://github.com/Naimikan/jarl/pull/293) [`6eaa05a`](https://github.com/Naimikan/jarl/commit/6eaa05a9374bb98b9d4065c402a13743491cd220) Thanks [@Naimikan](https://github.com/Naimikan)! - NativeSelect: Add `NativeSelect`, a native `<select>` with the look and the states of an `Input`, for one option or, with `multiple`, several. It keeps a controlled value when its form is reset, and with `disabled` and `focusable` it can still be read and sent. In the theme, a `<select>` of yours with the `jarl-input` class no longer has the background of a read-only field.

- [#295](https://github.com/Naimikan/jarl/pull/295) [`ad569b0`](https://github.com/Naimikan/jarl/commit/ad569b0f5d720d48d738d80698407010e2815bf7) Thanks [@Naimikan](https://github.com/Naimikan)! - `Dialog`, `useFloating` and `useAnchored` stay open when Escape closes the calendar of a native date or time field inside them, in Safari.

- [#292](https://github.com/Naimikan/jarl/pull/292) [`2380903`](https://github.com/Naimikan/jarl/commit/23809033d310bdb24636977a403d64cdc6996a03) Thanks [@Naimikan](https://github.com/Naimikan)! - `Dialog`, `useFloating` and `useAnchored` stay open when Escape closes the open list of a native `<select>` inside them. With `appearance: base-select`, a press outside a modal `Dialog` also closes only the list, and `Tab` from the last control no longer leaves it open.

## 0.2.1

### Patch Changes

- [#275](https://github.com/Naimikan/jarl/pull/275) [`53a5085`](https://github.com/Naimikan/jarl/commit/53a50852c57e1e413ab0b6abdb1c4ab7594fb30c) Thanks [@Naimikan](https://github.com/Naimikan)! - Dialog: An element in the `render` of `DialogTrigger`, `DialogClose`, `DialogTitle` or `DialogDescription` is now rendered when a Server Component passes it. In development, and in long pages or with an async component, the part could render its own element instead.

- [#275](https://github.com/Naimikan/jarl/pull/275) [`53a5085`](https://github.com/Naimikan/jarl/commit/53a50852c57e1e413ab0b6abdb1c4ab7594fb30c) Thanks [@Naimikan](https://github.com/Naimikan)! - Field: An element in the `render` of `FieldDescription` or `FieldError` is now rendered when a Server Component passes it. In development, and in long pages or with an async component, the part could render its own element instead.

- [#274](https://github.com/Naimikan/jarl/pull/274) [`832b040`](https://github.com/Naimikan/jarl/commit/832b040093f76b7fcb97c55e2bd50f84bb7a1919) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: A number that is still being typed is no longer marked as invalid, such as the `2` of `25` with `min={18}`, unless more digits cannot bring it back within the limits. A text that is not a number is marked when the browser stops the form, also with the focus still in the field.

- [#272](https://github.com/Naimikan/jarl/pull/272) [`65de4ac`](https://github.com/Naimikan/jarl/commit/65de4acf8323da6b0582a916136a7ca28b775e46) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: The new `keepOutOfRange` prop keeps a typed number out of `min` and `max` as an error that stops the form, instead of changing it to the limit.

- [#275](https://github.com/Naimikan/jarl/pull/275) [`53a5085`](https://github.com/Naimikan/jarl/commit/53a50852c57e1e413ab0b6abdb1c4ab7594fb30c) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: An element in the `render` of `InputNumberIncrement` or `InputNumberDecrement` is now rendered when a Server Component passes it. In development, and in long pages or with an async component, the part could render its own element instead.

- [#277](https://github.com/Naimikan/jarl/pull/277) [`ef3d327`](https://github.com/Naimikan/jarl/commit/ef3d327727b62076d322a3bc492f66ffc040a71f) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Keep a number typed before the page hydrates, on a slow connection for example, and call `onValueChange` with it. The field went back to its first value.

- [#275](https://github.com/Naimikan/jarl/pull/275) [`53a5085`](https://github.com/Naimikan/jarl/commit/53a50852c57e1e413ab0b6abdb1c4ab7594fb30c) Thanks [@Naimikan](https://github.com/Naimikan)! - Tooltip: An element in the `render` of `TooltipTrigger` is now rendered when a Server Component passes it. In development, and in long pages or with an async component, the part could render its own element instead.

## 0.2.0

### Patch Changes

- [#258](https://github.com/Naimikan/jarl/pull/258) [`99e3b9c`](https://github.com/Naimikan/jarl/commit/99e3b9cecea6c768759cdf55a26cfb5afc0698c4) Thanks [@Naimikan](https://github.com/Naimikan)! - Button: Keep the double clicks on a disabled button with `focusable` from reaching a container, as it already does with its clicks.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - Button: Do not call `onPaste`, `onCut`, `onDrop`, `onDragStart`, `onContextMenu` or `onAuxClick` while disabled.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Do not call the handlers that start a press, such as `onPointerDown` and `onDoubleClick`, while disabled, nor let the clicks and double clicks on the control, or a change that did not happen, reach a container.

- [#258](https://github.com/Naimikan/jarl/pull/258) [`99e3b9c`](https://github.com/Naimikan/jarl/commit/99e3b9cecea6c768759cdf55a26cfb5afc0698c4) Thanks [@Naimikan](https://github.com/Naimikan)! - Dialog: Keep the double clicks on a disabled `DialogTrigger` or `DialogClose` with `focusable` from reaching a container.

- [#250](https://github.com/Naimikan/jarl/pull/250) [`af55de5`](https://github.com/Naimikan/jarl/commit/af55de5abeff337f8ebb566826f59aea3ab8caf6) Thanks [@Naimikan](https://github.com/Naimikan)! - Field: Warn in development when a `FieldGroup` has no name. Write a `FieldLegend` directly in it, or pass `aria-label`.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - FieldGroup: Do not warn that a group has no name when the element in its `aria-labelledby` is in the same shadow root.

- [#253](https://github.com/Naimikan/jarl/pull/253) [`a19f622`](https://github.com/Naimikan/jarl/commit/a19f6224fa9cbf4320914769f824ae9baca114c9) Thanks [@Naimikan](https://github.com/Naimikan)! - Field: Name a control with an `id` of its own in the HTML of the server, before React hydrates the page. Do not repeat in `aria-describedby` an id that you also pass: browsers read its text twice.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - Input: Do not call the handlers that start a press, a key, a cut, a paste or a drag while disabled, nor let its clicks or double clicks reach a container.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Keep the number when `onReset` cancels the reset of the form with `event.preventDefault()`.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Do not call the handlers that start a press, a key, a cut, a paste or a drag while disabled, nor let its clicks or double clicks reach a container.

- [#260](https://github.com/Naimikan/jarl/pull/260) [`7547627`](https://github.com/Naimikan/jarl/commit/7547627cc5b25ec75b57f0c62568a6ffaac33883) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Follow the reset of the form named in `form` when that form is mounted after the field, or mounted again.

- [#260](https://github.com/Naimikan/jarl/pull/260) [`7547627`](https://github.com/Naimikan/jarl/commit/7547627cc5b25ec75b57f0c62568a6ffaac33883) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Keep the decimals of `step` in Page Up and Page Down. With `step={0.07}`, Page Up from 0 gave `0.7000000000000001`.

- [#260](https://github.com/Naimikan/jarl/pull/260) [`7547627`](https://github.com/Naimikan/jarl/commit/7547627cc5b25ec75b57f0c62568a6ffaac33883) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Read a pasted amount with an abbreviated currency, or with a space before its sign. `12,00 kr.` was read as `1200` in Danish, and `" -12"` as `12` in French.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - Radio: Do not call the handlers that start a press, such as `onPointerDown` and `onDoubleClick`, while disabled, nor let the clicks and double clicks on the control, or a change that did not happen, reach a container. Also in a disabled `RadioGroup`.

- [#250](https://github.com/Naimikan/jarl/pull/250) [`af55de5`](https://github.com/Naimikan/jarl/commit/af55de5abeff337f8ebb566826f59aea3ab8caf6) Thanks [@Naimikan](https://github.com/Naimikan)! - Radio: Warn in development when a `RadioGroup` has no name. Put it in a `Field` with a `FieldLabel`, or pass `aria-label`.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - RadioGroup: Do not warn that a group has no name when its label is in the same shadow root.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Do not call the handlers that start a press, such as `onPointerDown` and `onDoubleClick`, while disabled, nor let the clicks and double clicks on the control, or a change that did not happen, reach a container.

- [#256](https://github.com/Naimikan/jarl/pull/256) [`b38bc06`](https://github.com/Naimikan/jarl/commit/b38bc063982cce314e7a349df7fb2833bf848e40) Thanks [@Naimikan](https://github.com/Naimikan)! - Textarea: Add `Textarea`, a field for text of more than one line. With `data-autogrow`, the theme makes it grow with its text, from `rows` up to `--jarl-textarea-max-rows`.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - Textarea: Do not call the handlers that start a press, a key, a cut, a paste or a drag while disabled, nor let its clicks or double clicks reach a container.

- [#257](https://github.com/Naimikan/jarl/pull/257) [`8f0d14d`](https://github.com/Naimikan/jarl/commit/8f0d14dbfacc75dcf67c227fc4b3fbbb0c3bb358) Thanks [@Naimikan](https://github.com/Naimikan)! - Tooltip: Do not call the handlers that start a press of a `TooltipTrigger` that is a disabled `<button>`, and keep the message open on a press of a disabled field.

- [#253](https://github.com/Naimikan/jarl/pull/253) [`a19f622`](https://github.com/Naimikan/jarl/commit/a19f6224fa9cbf4320914769f824ae9baca114c9) Thanks [@Naimikan](https://github.com/Naimikan)! - Tooltip: Do not repeat the id of the tooltip in the `aria-describedby` of a trigger that already has it.

- [#259](https://github.com/Naimikan/jarl/pull/259) [`e512c13`](https://github.com/Naimikan/jarl/commit/e512c139ded622e7df601d454158f9ab0ad090f8) Thanks [@Naimikan](https://github.com/Naimikan)! - Tooltip: Share the listeners on the document between every tooltip of the page. Each one added seven of its own, also while closed.

## 0.1.5

### Patch Changes

- [#242](https://github.com/Naimikan/jarl/pull/242) [`7856434`](https://github.com/Naimikan/jarl/commit/7856434d7a2228aab39c9a2be2514aa278848d93) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Keep the state of a controlled field when its form is reset, which React also does after a form action. The number was lost, or replaced by `defaultValue`. With `value`, `onValueChange` is no longer called with the reason `'reset'`: if you relied on it, change the state in the button that resets the form.

## 0.1.4

### Patch Changes

- [#236](https://github.com/Naimikan/jarl/pull/236) [`95efd1d`](https://github.com/Naimikan/jarl/commit/95efd1db2ea5cdf36047fcd0c0c64c8cd4b3106f) Thanks [@Naimikan](https://github.com/Naimikan)! - useAnchored: Close when the arrow keys leave a radio, with `openOn: ['click', 'focus']`. The browser clicks the radio that the arrow keys reach, and that click kept the element open.

- [#234](https://github.com/Naimikan/jarl/pull/234) [`856f82c`](https://github.com/Naimikan/jarl/commit/856f82ca8dd782c517560ccc4d9df7ad522496c4) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Keep showing the `checked` you pass when the form is reset, which React also does after a form action. The checkbox went back to its first value, and your state did not know.

- [#232](https://github.com/Naimikan/jarl/pull/232) [`6f5a7a9`](https://github.com/Naimikan/jarl/commit/6f5a7a94c25159c8a60c82089f5a5b386f8eb216) Thanks [@Naimikan](https://github.com/Naimikan)! - Field: Add `Field`, `FieldLabel`, `FieldDescription`, `FieldError` and `useField`, which link a control with its label, its help and its error. `Input`, `InputNumber`, `Checkbox`, `RadioGroup` and `Switch` connect by themselves when they are inside a `Field`.

- [#237](https://github.com/Naimikan/jarl/pull/237) [`8bb4411`](https://github.com/Naimikan/jarl/commit/8bb441168873546267a4fcca6c293c6e8b4af0e8) Thanks [@Naimikan](https://github.com/Naimikan)! - Field: Add `FieldGroup` and `FieldLegend`, for several controls that answer one question, such as a list of checkboxes. The help and the error of the group are linked to it.

- [#235](https://github.com/Naimikan/jarl/pull/235) [`ee916f4`](https://github.com/Naimikan/jarl/commit/ee916f47bacafaff978e4ff94a179dc42b0cc917) Thanks [@Naimikan](https://github.com/Naimikan)! - Radio: Add `Radio`, `RadioGroup` and `useRadio`, to choose one option from a list. The group holds the name and the value, and takes its label, its help and its error from a `Field`.

- [#234](https://github.com/Naimikan/jarl/pull/234) [`856f82c`](https://github.com/Naimikan/jarl/commit/856f82ca8dd782c517560ccc4d9df7ad522496c4) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Keep showing the `checked` you pass when the form is reset, which React also does after a form action. The switch went back to its first value, and your state did not know.

- [#236](https://github.com/Naimikan/jarl/pull/236) [`95efd1d`](https://github.com/Naimikan/jarl/commit/95efd1db2ea5cdf36047fcd0c0c64c8cd4b3106f) Thanks [@Naimikan](https://github.com/Naimikan)! - Tooltip: Open on the radio that the arrow keys reach, and stay open. It closed at once, and in Safari it never opened.

## 0.1.3

### Patch Changes

- [#229](https://github.com/Naimikan/jarl/pull/229) [`bbfa598`](https://github.com/Naimikan/jarl/commit/bbfa598c6677f9c7db55a32eb359dd6f24689c26) Thanks [@Naimikan](https://github.com/Naimikan)! - useButton: Do not keep `data-active` in Chromium on a non-native element that is disabled while Space is held on it. This also fixes `DialogTrigger` and `DialogClose` with `nativeButton={false}`.

- [#229](https://github.com/Naimikan/jarl/pull/229) [`bbfa598`](https://github.com/Naimikan/jarl/commit/bbfa598c6677f9c7db55a32eb359dd6f24689c26) Thanks [@Naimikan](https://github.com/Naimikan)! - useCheckbox: Forget the press on a non-native element that is disabled while Space is held on it, so that a later press that ends there does not toggle it. This also fixes `useSwitch`.

- [#229](https://github.com/Naimikan/jarl/pull/229) [`bbfa598`](https://github.com/Naimikan/jarl/commit/bbfa598c6677f9c7db55a32eb359dd6f24689c26) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Correct a typed value that is out of `min` and `max`, or has more decimals than the format, when the field is disabled or made read-only before it loses the focus or you press Enter. `onValueChange` is called then, as in a field that is not locked.

- [#229](https://github.com/Naimikan/jarl/pull/229) [`bbfa598`](https://github.com/Naimikan/jarl/commit/bbfa598c6677f9c7db55a32eb359dd6f24689c26) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: End the hold of a stepper button on the release when a handler of yours, on the button or around it, stops the `pointerup` event, and when the field is rendered in an iframe through a portal. It kept stepping.

- [#229](https://github.com/Naimikan/jarl/pull/229) [`bbfa598`](https://github.com/Naimikan/jarl/commit/bbfa598c6677f9c7db55a32eb359dd6f24689c26) Thanks [@Naimikan](https://github.com/Naimikan)! - Tooltip: Call `onOpenChange(false)`, with the reason `programmatic`, when `disabled` turns on while `open` is `true`. The tooltip opened again once enabled, even with nobody on the trigger.

## 0.1.2

### Patch Changes

- [#220](https://github.com/Naimikan/jarl/pull/220) [`824a962`](https://github.com/Naimikan/jarl/commit/824a96249319208b36915c357eaeb88678eda03e) Thanks [@Naimikan](https://github.com/Naimikan)! - Button: Announce a button with `disabled` and `focusable` as disabled when it also has `aria-disabled={false}`. The same goes for a disabled non-native element with `useButton`, `focusable` or not, and for the stepper buttons of `InputNumber` at their limit.

- [#227](https://github.com/Naimikan/jarl/pull/227) [`c1a7969`](https://github.com/Naimikan/jarl/commit/c1a7969cd1d8cd98328025510a1ea6328e80aa00) Thanks [@Naimikan](https://github.com/Naimikan)! - Button: Type the `role` that `useButton` returns as the one you pass. With `role: 'menuitem' as const`, the result was `never` and did not compile. When your props can carry any `role`, the returned one is no longer typed as `'button'`: code that relied on that type, such as a variable annotated with `UseButtonReturn<UseButtonProps>`, may need the wider one.

- [#225](https://github.com/Naimikan/jarl/pull/225) [`1b248bf`](https://github.com/Naimikan/jarl/commit/1b248bf745f98e8a2fb75e6ec8b49d87da4006a0) Thanks [@Naimikan](https://github.com/Naimikan)! - Button: Keep the button role of a `useButton` with `nativeButton: false` when it gets `role={undefined}`. Any other `role` you pass still wins.

- [#222](https://github.com/Naimikan/jarl/pull/222) [`c88663a`](https://github.com/Naimikan/jarl/commit/c88663a991a4a38d45f26d5108e801bf580ea5f9) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Announce the real state of a non-native element that uses `useCheckbox`, even when it also gets an `aria-checked`. Set the state with `checked` or `indeterminate`.

- [#221](https://github.com/Naimikan/jarl/pull/221) [`bf4a6c0`](https://github.com/Naimikan/jarl/commit/bf4a6c09af1b1493057743dd3cbbfa33b5b7d9e7) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Announce a checkbox with `disabled` and `focusable` as disabled when it also has `aria-disabled={false}`. The same goes for a disabled non-native element with `useCheckbox`, `focusable` or not.

- [#223](https://github.com/Naimikan/jarl/pull/223) [`c483d0c`](https://github.com/Naimikan/jarl/commit/c483d0cbdaf50c76761971a938c65fc7c0f0bf6a) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Announce an `invalid` checkbox as invalid when it also gets `aria-invalid={undefined}`. Any other `aria-invalid` you pass still wins.

- [#227](https://github.com/Naimikan/jarl/pull/227) [`c1a7969`](https://github.com/Naimikan/jarl/commit/c1a7969cd1d8cd98328025510a1ea6328e80aa00) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Type the `role` that `useCheckbox` returns as the one you pass. With `role: 'menuitemcheckbox' as const`, the result was `never` and did not compile. When your props can carry any `role`, the returned one is no longer typed as `'checkbox'`: code that relied on that type, such as a variable annotated with `UseCheckboxReturn<HTMLDivElement, UseCheckboxProps<HTMLDivElement>>`, may need the wider one.

- [#224](https://github.com/Naimikan/jarl/pull/224) [`8a0979c`](https://github.com/Naimikan/jarl/commit/8a0979ceb256c2aa28024a17da5a6e817d653b0d) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Fall back to its own `tabIndex` with `tabIndex={undefined}`, so a `useCheckbox` with `nativeInput: false` can be reached with Tab and `focusable={false}` still leaves the tab order. `useCheckbox` also keeps its role with `role={undefined}`. Any other value you pass still wins.

- [#221](https://github.com/Naimikan/jarl/pull/221) [`bf4a6c0`](https://github.com/Naimikan/jarl/commit/bf4a6c09af1b1493057743dd3cbbfa33b5b7d9e7) Thanks [@Naimikan](https://github.com/Naimikan)! - Input: Announce a field with `disabled` and `focusable` as disabled when it also has `aria-disabled={false}`. It also applies to `InputNumber`.

- [#223](https://github.com/Naimikan/jarl/pull/223) [`c483d0c`](https://github.com/Naimikan/jarl/commit/c483d0cbdaf50c76761971a938c65fc7c0f0bf6a) Thanks [@Naimikan](https://github.com/Naimikan)! - Input: Announce an `invalid` field as invalid when it also gets `aria-invalid={undefined}`. Any other `aria-invalid` you pass still wins.

- [#223](https://github.com/Naimikan/jarl/pull/223) [`c483d0c`](https://github.com/Naimikan/jarl/commit/c483d0cbdaf50c76761971a938c65fc7c0f0bf6a) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Announce an invalid field as invalid when it also gets `aria-invalid={undefined}`: with `invalid`, out of `min` and `max`, or with a text that is not a number. Any other `aria-invalid` you pass still wins.

- [#225](https://github.com/Naimikan/jarl/pull/225) [`1b248bf`](https://github.com/Naimikan/jarl/commit/1b248bf745f98e8a2fb75e6ec8b49d87da4006a0) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Keep its own `inputMode`, `autoComplete` and `spellCheck` when they are `undefined`, so a phone still shows the numeric keyboard. Any other value you pass still wins.

- [#224](https://github.com/Naimikan/jarl/pull/224) [`8a0979c`](https://github.com/Naimikan/jarl/commit/8a0979ceb256c2aa28024a17da5a6e817d653b0d) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Leave the tab order with `focusable={false}` when it also gets `tabIndex={undefined}`. Any other `tabIndex` you pass still wins.

- [#224](https://github.com/Naimikan/jarl/pull/224) [`8a0979c`](https://github.com/Naimikan/jarl/commit/8a0979ceb256c2aa28024a17da5a6e817d653b0d) Thanks [@Naimikan](https://github.com/Naimikan)! - Input: Leave the tab order with `focusable={false}` when it also gets `tabIndex={undefined}`. Any other `tabIndex` you pass still wins.

- [#215](https://github.com/Naimikan/jarl/pull/215) [`56711d4`](https://github.com/Naimikan/jarl/commit/56711d42eb25fa15b7ae76e961bd734e481eaf30) Thanks [@Naimikan](https://github.com/Naimikan)! - Button: Keep `data-disabled` when the part that renders it is disabled and `focusable`, as in `<DialogTrigger disabled focusable render={<Button />} />` or an `InputNumberIncrement` at its limit. It was announced as disabled, but did not look so.

- [#216](https://github.com/Naimikan/jarl/pull/216) [`08f9421`](https://github.com/Naimikan/jarl/commit/08f94212fa5c2472947e1ce7f9318e06fb2f152f) Thanks [@Naimikan](https://github.com/Naimikan)! - Dialog: Do not run `onClick`, the key handlers and the ones that start a press of the element in the `render` of a disabled `DialogTrigger` or `DialogClose`, as in `render={<Button onClick={save} />}`. It also applies to the stepper buttons of `InputNumber`.

- [#217](https://github.com/Naimikan/jarl/pull/217) [`cd55cea`](https://github.com/Naimikan/jarl/commit/cd55cea605aa949fe026f8c2c07736f0651f5c96) Thanks [@Naimikan](https://github.com/Naimikan)! - Dialog: Keep the `type` of the element in the `render` of `DialogTrigger` and `DialogClose`, and its `role` and `tabIndex` with `nativeButton={false}`, as in `render={<div role="menuitem" tabIndex={-1}>Rename</div>}`. The defaults of the part replaced them. With `render`, put the text and every prop on your element.

- [#216](https://github.com/Naimikan/jarl/pull/216) [`08f9421`](https://github.com/Naimikan/jarl/commit/08f94212fa5c2472947e1ce7f9318e06fb2f152f) Thanks [@Naimikan](https://github.com/Naimikan)! - Button: Keep `aria-disabled` with `focusable`, and `tabIndex` with `focusable={false}`, on a `Button` in a `render` function, as in `<DialogTrigger disabled render={(props) => <Button {...props} focusable />} />`. It looked disabled, but was announced as enabled. A non-native element with `useButton` in the `render` of a disabled part is no longer in the tab order.

- [#217](https://github.com/Naimikan/jarl/pull/217) [`cd55cea`](https://github.com/Naimikan/jarl/commit/cd55cea605aa949fe026f8c2c07736f0651f5c96) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Keep the `aria-label`, `tabIndex`, `type` and content of the element in the `render` of `InputNumberIncrement` and `InputNumberDecrement`, as in `render={<Button aria-label="One more">+</Button>}`. The label, the tab stop and the icon of the stepper replaced them. An element with only an icon now needs its own `aria-label`.

- [#208](https://github.com/Naimikan/jarl/pull/208) [`72a8849`](https://github.com/Naimikan/jarl/commit/72a8849002f7a55cf1e69866f8dbc8fdcb6b90ff) Thanks [@Naimikan](https://github.com/Naimikan)! - Teach AI agents, in the skill, to build a row of settings with `Switch` that also changes when you press its text, and to pick a red that can be read in a menu.

- [#219](https://github.com/Naimikan/jarl/pull/219) [`43056ce`](https://github.com/Naimikan/jarl/commit/43056ce5b9928e75688344a8ffc4238018d893b2) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Do not step on a click from the keyboard or a screen reader, or when a finger is lifted, on a stepper button with `aria-disabled="true"`.

- [#218](https://github.com/Naimikan/jarl/pull/218) [`a7012a4`](https://github.com/Naimikan/jarl/commit/a7012a4ce088fd71fca29fce725b9871385b85ad) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Stop stepping when a stepper button is disabled while it is held, with its own `disabled`, the one of the element in its `render` or a `<fieldset>`.

- [#222](https://github.com/Naimikan/jarl/pull/222) [`c88663a`](https://github.com/Naimikan/jarl/commit/c88663a991a4a38d45f26d5108e801bf580ea5f9) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Announce the real state of a non-native element that uses `useSwitch`, even when it also gets an `aria-checked`. Set the state with `checked`.

- [#221](https://github.com/Naimikan/jarl/pull/221) [`bf4a6c0`](https://github.com/Naimikan/jarl/commit/bf4a6c09af1b1493057743dd3cbbfa33b5b7d9e7) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Announce a switch with `disabled` and `focusable` as disabled when it also has `aria-disabled={false}`. The same goes for a disabled non-native element with `useSwitch`, `focusable` or not.

- [#223](https://github.com/Naimikan/jarl/pull/223) [`c483d0c`](https://github.com/Naimikan/jarl/commit/c483d0cbdaf50c76761971a938c65fc7c0f0bf6a) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Announce an `invalid` switch as invalid when it also gets `aria-invalid={undefined}`. Any other `aria-invalid` you pass still wins.

- [#224](https://github.com/Naimikan/jarl/pull/224) [`8a0979c`](https://github.com/Naimikan/jarl/commit/8a0979ceb256c2aa28024a17da5a6e817d653b0d) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Fall back to its own `tabIndex` with `tabIndex={undefined}`, so a `useSwitch` with `nativeInput: false` can be reached with Tab and `focusable={false}` still leaves the tab order. Any other `tabIndex` you pass still wins.

- [#226](https://github.com/Naimikan/jarl/pull/226) [`02c957d`](https://github.com/Naimikan/jarl/commit/02c957df2ec1c4b5e43d86992fd1886ddd25875e) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Keep the content of `SwitchThumb` out of the name of the switch with `aria-hidden={undefined}`. Any other value you pass still wins.

## 0.1.1

### Patch Changes

- [#184](https://github.com/Naimikan/jarl/pull/184) [`3df7911`](https://github.com/Naimikan/jarl/commit/3df79114dd21e9b7b2cd2db33184a539f90265c9) Thanks [@Naimikan](https://github.com/Naimikan)! - Link the documentation in Markdown (`llms.txt`) from the README, for AI agents.

- [#199](https://github.com/Naimikan/jarl/pull/199) [`6b9157a`](https://github.com/Naimikan/jarl/commit/6b9157a1e7bd0bfceed2279f194ea5aa37ebb6d2) Thanks [@Naimikan](https://github.com/Naimikan)! - Update the link of the README to the browser support table, which is now in the Project status page.

- [#196](https://github.com/Naimikan/jarl/pull/196) [`4b24664`](https://github.com/Naimikan/jarl/commit/4b24664f9cc9379f2a3a1264a5737e2feddea862) Thanks [@Naimikan](https://github.com/Naimikan)! - Include the skill for AI agents in the package, in `skills/jarl`, so it matches the installed version. `npx skills sync` links it for your agent.

- [#205](https://github.com/Naimikan/jarl/pull/205) [`e177d3d`](https://github.com/Naimikan/jarl/commit/e177d3d8ee55d33737b2a62bf72c0bf16127293c) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Add `Switch`, for a setting that applies at once, with `SwitchControl` and `SwitchThumb` to put an icon or any other content in its thumb, and the `useSwitch` hook. The theme styles it in `switch.css`.

- [#191](https://github.com/Naimikan/jarl/pull/191) [`f2f8539`](https://github.com/Naimikan/jarl/commit/f2f85393b34e9eedfc33849dce6209a00041be40) Thanks [@Naimikan](https://github.com/Naimikan)! - useFloating: Warn in development when the element is open but cannot be shown, because a `ref` next to `{...getFloatingProps()}` replaced the hook's. `useAnchored`, `useDialog` and `useTooltip` warn too.

## 0.1.0

### Minor Changes

- First release, with the components and hooks below. Until 1.0, a minor version can include breaking changes.
- Button: A native button with the disabled state handled, and `useButton` to give another element the behavior of a button.
- Checkbox: A native checkbox with a label, an indeterminate state, an invalid state and a disabled state that can keep focus.
- Dialog: Modal and non-modal dialogs that handle focus, Escape and presses outside, also when one opens another. A modal one also stops the page from scrolling.
- Input: A native text field with an `onValueChange` callback, and `InputGroup` to put a unit, an icon or a button around it.
- InputNumber: A number field with keyboard steps, formatted values and optional stepper buttons.
- Tooltip: A short message next to a control, on hover and on keyboard focus.
- `useFloating` shows an element above the page and closes it with Escape or a press outside.
- `useAnchored` places a floating element next to the one that opens it, with CSS anchor positioning.
