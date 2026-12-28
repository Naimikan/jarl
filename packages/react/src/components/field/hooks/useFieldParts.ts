import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useState } from 'react';

import type { FieldContextValue, FieldPart } from '../contexts/Field.context';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warnings.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

type FieldParts = Partial<Record<FieldPart, string[]>>;

const without = (ids: string[], id: string) => {
  const index = ids.indexOf(id);

  return ids.filter((_, each) => each !== index);
};

/** The parts that are mounted, and the ids that link them. */
export const useFieldParts = (name: FieldContextValue['name']): FieldContextValue => {
  const id = useId();
  const [parts, setParts] = useState<FieldParts | null>(null);

  const register = useCallback((part: FieldPart, partId: string) => {
    setParts((current) => ({ ...current, [part]: [...(current?.[part] ?? []), partId] }));

    return () =>
      setParts((current) => ({ ...current, [part]: without(current?.[part] ?? [], partId) }));
  }, []);

  // After the effects of the parts: with none, the ids of the server HTML have to go too.
  useLayoutEffect(() => setParts((current) => current ?? {}), []);

  const repeated = (['control', 'description', 'error', 'label'] as const).find(
    (part) => (parts?.[part]?.length ?? 0) > 1,
  );

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && repeated) {
      console.warn(
        repeated === 'control'
          ? 'Jarl: a Field has two controls, and its label can only name one. Put each one in its own Field, its radios in a RadioGroup, or several that answer one question in a FieldGroup.'
          : `Jarl: a ${name} has two parts of the same kind (${repeated}). Put all the content in one${name === 'Field' ? '' : ', or what is about one control in a Field around it'}.`,
      );
    }
  }, [name, repeated]);

  return useMemo(() => {
    const ids = {
      control: `${id}-control`,
      description: `${id}-description`,
      error: `${id}-error`,
      label: `${id}-label`,
    };
    // On the server every part is listed: an id that is not in the page is ignored.
    const [description, error, label] = parts
      ? [parts.description?.[0], parts.error?.[0], parts.label?.[0]]
      : [ids.description, ids.error, ids.label];

    return {
      controlId: parts?.control?.[0] ?? ids.control,
      describedBy: [description, error].filter(Boolean).join(' ') || undefined,
      ids,
      isConnected: Boolean(parts?.control?.length),
      isReady: parts !== null,
      labelId: label,
      name,
      register,
    };
  }, [id, name, parts, register]);
};
