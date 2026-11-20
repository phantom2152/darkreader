import {DEFAULT_COLORSCHEME} from '../defaults';
import type {ConfigStatus} from '../definitions';
import {indexSitesFixesConfig} from '../generators/utils/parse';
import type {SiteFixesIndex} from '../generators/utils/parse';
import type {ParsedColorSchemeConfig} from '../utils/colorscheme-parser';
import {parseColorSchemeConfig} from '../utils/colorscheme-parser';
import {CONFIG_URL_BASE} from '../utils/links';
import {parseArray} from '../utils/text';
import {getDuration} from '../utils/time';
import {indexURLTemplateList, isURLInIndexedList} from '../utils/url';
import type {URLTemplateIndex} from '../utils/url';

import {readLocalStorage, removeLocalStorage, writeLocalStorage} from './utils/extension-api';
import {logWarn} from './utils/log';
import {readText} from './utils/network';

const CONFIG_URLs = {
    darkSites: {
        remote: `${CONFIG_URL_BASE}/dark-sites.config`,
        local: '../config/dark-sites.config',
    },
    dynamicThemeFixes: {
        remote: `${CONFIG_URL_BASE}/dynamic-theme-fixes.config`,
        local: '../config/dynamic-theme-fixes.config',
    },
    inversionFixes: {
        remote: `${CONFIG_URL_BASE}/inversion-fixes.config`,
        local: '../config/inversion-fixes.config',
    },
    staticThemes: {
        remote: `${CONFIG_URL_BASE}/static-themes.config`,
        local: '../config/static-themes.config',
    },
    colorSchemes: {
        remote: `${CONFIG_URL_BASE}/color-schemes.drconf`,
        local: '../config/color-schemes.drconf',
    },
    detectorHints: {
        remote: `${CONFIG_URL_BASE}/detector-hints.config`,
        local: '../config/detector-hints.config',
    },
};

type ConfigName = keyof typeof CONFIG_URLs;
const CONFIG_NAMES = Object.keys(CONFIG_URLs) as ConfigName[];

const REMOTE_TIMEOUT_MS = getDuration({seconds: 10});

interface StoredConfigs {
    updatedAt: number;
    raw: Record<ConfigName, string>;
}

function isStoredConfigs(value: any): value is StoredConfigs {
    return Boolean(value) &&
        typeof value.updatedAt === 'number' &&
        Boolean(value.raw) &&
        CONFIG_NAMES.every((name) => typeof value.raw[name] === 'string');
}

export default class ConfigManager {
    private static DARK_SITES_INDEX: URLTemplateIndex | null;
    static DETECTOR_HINTS_INDEX: SiteFixesIndex | null;
    static DETECTOR_HINTS_RAW: string | null;
    static DYNAMIC_THEME_FIXES_INDEX: SiteFixesIndex | null;
    static DYNAMIC_THEME_FIXES_RAW: string | null;
    static INVERSION_FIXES_INDEX: SiteFixesIndex | null;
    static INVERSION_FIXES_RAW: string | null;
    static STATIC_THEMES_INDEX: SiteFixesIndex | null;
    static STATIC_THEMES_RAW: string | null;
    static COLOR_SCHEMES_RAW: ParsedColorSchemeConfig | null;

    static status: ConfigStatus = {
        updatedAt: null,
        updating: false,
        error: null,
    };

    static raw = {
        darkSites: null as string | null,
        detectorHints: null as string | null,
        dynamicThemeFixes: null as string | null,
        inversionFixes: null as string | null,
        staticThemes: null as string | null,
        colorSchemes: null as string | null,
    };

    static overrides = {
        darkSites: null as string | null,
        detectorHints: null as string | null,
        dynamicThemeFixes: null as string | null,
        inversionFixes: null as string | null,
        staticThemes: null as string | null,
    };

    /** Loads configs from the stored (manually updated) copy, or from files bundled with the build. Never uses the network. */
    static async load(): Promise<void> {
        const data = await readLocalStorage<{updatedConfigs: unknown}>({updatedConfigs: null});
        const stored = isStoredConfigs(data.updatedConfigs) ? data.updatedConfigs : null;
        ConfigManager.status.updatedAt = stored ? stored.updatedAt : null;

        await Promise.all(CONFIG_NAMES.map(async (name) => {
            try {
                ConfigManager.raw[name] = stored ? stored.raw[name] : await readText({url: CONFIG_URLs[name].local});
            } catch (err) {
                console.error(`${name} load error`, err);
            }
        }));

        ConfigManager.handleColorSchemes();
        ConfigManager.handleDarkSites();
        ConfigManager.handleDetectorHints();
        ConfigManager.handleDynamicThemeFixes();
        ConfigManager.handleInversionFixes();
        ConfigManager.handleStaticThemes();
    }

    /** Downloads all configs from CONFIG_URL_BASE. Runs only when the user asks for it. All or nothing. */
    static async update(onChange: () => void): Promise<void> {
        if (ConfigManager.status.updating) {
            return;
        }
        ConfigManager.status.updating = true;
        ConfigManager.status.error = null;
        onChange();
        try {
            const raw = {} as Record<ConfigName, string>;
            await Promise.all(CONFIG_NAMES.map(async (name) => {
                try {
                    const text = await readText({
                        url: `${CONFIG_URLs[name].remote}?nocache=${Date.now()}`,
                        timeout: REMOTE_TIMEOUT_MS,
                    });
                    if (!text.trim()) {
                        throw new Error('empty file');
                    }
                    raw[name] = text;
                } catch (err) {
                    throw new Error(`${name}: ${err instanceof Error ? err.message : String(err)}`);
                }
            }));
            const {error} = parseColorSchemeConfig(raw.colorSchemes);
            if (error) {
                throw new Error(`colorSchemes: ${error}`);
            }
            await writeLocalStorage({updatedConfigs: {updatedAt: Date.now(), raw}});
            await ConfigManager.load();
        } catch (err) {
            ConfigManager.status.error = err instanceof Error ? err.message : String(err);
        } finally {
            ConfigManager.status.updating = false;
            onChange();
        }
    }

    /** Discards downloaded configs and returns to the bundled ones. */
    static async reset(onChange: () => void): Promise<void> {
        await removeLocalStorage(['updatedConfigs']);
        ConfigManager.status.error = null;
        await ConfigManager.load();
        onChange();
    }

    private static handleColorSchemes(): void {
        const $config = ConfigManager.raw.colorSchemes;
        const {result, error} = parseColorSchemeConfig($config || '');
        if (error) {
            logWarn(`Color Schemes parse error, defaulting to fallback. ${error}.`);
            ConfigManager.COLOR_SCHEMES_RAW = DEFAULT_COLORSCHEME;
            return;
        }
        ConfigManager.COLOR_SCHEMES_RAW = result;
    }

    private static handleDarkSites(): void {
        const $sites = ConfigManager.overrides.darkSites || ConfigManager.raw.darkSites;
        const templates = parseArray($sites!);
        ConfigManager.DARK_SITES_INDEX = indexURLTemplateList(templates);
    }

    static handleDetectorHints(): void {
        const $hints = ConfigManager.overrides.detectorHints || ConfigManager.raw.detectorHints || '';
        ConfigManager.DETECTOR_HINTS_INDEX = indexSitesFixesConfig($hints);
        ConfigManager.DETECTOR_HINTS_RAW = $hints;
    }

    static handleDynamicThemeFixes(): void {
        const $fixes = ConfigManager.overrides.dynamicThemeFixes || ConfigManager.raw.dynamicThemeFixes || '';
        ConfigManager.DYNAMIC_THEME_FIXES_INDEX = indexSitesFixesConfig($fixes);
        ConfigManager.DYNAMIC_THEME_FIXES_RAW = $fixes;
    }

    static handleInversionFixes(): void {
        const $fixes = ConfigManager.overrides.inversionFixes || ConfigManager.raw.inversionFixes || '';
        ConfigManager.INVERSION_FIXES_INDEX = indexSitesFixesConfig($fixes);
        ConfigManager.INVERSION_FIXES_RAW = $fixes;
    }

    static handleStaticThemes(): void {
        const $themes = ConfigManager.overrides.staticThemes || ConfigManager.raw.staticThemes || '';
        ConfigManager.STATIC_THEMES_INDEX = indexSitesFixesConfig($themes);
        ConfigManager.STATIC_THEMES_RAW = $themes;
    }

    static isURLInDarkList(url: string): boolean {
        if (!ConfigManager.DARK_SITES_INDEX) {
            return false;
        }
        return isURLInIndexedList(url, ConfigManager.DARK_SITES_INDEX);
    }
}