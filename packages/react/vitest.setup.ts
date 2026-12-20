import { configure } from '@testing-library/react';

// Mounts, unmounts and mounts again every component, as React does in development: effects without
// cleanup and refs handled during render fail the tests.
configure({ reactStrictMode: true });
