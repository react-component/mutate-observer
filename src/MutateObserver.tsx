import {
  getDOM,
  isReactRenderable,
  getNodeRef,
  supportNodeRef,
  useComposeRef,
  useEvent,
} from '@rc-component/util';
import React from 'react';
import type { MutationObserverProps } from './interface';
import useMutateObserver from './useMutateObserver';

const MutateObserver: React.FC<MutationObserverProps> = props => {
  const { children, options, onMutate = () => {} } = props;

  const callback = useEvent(onMutate);

  const canRef = supportNodeRef(children);

  const [target, setTarget] = React.useState<HTMLElement | SVGElement>(null);

  const setNodeRef = React.useCallback(
    (node: HTMLElement | SVGElement | null) => {
      setTarget(node ? getDOM(node) : null);
    },
    [],
  );

  const mergedRef = useComposeRef(setNodeRef, getNodeRef(children));

  useMutateObserver(target, callback, options);

  // =========================== Render ===========================
  if (!isReactRenderable(children)) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('MutationObserver need children props');
    }
    return null;
  }

  return canRef
    ? React.cloneElement<any>(children, { ref: mergedRef })
    : children;
};

export default MutateObserver;
