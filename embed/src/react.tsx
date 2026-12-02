/**
 * React wrapper for @actorhubai/embed.
 *
 * ```tsx
 * import { ActorHubEmbed } from '@actorhubai/embed/react';
 *
 * <ActorHubEmbed url={sessionUrl} onEvent={(e) => console.log(e)} className="w-full" />
 * ```
 */
import { useEffect, useRef, type CSSProperties } from 'react';
import { mount, type ActorHubEmbedEvent, type EmbedHandle } from './index';

export type { ActorHubEmbedEvent, ActorHubEmbedEventType, EmbedHandle, MountOptions } from './index';

export interface ActorHubEmbedProps {
  /** The session url from `embed.createSession` on your server. */
  url: string;
  onEvent?: (event: ActorHubEmbedEvent) => void;
  /** A class for the wrapping div. */
  className?: string;
  style?: CSSProperties;
  /** Default true. */
  autoResize?: boolean;
  /** Default 640. */
  minHeight?: number;
  /** Default `https://actorhub.ai`. */
  allowedOrigins?: readonly string[];
  title?: string;
}

export function ActorHubEmbed({
  url,
  onEvent,
  className,
  style,
  autoResize,
  minHeight,
  allowedOrigins,
  title,
}: ActorHubEmbedProps) {
  const box = useRef<HTMLDivElement>(null);
  const handle = useRef<EmbedHandle | null>(null);
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const originsKey = (allowedOrigins || []).join(' ');

  // Mount once per configuration; a new url reuses the iframe.
  useEffect(() => {
    if (!box.current) return undefined;
    const h = mount(box.current, {
      url,
      onEvent: (e) => handler.current?.(e),
      autoResize,
      minHeight,
      allowedOrigins,
      title,
    });
    handle.current = h;
    return () => {
      h.destroy();
      handle.current = null;
    };
    // url is applied by the effect below without remounting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoResize, minHeight, originsKey, title]);

  useEffect(() => {
    const h = handle.current;
    if (h && h.iframe.src !== url) h.setUrl(url);
  }, [url]);

  return <div ref={box} className={className} style={style} />;
}

export default ActorHubEmbed;
