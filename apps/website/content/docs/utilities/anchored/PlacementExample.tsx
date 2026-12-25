'use client';

import { useId, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { type AnchoredPlacement, useAnchored } from '@jarl-ui/react/floating';

const placements: AnchoredPlacement[] = ['top', 'right-start', 'bottom-end', 'left'];

export const PlacementExample = () => {
  const [placement, setPlacement] = useState<AnchoredPlacement>('top');
  const id = useId();
  const { getFloatingProps, getTriggerProps, open } = useAnchored({
    id,
    openOn: 'click',
    placement,
  });
  const floatingProps = getFloatingProps({ className: 'anchored-panel' });

  return (
    <div className="anchored-placements">
      <fieldset className="anchored-placements__options">
        <legend>Placement</legend>
        {placements.map((each) => (
          <Button
            aria-pressed={each === placement}
            className="anchored-placements__option"
            data-variant={each === placement ? 'solid' : undefined}
            key={each}
            onClick={() => setPlacement(each)}
          >
            {each}
          </Button>
        ))}
      </fieldset>
      <Button {...getTriggerProps()} aria-controls={id} aria-expanded={open}>
        Open
      </Button>
      <div {...floatingProps}>
        <p>
          data-side: {floatingProps['data-side']}
          <br />
          data-align: {floatingProps['data-align']}
        </p>
      </div>
    </div>
  );
};
