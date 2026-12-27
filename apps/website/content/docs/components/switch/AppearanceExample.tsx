'use client';

import { IconMoon, IconSun } from '@tabler/icons-react';
import { useState } from 'react';

import { Switch, SwitchControl, SwitchThumb } from '@jarl-ui/react/switch';

export const AppearanceExample = () => {
  const [dark, setDark] = useState(false);

  return (
    <div className="appearance" style={{ colorScheme: dark ? 'dark' : 'light' }}>
      <label className="jarl-switch-row">
        Dark mode
        <SwitchControl>
          <Switch checked={dark} onCheckedChange={setDark} />
          <SwitchThumb>{dark ? <IconMoon /> : <IconSun />}</SwitchThumb>
        </SwitchControl>
      </label>
    </div>
  );
};
