/**
 * The entry of the hosted script (https://actorhub.ai/embed/v1.js): the same
 * `mount` as the package, on `window.ActorHubEmbed`.
 */
import { mount } from './index';
import type { HostedEmbed } from './hosted';

declare const __EMBED_VERSION__: string;

const hosted: HostedEmbed = { mount, version: __EMBED_VERSION__ };

// An earlier copy on the page wins: two versions of `mount` must not coexist.
if (!window.ActorHubEmbed) window.ActorHubEmbed = hosted;
