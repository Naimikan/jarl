import { useId } from 'react';

import { Button } from '@jarl-ui/react/button';
import { Checkbox } from '@jarl-ui/react/checkbox';
import { Input, InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberIncrement,
} from '@jarl-ui/react/input-number';

/** The form that the home shows with each stylesheet. Its components are the ones in `code/form.mdx`. */
export const DemoForm = () => {
  const id = useId();

  return (
    <form className="demo-form" onSubmit={(event) => event.preventDefault()}>
      <div className="demo-form__field">
        <label htmlFor={`${id}-name`}>Project name</label>
        <Input autoComplete="off" defaultValue="Longship" id={`${id}-name`} />
      </div>
      <div className="demo-form__field">
        <label htmlFor={`${id}-seats`}>Seats</label>
        <InputGroup>
          <InputNumber defaultValue={4} id={`${id}-seats`} max={10} min={1} />
          <InputGroupAddon>
            <InputNumberDecrement aria-label="One seat less" />
            <InputNumberIncrement aria-label="One seat more" />
          </InputGroupAddon>
        </InputGroup>
      </div>
      <Checkbox defaultChecked>Email me when someone joins</Checkbox>
      <div className="demo-form__actions">
        <Button data-color="blue" type="submit">
          Save
        </Button>
        <Button data-variant="outline">Cancel</Button>
      </div>
    </form>
  );
};
