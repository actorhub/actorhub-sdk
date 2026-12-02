/**
 * The same `mount`, loaded from ACTORHUB instead of bundled.
 *
 * The bundled `mount` is fixed at the version you installed. The hosted one is
 * served from `https://actorhub.ai/embed/v1.js`, so a fix on our side reaches
 * your page without a release on yours. `v1` is a compatibility promise: the
 * `mount` contract below does not change under that path.
 *
 * Trade-off, stated plainly: this runs a script from actorhub.ai in your page.
 * If your policy forbids third-party scripts, keep the bundled `mount`. With a
 * Content-Security-Policy, add `https://actorhub.ai` to `script-src`.
 */
import type { EmbedHandle, MountOptions } from './index';

export const HOSTED_SCRIPT_URL = 'https://actorhub.ai/embed/v1.js';

export interface HostedEmbed {
  mount(element: HTMLElement, options: MountOptions): EmbedHandle;
  /** The version of the script that was served. */
  readonly version: string;
}

declare global {
  interface Window {
    ActorHubEmbed?: HostedEmbed;
  }
}

const pending = new WeakMap<Document, Promise<HostedEmbed>>();

/**
 * Load the hosted script once per document and resolve with its `mount`.
 * Rejects when the script cannot be loaded (blocked by CSP, offline); a later
 * call tries again.
 */
export function loadHostedEmbed(doc: Document = document): Promise<HostedEmbed> {
  const view = doc.defaultView;
  if (!view) return Promise.reject(new Error('@actorhubai/embed: the document has no window.'));
  if (view.ActorHubEmbed) return Promise.resolve(view.ActorHubEmbed);

  const inFlight = pending.get(doc);
  if (inFlight) return inFlight;

  const load = new Promise<HostedEmbed>((resolve, reject) => {
    const script = doc.createElement('script');
    script.src = HOSTED_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const hosted = view.ActorHubEmbed;
      if (hosted) resolve(hosted);
      else reject(new Error('@actorhubai/embed: the hosted script loaded without defining ActorHubEmbed.'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error(`@actorhubai/embed: could not load ${HOSTED_SCRIPT_URL}.`));
    };
    doc.head.appendChild(script);
  }).finally(() => {
    // Only an in-flight load is remembered: after success the global answers,
    // and after a failure the next call retries.
    pending.delete(doc);
  });

  pending.set(doc, load);
  return load;
}
