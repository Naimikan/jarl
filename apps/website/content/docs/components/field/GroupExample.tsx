'use client';

import { useId, useState } from 'react';

import { Checkbox } from '@jarl-ui/react/checkbox';

const TOPICS = ['Releases', 'Events', 'Offers'];

export const GroupExample = () => {
  const [topics, setTopics] = useState<string[]>([]);
  const errorId = useId();

  const change = (topic: string, checked: boolean) =>
    setTopics((current) =>
      checked ? [...current, topic] : current.filter((each) => each !== topic),
    );

  return (
    <fieldset aria-describedby={errorId} className="field-example__topics">
      <legend>Topics (at least one)</legend>
      {TOPICS.map((topic) => (
        <Checkbox
          checked={topics.includes(topic)}
          key={topic}
          name="topics"
          onCheckedChange={(checked) => change(topic, checked)}
          value={topic}
        >
          {topic}
        </Checkbox>
      ))}
      <div aria-atomic aria-live="polite" className="jarl-field-error" id={errorId}>
        {topics.length === 0 ? 'Choose a topic.' : null}
      </div>
    </fieldset>
  );
};
