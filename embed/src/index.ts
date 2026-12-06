/**
 * @actorhubai/embed: mount ACTORHUB Platform Kit screens in any web page.
 *
 * Your server mints a session with the server SDK
 * (`client.embed.createSession(...)`) and sends its `url` to the browser.
 * `mount()` puts that url in an iframe, listens to the events the screens
 * post, and keeps the iframe as tall as its content.
 *
 * The url carries a short-lived token in its fragment. Mint a new session
 * each time the screens open; never store or log the url.
 */

/** The origin the screens are served from. */
export const DEFAULT_ALLOWED_ORIGINS: readonly string[] = ['https://actorhub.ai'];

/** Every message the screens post to your page. */
export type ActorHubEmbedEvent =
  /** The screens loaded and are showing `screen`. */
  | { type: 'ready'; screen: string }
  /** The content height changed (CSS pixels). Handled for you when autoResize is on. */
  | { type: 'resize'; height: number }
  /** The person moved to another screen. */
  | { type: 'navigate'; screen: string }
  /**
   * A licence was issued after a confirmed payment (or the talent's approval).
   * In test mode it is sent after the demo checkout with `license_id: null`
   * and `test: true`: nothing was paid, and the TEST license that was written
   * is never valid. Its id is in the signed `license.created` webhook and in
   * GET /agent/licenses; this event is UI only, so it leaves the id out.
   * Grant access from the signed `payment.completed` webhook on your server.
   */
  | { type: 'license.created'; license_id: string | null; test?: true }
  /** An offer in a negotiation changed. */
  | { type: 'negotiation.updated'; negotiation_id: string }
  /** A creation (image, talent video, ad) finished. */
  | { type: 'creation.completed'; creation_id: string }
  /**
   * The person finished signing up as talent. In test mode it is sent with
   * `identity_id: null` and `test: true`, and nothing is saved.
   */
  | { type: 'talent.signed_up'; identity_id: string | null; test?: true }
  /** Test mode only: the agency walkthrough was finished. Nothing is saved. */
  | { type: 'agency.signed_up'; test: true };

export type ActorHubEmbedEventType = ActorHubEmbedEvent['type'];

const EVENT_TYPES: ReadonlySet<string> = new Set<ActorHubEmbedEventType>([
  'ready',
  'resize',
  'navigate',
  'license.created',
  'negotiation.updated',
  'creation.completed',
  'talent.signed_up',
  'agency.signed_up',
]);

export interface MountOptions {
  /** The session url from `embed.createSession` on your server. */
  url: string;
  /** Called for every event the screens post. */
  onEvent?: (event: ActorHubEmbedEvent) => void;
  /** Keep the iframe as tall as its content. Default true. */
  autoResize?: boolean;
  /** Height before the first resize event, and when autoResize is off. Default 640. */
  minHeight?: number;
  /**
   * Origins the screens may be served from. Default `https://actorhub.ai`.
   * Messages from any other origin are ignored, and a url on another origin
   * is refused.
   */
  allowedOrigins?: readonly string[];
  /** The iframe's accessible title. Default "ACTORHUB". */
  title?: string;
  /** A class for the iframe. */
  className?: string;
}

export interface EmbedHandle {
  readonly iframe: HTMLIFrameElement;
  /** Open a fresh session in the same iframe (after the old one expired). */
  setUrl(url: string): void;
  /** Remove the iframe and stop listening. */
  destroy(): void;
}

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    throw new Error('@actorhubai/embed: url is not a valid absolute URL.');
  }
}

/** True when `data` is a message from the screens (shape only, origin not checked). */
export function isActorHubEmbedEvent(data: unknown): data is ActorHubEmbedEvent & { source: 'platform-embed' } {
  if (!data || typeof data !== 'object') return false;
  const d = data as { source?: unknown; type?: unknown };
  return d.source === 'platform-embed' && typeof d.type === 'string' && EVENT_TYPES.has(d.type);
}

/**
 * Create the iframe inside `element` and wire up events and resizing.
 *
 * @example
 * ```ts
 * const { url } = await fetch('/api/actorhub/session').then((r) => r.json());
 * const embed = mount(document.getElementById('talent')!, {
 *   url,
 *   onEvent: (e) => { if (e.type === 'license.created') refreshAccess(); },
 * });
 * ```
 */
export function mount(element: HTMLElement, options: MountOptions): EmbedHandle {
  if (!element) throw new Error('@actorhubai/embed: mount() needs an element.');
  const allowed = (options.allowedOrigins && options.allowedOrigins.length
    ? options.allowedOrigins
    : DEFAULT_ALLOWED_ORIGINS
  ).map((o) => o.replace(/\/+$/, ''));
  const autoResize = options.autoResize !== false;
  const minHeight = options.minHeight ?? 640;

  const check = (url: string) => {
    const origin = originOf(url);
    if (!allowed.includes(origin)) {
      throw new Error(
        '@actorhubai/embed: the url is not on an allowed origin. Pass allowedOrigins to use another one.'
      );
    }
  };
  check(options.url);

  const iframe = element.ownerDocument.createElement('iframe');
  // payment: Apple Pay and Google Pay inside the hosted checkout.
  // clipboard-write: copy buttons (verification links, prompts).
  // camera, microphone: only the live identity check when a talent signs up.
  iframe.setAttribute('allow', 'payment; clipboard-write; camera; microphone');
  iframe.setAttribute('title', options.title || 'ACTORHUB');
  iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  if (options.className) iframe.className = options.className;
  iframe.style.width = '100%';
  iframe.style.border = '0';
  iframe.style.display = 'block';
  iframe.style.height = `${minHeight}px`;
  iframe.src = options.url;
  element.appendChild(iframe);

  const view = element.ownerDocument.defaultView || window;
  const onMessage = (msg: MessageEvent) => {
    if (msg.source !== iframe.contentWindow) return;
    if (!allowed.includes(msg.origin)) return;
    if (!isActorHubEmbedEvent(msg.data)) return;
    // The envelope's source marker is ours, not part of the event.
    const { source, ...event } = msg.data;
    if (event.type === 'resize' && autoResize && typeof event.height === 'number' && event.height > 0) {
      iframe.style.height = `${Math.max(Math.ceil(event.height), 100)}px`;
    }
    try {
      options.onEvent?.(event);
    } catch (err) {
      // A bug in the host's handler must not stop the next events.
      setTimeout(() => {
        throw err;
      });
    }
  };
  view.addEventListener('message', onMessage);

  return {
    iframe,
    setUrl(url: string) {
      check(url);
      iframe.src = url;
    },
    destroy() {
      view.removeEventListener('message', onMessage);
      iframe.remove();
    },
  };
}
