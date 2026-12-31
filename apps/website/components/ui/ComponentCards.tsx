import { IconSearch } from '@tabler/icons-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Checkbox } from '@jarl-ui/react/checkbox';
import { Field, FieldDescription, FieldLabel } from '@jarl-ui/react/field';
import { Input, InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberIncrement,
} from '@jarl-ui/react/input-number';
import { NativeSelect } from '@jarl-ui/react/native-select';
import { Radio, RadioGroup } from '@jarl-ui/react/radio';
import { Switch } from '@jarl-ui/react/switch';
import { Textarea } from '@jarl-ui/react/textarea';

import { Button } from '@/components/wrappers/Button';
import { getComponentGroup } from '@/constants';
import { getUnreleasedEntry } from '@/lib/unreleased';

import './ComponentCards.css';

/** Each component as it looks in use, by the path of its page. */
const PREVIEWS: Record<string, ReactNode> = {
  '/docs/components/button': (
    <>
      <Button color="blue" variant="solid">
        Save
      </Button>
      <Button>Cancel</Button>
    </>
  ),
  '/docs/components/checkbox': (
    <div className="component-card__stack">
      <Checkbox defaultChecked>Design</Checkbox>
      <Checkbox>Frontend</Checkbox>
    </div>
  ),
  '/docs/components/field': (
    <Field>
      <FieldLabel>Work email</FieldLabel>
      <Input type="email" />
      <FieldDescription>We send the invoices here.</FieldDescription>
    </Field>
  ),
  '/docs/components/input': (
    <InputGroup>
      <InputGroupAddon>
        <IconSearch aria-hidden size={16} />
      </InputGroupAddon>
      <Input aria-label="Search people" placeholder="Search people" />
    </InputGroup>
  ),
  '/docs/components/input-number': (
    <InputGroup>
      <InputNumber aria-label="Guests" defaultValue={12} />
      <InputGroupAddon>
        <InputNumberDecrement />
        <InputNumberIncrement />
      </InputGroupAddon>
    </InputGroup>
  ),
  '/docs/components/native-select': (
    <NativeSelect aria-label="Time zone">
      <option>Lisbon (UTC+0)</option>
    </NativeSelect>
  ),
  '/docs/components/radio': (
    <RadioGroup aria-label="Seat" defaultValue="window">
      <Radio value="window">Window</Radio>
      <Radio value="aisle">Aisle</Radio>
    </RadioGroup>
  ),
  '/docs/components/switch': (
    <div className="component-card__stack">
      <Switch defaultChecked>Wi-Fi</Switch>
      <Switch>Bluetooth</Switch>
    </div>
  ),
  '/docs/components/textarea': (
    <Textarea aria-label="Message" defaultValue="Ring the bell twice." />
  ),
  // The classes of the theme on plain elements: an open dialog or tooltip is over the page, not in a card.
  '/docs/components/dialog': (
    <div className="jarl-dialog">
      <div className="jarl-dialog-title">Delete the project?</div>
      <div className="jarl-dialog-description">This cannot be undone.</div>
      <div className="jarl-dialog-footer">
        <Button variant="ghost">Cancel</Button>
        <Button color="red" variant="solid">
          Delete
        </Button>
      </div>
    </div>
  ),
  '/docs/components/tooltip': (
    <div className="component-card__tooltip">
      <div className="jarl-tooltip">Copied links expire in a day</div>
      <Button>Copy link</Button>
    </div>
  ),
};

export interface ComponentCardsProps {
  /** The label of the group in `NAVIGATION`. */
  group: string;
}

/** The components of a group. The whole card is the link, and its preview is a picture: nothing in it works. */
export const ComponentCards = ({ group }: ComponentCardsProps) => (
  // biome-ignore lint/a11y/noRedundantRoles: Safari drops the list role without list-style.
  <ul className="component-cards" role="list">
    {getComponentGroup(group).items.map(({ description, href, title }) => {
      const preview = PREVIEWS[href];

      if (!(preview && description)) {
        throw new Error(
          `${href} needs a description in NAVIGATION and a preview in ComponentCards`,
        );
      }

      return (
        <li className="component-card" key={href}>
          <div className="component-card__preview" data-pagefind-ignore inert>
            {preview}
          </div>
          <h3 className="component-card__title">
            <Link className="component-card__link" href={href}>
              {title}
            </Link>
          </h3>
          <p className="component-card__description">
            {description}
            {getUnreleasedEntry(href) && ' Not released yet.'}
          </p>
        </li>
      );
    })}
  </ul>
);
