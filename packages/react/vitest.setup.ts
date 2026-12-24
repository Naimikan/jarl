import { configure } from '@testing-library/react';
import { afterAll, beforeEach } from 'vitest';

// Mounts, unmounts and mounts again every component, as React does in development: effects without
// cleanup and refs handled during render fail the tests.
configure({ reactStrictMode: true });

// React reports its warnings, such as an update outside `act()`, with `console.error`: they fail the
// test instead of getting lost in the log. A test that expects one replaces `console.error` itself.
const logError = console.error;
const errors: Error[] = [];

// `format` of `node:util` does not exist in the browser tests.
const format = (message: unknown, ...values: unknown[]) =>
  [String(message).replace(/%s/g, () => String(values.shift())), ...values].join(' ');

const reportError = (...args: [unknown?, ...unknown[]]) => {
  errors.push(new Error(`console.error in a test: ${format(...args)}`));
  logError(...args);
};

const throwReported = () => {
  const [first] = errors.splice(0);

  if (first) {
    throw first;
  }
};

console.error = reportError;

beforeEach(({ onTestFinished }) => {
  // Again for each test: the one before may have left its mock.
  console.error = reportError;

  // After every `afterEach`, so it also sees what unmounting the components logs.
  onTestFinished(throwReported);
});

// What was logged after the last test.
afterAll(throwReported);
