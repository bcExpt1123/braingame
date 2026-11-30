import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export type PreloadableComponent<T extends ComponentType<any>> = LazyExoticComponent<T> & {
  /** Starts downloading the component's chunk ahead of the first render. Safe to call repeatedly. */
  preload: () => Promise<unknown>;
};

/**
 * React.lazy plus a `preload()` that can be called on hover/focus, so the chunk is
 * usually ready by the time the user navigates. A failed download is not cached,
 * so a later attempt (e.g. after a retry) fetches again.
 */
export function lazyWithPreload<T extends ComponentType<any>>(load: () => Promise<T>): PreloadableComponent<T> {
  let pending: Promise<{ default: T }> | undefined;
  const loader = () =>
    (pending ??= load().then(
      (component) => ({ default: component }),
      (error: unknown) => {
        pending = undefined;
        throw error;
      },
    ));
  return Object.assign(lazy(loader), { preload: loader });
}
