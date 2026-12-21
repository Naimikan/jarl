'use client';

import { useState } from 'react';

import { Button } from '@jarl/react/button';
import { type AnchoredPlacement, useAnchored } from '@jarl/react/floating';

const placements: AnchoredPlacement[] = ['top', 'right-start', 'bottom-end', 'left'];

export const PlacementExample = () => {
  const [placement, setPlacement] = useState<AnchoredPlacement>('top');
  const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: 'click', placement });
  const floatingProps = getFloatingProps({ className: 'anchored-panel' });

  return (
    <div className="anchored-placements">
      <fieldset className="anchored-placements__options">
        <legend>Placement</legend>
        {placements.map((each) => (
          <Button aria-pressed={each === placement} key={each} onClick={() => setPlacement(each)}>
            {each}
          </Button>
        ))}
      </fieldset>
      <Button {...getTriggerProps()}>Open</Button>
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
