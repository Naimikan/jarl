'use client';

import { useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import { Textarea } from '@jarl-ui/react/textarea';

const LIMIT = 200;

export const CounterInsideExample = () => {
  const [reply, setReply] = useState('');
  const over = reply.length > LIMIT;

  return (
    <Field>
      <FieldLabel>Reply</FieldLabel>
      <InputGroup>
        <Textarea data-autogrow invalid={over} onValueChange={setReply} rows={2} value={reply} />
        <InputGroupAddon data-placement="bottom">
          <FieldDescription>
            {reply.length} of {LIMIT} characters
          </FieldDescription>
          <Button style={{ marginInlineStart: 'auto' }}>Send</Button>
        </InputGroupAddon>
      </InputGroup>
      <FieldError>{over && `Use ${LIMIT} characters or fewer.`}</FieldError>
    </Field>
  );
};
