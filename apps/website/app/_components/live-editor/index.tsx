'use client';

import {
  LiveEditor as RlLiveEditor,
  LivePreview as RlLivePreview,
  LiveProvider as RlLiveProvider,
} from 'react-live';

import { AnchoredElement } from '@jarl/react/anchored-element';
import { Button } from '@jarl/react/button';

import styles from './index.module.scss';

interface LiveCodeProps {
  children: string;
  copyButton?: boolean;
  filename?: string;
  language: string;
}

// react-live resolves the components in the code by these names.
const scope = {
  AnchoredElement,
  Button,
};

export const LiveEditor = ({ children }: LiveCodeProps) => (
  <RlLiveProvider code={children} scope={scope}>
    <div className={styles['live-editor-wrapper']}>
      <RlLivePreview className={styles['live-preview']} />
      <RlLiveEditor className={styles['live-editor']} disabled />
    </div>
  </RlLiveProvider>
);
