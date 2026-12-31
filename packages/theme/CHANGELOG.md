# @jarl-ui/theme

## 0.2.2

### Patch Changes

- [#293](https://github.com/Naimikan/jarl/pull/293) [`6eaa05a`](https://github.com/Naimikan/jarl/commit/6eaa05a9374bb98b9d4065c402a13743491cd220) Thanks [@Naimikan](https://github.com/Naimikan)! - NativeSelect: Add `NativeSelect`, a native `<select>` with the look and the states of an `Input`, for one option or, with `multiple`, several. It keeps a controlled value when its form is reset, and with `disabled` and `focusable` it can still be read and sent. In the theme, a `<select>` of yours with the `jarl-input` class no longer has the background of a read-only field.

## 0.2.1

### Patch Changes

- [#279](https://github.com/Naimikan/jarl/pull/279) [`ef852b8`](https://github.com/Naimikan/jarl/commit/ef852b80d11bab89ce5ce5489d1e3c4b183877fa) Thanks [@Naimikan](https://github.com/Naimikan)! - Input: An addon of an `InputGroup` with no room at the side of the field goes to a row of its own. Before, the group cut off the stepper buttons of an `InputNumber` and broke a text letter by letter, in a narrow column or with large text. A group may now have two rows where it was squeezed into one, such as in a table, or with a button of a long text: give it a `min-inline-size` to keep one.

## 0.2.0

### Minor Changes

- [#255](https://github.com/Naimikan/jarl/pull/255) [`b73fd89`](https://github.com/Naimikan/jarl/commit/b73fd89bd26dc7460a581208b9eacf0d0b4eb90b) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Show an asterisk after the text of a required checkbox, as `FieldLabel` does. If you marked it in the text, with an asterisk or a word such as "required", remove that mark. If you hide the asterisk of `FieldLabel` to mark the optional fields instead, hide this one too: see Theming on the Field page.

- [#255](https://github.com/Naimikan/jarl/pull/255) [`b73fd89`](https://github.com/Naimikan/jarl/commit/b73fd89bd26dc7460a581208b9eacf0d0b4eb90b) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Show an asterisk after the text of a required switch, as `FieldLabel` does. In a `jarl-switch-row`, put the text in a `<span>` to get the asterisk. If you marked it in the text, with an asterisk or a word such as "required", remove that mark. If you hide the asterisk of `FieldLabel` to mark the optional fields instead, hide this one too: see Theming on the Field page.

### Patch Changes

- [#255](https://github.com/Naimikan/jarl/pull/255) [`b73fd89`](https://github.com/Naimikan/jarl/commit/b73fd89bd26dc7460a581208b9eacf0d0b4eb90b) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Make the border of an invalid checkbox twice as wide, so it does not depend on the color alone. `--jarl-checkbox-invalid-shadow: none` leaves only the color.

- [#254](https://github.com/Naimikan/jarl/pull/254) [`e87efb2`](https://github.com/Naimikan/jarl/commit/e87efb2594ce898d785557b1011b71281fb2d6c0) Thanks [@Naimikan](https://github.com/Naimikan)! - Field: Show in each label the asterisk and the gray of its own control when a dialog opens from a field of another dialog, or a radio group is inside an option of another one.

- [#256](https://github.com/Naimikan/jarl/pull/256) [`b38bc06`](https://github.com/Naimikan/jarl/commit/b38bc063982cce314e7a349df7fb2833bf848e40) Thanks [@Naimikan](https://github.com/Naimikan)! - Input: Choose where an `InputGroupAddon` goes with `data-placement="top"` or `"bottom"`, a row of its own inside the frame, and with `data-align="start"`, `"center"` or `"end"` next to a field with several lines.

- [#255](https://github.com/Naimikan/jarl/pull/255) [`b73fd89`](https://github.com/Naimikan/jarl/commit/b73fd89bd26dc7460a581208b9eacf0d0b4eb90b) Thanks [@Naimikan](https://github.com/Naimikan)! - Input: Make the border of an invalid field or group twice as wide, so it does not depend on the color alone. `--jarl-input-invalid-shadow: none` leaves only the color.

- [#260](https://github.com/Naimikan/jarl/pull/260) [`7547627`](https://github.com/Naimikan/jarl/commit/7547627cc5b25ec75b57f0c62568a6ffaac33883) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Show the pressed look of a stepper button with `nativeButton={false}` while Space or Enter is held.

- [#260](https://github.com/Naimikan/jarl/pull/260) [`7547627`](https://github.com/Naimikan/jarl/commit/7547627cc5b25ec75b57f0c62568a6ffaac33883) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Remove the extra space between the field and a unit when the `InputGroup` has stepper buttons too.

- [#255](https://github.com/Naimikan/jarl/pull/255) [`b73fd89`](https://github.com/Naimikan/jarl/commit/b73fd89bd26dc7460a581208b9eacf0d0b4eb90b) Thanks [@Naimikan](https://github.com/Naimikan)! - Radio: Make the border of an invalid radio twice as wide, so it does not depend on the color alone. `--jarl-radio-invalid-shadow: none` leaves only the color.

- [#255](https://github.com/Naimikan/jarl/pull/255) [`b73fd89`](https://github.com/Naimikan/jarl/commit/b73fd89bd26dc7460a581208b9eacf0d0b4eb90b) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Make the border of an invalid switch twice as wide, so it does not depend on the color alone. `--jarl-switch-invalid-shadow: none` leaves only the color.

- [#256](https://github.com/Naimikan/jarl/pull/256) [`b38bc06`](https://github.com/Naimikan/jarl/commit/b38bc063982cce314e7a349df7fb2833bf848e40) Thanks [@Naimikan](https://github.com/Naimikan)! - Textarea: Add `Textarea`, a field for text of more than one line. With `data-autogrow`, the theme makes it grow with its text, from `rows` up to `--jarl-textarea-max-rows`.

- [#266](https://github.com/Naimikan/jarl/pull/266) [`a62ea52`](https://github.com/Naimikan/jarl/commit/a62ea52b94014c45511e681285061ede8391a717) Thanks [@Naimikan](https://github.com/Naimikan)! - Tooltip: Put the message above or below its trigger in browsers without CSS anchor positioning, such as Safari 18, instead of in a corner of the window. There, `placement` and the arrow have no effect.

## 0.1.5

### Patch Changes

- [#246](https://github.com/Naimikan/jarl/pull/246) [`b779030`](https://github.com/Naimikan/jarl/commit/b7790307f451bbbcc186e67002bc4d540b2e0c6e) Thanks [@Naimikan](https://github.com/Naimikan)! - Button: Look like the form controls in the same states. A disabled button takes their border and, unless it is `outline` or `ghost`, their fill; one with `data-color` keeps its colors. The focus ring is 2px away instead of 4px, and the colors take 120ms to change, or none with reduced motion. With a text of 16px and a line height of 1.5, the button is 40px tall, like an Input. The border of a `solid` or color button follows its fill on hover and while pressed: it is transparent now, and one that you set with `--jarl-button-border-color` stays in every state. To get the old values back, set `--jarl-button-py` to `0.375rem`, `--jarl-button-focus-outline-offset` to `4px`, `--jarl-button-disabled-bg` to `var(--jarl-color-surface)` and `--jarl-button-disabled-border-color` to `var(--jarl-color-border)`.

- [#246](https://github.com/Naimikan/jarl/pull/246) [`b779030`](https://github.com/Naimikan/jarl/commit/b7790307f451bbbcc186e67002bc4d540b2e0c6e) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Change the fill of a checked box a little on hover, and `--jarl-checkbox-hover-border-color` no longer changes the border of a checked one. The mark previewed on hover is red when the box is invalid, the focus ring of the label is rounded, and in forced colors an invalid box has a dashed border.

- [#248](https://github.com/Naimikan/jarl/pull/248) [`8e415b3`](https://github.com/Naimikan/jarl/commit/8e415b3c087e078b2de2b69be35f7df74d8c9cc5) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Stop the click target of a box at the end of a container from making it scroll, by up to 4px. In a flex or grid container with `align-items: baseline`, the bottom of the box is on that line now, so the checkbox is 2px higher. If your CSS puts the text of `.jarl-checkbox-label` first, in a line with other text, add `vertical-align: baseline` to it: without it the label sits 2px low.

- [#246](https://github.com/Naimikan/jarl/pull/246) [`b779030`](https://github.com/Naimikan/jarl/commit/b7790307f451bbbcc186e67002bc4d540b2e0c6e) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Give the line of the stepper buttons the border color of a disabled field when the field is disabled. If you set `--jarl-input-number-stepper-border-color` on a container, set it on `.jarl-input-group` to keep it in a disabled field. The colors of the buttons change in 120ms, or at once with reduced motion.

- [#246](https://github.com/Naimikan/jarl/pull/246) [`b779030`](https://github.com/Naimikan/jarl/commit/b7790307f451bbbcc186e67002bc4d540b2e0c6e) Thanks [@Naimikan](https://github.com/Naimikan)! - Input: Make the field and the group 44px tall on touch screens, like Button. A `Button` inside a group fills that height, at 34px, instead of making the group taller. In forced colors, the focus ring of a group has the system's focus color, and a disabled field no longer looks invalid.

- [#246](https://github.com/Naimikan/jarl/pull/246) [`b779030`](https://github.com/Naimikan/jarl/commit/b7790307f451bbbcc186e67002bc4d540b2e0c6e) Thanks [@Naimikan](https://github.com/Naimikan)! - Radio: Change the fill of the chosen option a little on hover, and `--jarl-radio-hover-border-color` no longer changes the border of a chosen one. The dot previewed on hover is red when the option is invalid, the focus ring of the label is rounded, and in forced colors an invalid option has a dashed border. The `<legend>` of a disabled RadioGroup is gray, as in a FieldGroup.

- [#248](https://github.com/Naimikan/jarl/pull/248) [`8e415b3`](https://github.com/Naimikan/jarl/commit/8e415b3c087e078b2de2b69be35f7df74d8c9cc5) Thanks [@Naimikan](https://github.com/Naimikan)! - Radio: Stop the click target of a circle at the end of a container from making it scroll, by up to 4px. In a flex or grid container with `align-items: baseline`, the bottom of the circle is on that line now, so the radio is 4px higher. If your CSS puts the text of `.jarl-radio-label` first, in a line with other text, add `vertical-align: baseline` to it: without it the label sits 4px low.

- [#246](https://github.com/Naimikan/jarl/pull/246) [`b779030`](https://github.com/Naimikan/jarl/commit/b7790307f451bbbcc186e67002bc4d540b2e0c6e) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Take the hover fill of a Button instead of the pressed one, change in 120ms like the other controls, leave 0.5rem before the text as in Checkbox and Radio, round the focus ring of the label, and give an invalid switch a dashed border in forced colors.

- [#248](https://github.com/Naimikan/jarl/pull/248) [`8e415b3`](https://github.com/Naimikan/jarl/commit/8e415b3c087e078b2de2b69be35f7df74d8c9cc5) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Stop the click target of a switch at the end of a container from making it scroll, by 1px.

## 0.1.4

### Patch Changes

- [#238](https://github.com/Naimikan/jarl/pull/238) [`2016d4e`](https://github.com/Naimikan/jarl/commit/2016d4eae56cd686e961a2126bb09b9cf80c1584) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Center the check mark at every size. With `--jarl-checkbox-size: 1.25rem` it was half a pixel off.

- [#240](https://github.com/Naimikan/jarl/pull/240) [`92cef85`](https://github.com/Naimikan/jarl/commit/92cef851e17572ce3a083c5fa0fe9aa4ca4c5de6) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Place the control a whole number of pixels below the top of its label. With a text of 14px it was at half a pixel, and Firefox drew its check mark off center.

- [#235](https://github.com/Naimikan/jarl/pull/235) [`ee916f4`](https://github.com/Naimikan/jarl/commit/ee916f47bacafaff978e4ff94a179dc42b0cc917) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Show no mark on hover in forced colors, where it looked checked.

- [#235](https://github.com/Naimikan/jarl/pull/235) [`ee916f4`](https://github.com/Naimikan/jarl/commit/ee916f47bacafaff978e4ff94a179dc42b0cc917) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Wrap a word of the label that is longer than its room, instead of letting it out of its container.

- [#232](https://github.com/Naimikan/jarl/pull/232) [`6f5a7a9`](https://github.com/Naimikan/jarl/commit/6f5a7a94c25159c8a60c82089f5a5b386f8eb216) Thanks [@Naimikan](https://github.com/Naimikan)! - Field: Add `Field`, `FieldLabel`, `FieldDescription`, `FieldError` and `useField`, which link a control with its label, its help and its error. `Input`, `InputNumber`, `Checkbox`, `RadioGroup` and `Switch` connect by themselves when they are inside a `Field`.

- [#237](https://github.com/Naimikan/jarl/pull/237) [`8bb4411`](https://github.com/Naimikan/jarl/commit/8bb441168873546267a4fcca6c293c6e8b4af0e8) Thanks [@Naimikan](https://github.com/Naimikan)! - Field: Add `FieldGroup` and `FieldLegend`, for several controls that answer one question, such as a list of checkboxes. The help and the error of the group are linked to it.

- [#235](https://github.com/Naimikan/jarl/pull/235) [`ee916f4`](https://github.com/Naimikan/jarl/commit/ee916f47bacafaff978e4ff94a179dc42b0cc917) Thanks [@Naimikan](https://github.com/Naimikan)! - Radio: Add `Radio`, `RadioGroup` and `useRadio`, to choose one option from a list. The group holds the name and the value, and takes its label, its help and its error from a `Field`.

- [#235](https://github.com/Naimikan/jarl/pull/235) [`ee916f4`](https://github.com/Naimikan/jarl/commit/ee916f47bacafaff978e4ff94a179dc42b0cc917) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Wrap a word of the label that is longer than its room, instead of letting it out of its container.

## 0.1.3

No changes in this release.

## 0.1.2

### Patch Changes

- [#213](https://github.com/Naimikan/jarl/pull/213) [`f90983e`](https://github.com/Naimikan/jarl/commit/f90983ea65c4a8c92002d9e995e4acf6d0e08232) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Keep the digits the same width, and no gap around stepper buttons rendered as a `Button`, when `input.css` loads after `input-number.css` or `index.css`. The focus ring of those buttons is no longer cut off when `button.css` loads last.

- [#214](https://github.com/Naimikan/jarl/pull/214) [`242f125`](https://github.com/Naimikan/jarl/commit/242f125a91f692e21af73757580294e476ed8091) Thanks [@Naimikan](https://github.com/Naimikan)! - InputNumber: Show the colors of a `Button` in the `render` of a stepper button, whatever the order of the CSS files. The icon of a `solid` one could not be seen. The variables of `Button` set those colors, not `--jarl-input-number-stepper-*`, and the button keeps the shape of a stepper, with no border of its own.

- [#213](https://github.com/Naimikan/jarl/pull/213) [`f90983e`](https://github.com/Naimikan/jarl/commit/f90983ea65c4a8c92002d9e995e4acf6d0e08232) Thanks [@Naimikan](https://github.com/Naimikan)! - Say in the README to load `index.css` or the separate files, not both, and link to the page of each component for the files it needs.

## 0.1.1

### Patch Changes

- [#206](https://github.com/Naimikan/jarl/pull/206) [`993fb5e`](https://github.com/Naimikan/jarl/commit/993fb5ee2091e86503365b585287e06788d7812b) Thanks [@Naimikan](https://github.com/Naimikan)! - Checkbox: Print the fill and the mark, so a checked checkbox can be told from an unchecked one on paper.

- [#184](https://github.com/Naimikan/jarl/pull/184) [`3df7911`](https://github.com/Naimikan/jarl/commit/3df79114dd21e9b7b2cd2db33184a539f90265c9) Thanks [@Naimikan](https://github.com/Naimikan)! - Link the documentation in Markdown (`llms.txt`) from the README, for AI agents.

- [#205](https://github.com/Naimikan/jarl/pull/205) [`e177d3d`](https://github.com/Naimikan/jarl/commit/e177d3d8ee55d33737b2a62bf72c0bf16127293c) Thanks [@Naimikan](https://github.com/Naimikan)! - Switch: Add `Switch`, for a setting that applies at once, with `SwitchControl` and `SwitchThumb` to put an icon or any other content in its thumb, and the `useSwitch` hook. The theme styles it in `switch.css`.

## 0.1.0

### Minor Changes

- First release: design tokens and styles for Button, Checkbox, Dialog, Input, InputNumber and Tooltip, in light and dark mode, inside the `jarl` cascade layer.
