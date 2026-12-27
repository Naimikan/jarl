'use client';

import { useEffect, useRef, useState } from 'react';

import { InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberIncrement,
} from '@jarl-ui/react/input-number';

interface ElementState {
  attributes: [name: string, value: string][];
  label?: string;
  tag: string;
}

/** They do not change, so they are not marked. */
const LIMITS = ['aria-valuemin', 'aria-valuemax'];

const STATE_ATTRIBUTES = [
  ...LIMITS,
  'aria-valuenow',
  'aria-invalid',
  'data-invalid',
  'disabled',
  'data-disabled',
];

/** What the server renders, before the attributes can be read. `tests/home.spec.ts` compares the two. */
const INITIAL_STATE: ElementState[] = [
  {
    attributes: [
      ['aria-valuemin', '1'],
      ['aria-valuemax', '10'],
      ['aria-valuenow', '1'],
    ],
    tag: 'input',
  },
  {
    attributes: [
      ['disabled', ''],
      ['data-disabled', 'true'],
    ],
    label: 'One seat less',
    tag: 'button',
  },
  { attributes: [], label: 'One seat more', tag: 'button' },
];

const readState = (group: HTMLElement): ElementState[] =>
  [...group.querySelectorAll('input, button')].map((element) => ({
    attributes: STATE_ATTRIBUTES.flatMap((name) => {
      const value = element.getAttribute(name);

      return value === null ? [] : [[name, value] satisfies [string, string]];
    }),
    label: element.getAttribute('aria-label') ?? undefined,
    tag: element.localName,
  }));

/** A field next to the attributes it has at each moment, read from the page. */
export const StateDemo = () => {
  const groupRef = useRef<HTMLDivElement>(null);
  const [elements, setElements] = useState(INITIAL_STATE);

  useEffect(() => {
    const group = groupRef.current;

    if (!group) {
      return;
    }

    const observer = new MutationObserver(() => setElements(readState(group)));
    observer.observe(group, { attributeFilter: STATE_ATTRIBUTES, subtree: true });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="state-demo">
      <div className="state-demo__field">
        <label htmlFor="state-demo-seats">Seats</label>
        <InputGroup ref={groupRef}>
          <InputNumber defaultValue={1} id="state-demo-seats" max={10} min={1} />
          <InputGroupAddon>
            <InputNumberDecrement aria-label="One seat less" />
            <InputNumberIncrement aria-label="One seat more" />
          </InputGroupAddon>
        </InputGroup>
      </div>
      <pre className="state-demo__code">
        {elements.map(({ attributes, label, tag }) => (
          <code className="state-demo__element" key={label ?? tag}>
            {`<${tag}`}
            {label && ` aria-label="${label}"`}
            {attributes.map(([name, value]) => (
              <span className="state-demo__attribute" key={name}>
                {'\n  '}
                {LIMITS.includes(name) ? (
                  `${name}="${value}"`
                ) : (
                  <mark>{value ? `${name}="${value}"` : name}</mark>
                )}
              </span>
            ))}
            {'>'}
          </code>
        ))}
      </pre>
    </div>
  );
};
