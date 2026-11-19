import type {PLATFORM} from './platform.js';

type PlatformId = (typeof PLATFORM)[keyof (typeof PLATFORM)];

export interface JSEntry {
    src: string;
    dest: string;
    platforms?: PlatformId[];
}

export interface CSSEntry {
    src: string;
    dest: string;
}

export interface HTMLEntry {
    title: string;
    path: string;
    hasLoader: boolean;
    hasStyleSheet: boolean;
    hasCompatibilityCheck: boolean;
    platforms?: PlatformId[];
}

export interface CopyEntry {
    path: string;
    platforms?: PlatformId[];
}

export interface TaskOptions {
    platforms: Partial<Record<PlatformId, boolean>>;
    debug: boolean;
}