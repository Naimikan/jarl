---
"@jarl-ui/theme": patch
---

Input: An addon of an `InputGroup` with no room at the side of the field goes to a row of its own. Before, the group cut off the stepper buttons of an `InputNumber` and broke a text letter by letter, in a narrow column or with large text. A group may now have two rows where it was squeezed into one, such as in a table, or with a button of a long text: give it a `min-inline-size` to keep one.
