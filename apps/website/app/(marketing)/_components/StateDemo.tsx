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
  tag: string;
}

/** They do not change, so they are not marked. */
const FIXED_ATTRIBUTES = ['aria-label', 'aria-valuemin', 'aria-valuemax'];

const ATTRIBUTES = [
  ...FIXED_ATTRIBUTES,
  'aria-valuenow',
  'aria-invalid',
  'data-invalid',
  'disabled',
  'data-disabled',
];

/** What the server renders: a button waits for its field to know if it can be used. */
const SERVER_STATE: ElementState[] = [
  {
    attributes: [
      ['aria-valuemin', '1'],
      ['aria-valuemax', '10'],
      ['aria-valuenow', '1'],
    ],
    tag: 'input',
  },
  ...['One seat less', 'One seat more'].map(
    (label): ElementState => ({
      attributes: [
        ['aria-label', label],
        ['disabled', ''],
        ['data-disabled', 'true'],
      ],
      tag: 'button',
    }),
  ),
];

const readState = (group: HTMLElement): ElementState[] =>
  [...group.querySelectorAll('input, button')].map((element) => ({
    attributes: ATTRIBUTES.flatMap((name) => {
      const value = element.getAttribute(name);

      return value === null ? [] : [[name, value] satisfies [string, string]];
    }),
    tag: element.localName,
  }));

/** A field next to the attributes it has at each moment, read from the page. */
export const StateDemo = () => {
  const groupRef = useRef<HTMLDivElement>(null);
  const [elements, setElements] = useState(SERVER_STATE);

  useEffect(() => {
    const group = groupRef.current;

    if (!group) {
      return;
    }

    const update = () => setElements(readState(group));
    const observer = new MutationObserver(update);
    observer.observe(group, { attributeFilter: ATTRIBUTES, subtree: true });
    // The buttons may have changed already, on hydration.
    update();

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
        {elements.map(({ attributes, tag }) => (
          <code className="state-demo__element" key={`${tag} ${attributes[0]}`}>
            {`<${tag}`}
            {attributes.map(([name, value]) => {
              const text = value ? `${name}="${value}"` : name;

              return (
                <span className="state-demo__attribute" key={name}>
                  {'\n  '}
                  {FIXED_ATTRIBUTES.includes(name) ? text : <mark>{text}</mark>}
                </span>
              );
            })}
            {'>'}
          </code>
        ))}
      </pre>
    </div>
  );
};
