/// <reference lib="dom" />

import { beforeEach } from 'vitest';

// Real input reaches React outside `act()`, as it does for a user: the tests wait for what they expect
// instead. Testing Library turns the flag on before the tests of each file.
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

// Vitest focuses the frame of the test before it clicks or types, but not before `userEvent.tab()`. When the
// frame does not have the focus, Firefox may leave that first Tab on the `<body>`.
beforeEach(() => window.focus());
