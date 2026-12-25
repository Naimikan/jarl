'use client';

import { IconSearch, IconX } from '@tabler/icons-react';
import { useRef, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { Input, InputGroup, InputGroupAddon } from '@jarl-ui/react/input';

export const SearchExample = () => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const clear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <div>
      <label htmlFor="search-docs">Search the docs</label>
      <InputGroup>
        <InputGroupAddon aria-hidden>
          <IconSearch size={16} />
        </InputGroupAddon>
        <Input
          id="search-docs"
          onValueChange={setQuery}
          ref={inputRef}
          type="search"
          value={query}
        />
        {query && (
          <InputGroupAddon>
            <Button aria-label="Clear search" onClick={clear} type="button">
              <IconX aria-hidden size={16} />
            </Button>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  );
};
