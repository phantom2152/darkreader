// @ts-check
// This plugin resolves location of malevic module
import rollupPluginNodeResolve from '@rollup/plugin-node-resolve';
/** @type {any} */
import rollupPluginReplace from '@rollup/plugin-replace';
/** @type {any} */
import rollupPluginTypescript from '@rollup/plugin-typescript';
import * as rollup from 'rollup';
import typescript from 'typescript';

import {getDestDir, absolutePath} from './paths.js';
import {PLATFORM} from './platform.js';
import {createTask} from './task.js';

/** @typedef {import('./types.d.ts').JSEntry} JSEntry */
/** @typedef {import('./types.d.ts').TaskOptions} TaskOptions */

/** @type {JSEntry[]} */
const jsEntries = [
    {
        src: 'src/background/index.ts',
        dest: 'background/index.js',
    },
    {
        src: 'src/inject/index.ts',
        dest: 'inject/index.js',
    },
    {
        src: 'src/inject/dynamic-theme/mv3-proxy.ts',
        dest: 'inject/proxy.js',
        platforms: [PLATFORM.CHROMIUM_MV3],
    },
    {
        src: 'src/inject/fallback.ts',
        dest: 'inject/fallback.js',
    },
    {
        src: 'src/inject/color-scheme-watcher.ts',
        dest: 'inject/color-scheme-watcher.js',
        platforms: [PLATFORM.CHROMIUM_MV3],
    },
    {
        src: 'src/ui/devtools/index.tsx',
        dest: 'ui/devtools/index.js',
    },
    {
        src: 'src/ui/options/index.tsx',
        dest: 'ui/options/index.js',
    },
    {
        src: 'src/ui/popup/index.tsx',
        dest: 'ui/popup/index.js',
    },
    {
        src: 'src/ui/stylesheet-editor/index.tsx',
        dest: 'ui/stylesheet-editor/index.js',
    },
];

async function bundleJS(/** @type {JSEntry} */entry, platform, debug) {
    const {src, dest} = entry;

    let replace = {};
    switch (platform) {
        case PLATFORM.FIREFOX_MV2:
            if (entry.src === 'src/ui/popup/index.tsx') {
                break;
            }
            replace = {
                'chrome.fontSettings.getFontList': `chrome['font' + 'Settings']['get' + 'Font' + 'List']`,
                'chrome.fontSettings': `chrome['font' + 'Settings']`,
            };
            break;
        case PLATFORM.CHROMIUM_MV3:
            replace = {
                'chrome.browserAction.setIcon': 'chrome.action.setIcon',
                'chrome.browserAction.setBadgeBackgroundColor': 'chrome.action.setBadgeBackgroundColor',
                'chrome.browserAction.setBadgeText': 'chrome.action.setBadgeText',
            };
            break;
    }

    // See comment below
    // TODO(anton): remove this once Firefox supports tab.eval() via WebDriver BiDi
    const mustRemoveEval = (platform === PLATFORM.FIREFOX_MV2) && (entry.src === 'src/inject/index.ts');

    const outDir = getDestDir({debug, platform});

    const bundle = await rollup.rollup({
        input: absolutePath(src),
        preserveSymlinks: true,
        onwarn: (error) => {
            // TODO(anton): remove this once Firefox supports tab.eval() via WebDriver BiDi
            if (error.code === 'EVAL' && !mustRemoveEval) {
                return;
            }

            throw error;
        },
        plugins: [
            // Firefox WebDriver implementation does not currently support tab.eval() functions fully,
            // so we have to manually polyfill it via regular eval().
            // This plugin is necessary to avoid (benign) warnings in the console during builds, it just replaces
            // literally one occurrence of eval() in our code even before TypeScript even encounters it.
            // TODO(anton): remove this once Firefox supports tab.eval() via WebDriver BiDi
            // @ts-expect-error This expression is not callable
            rollupPluginReplace({
                preventAssignment: true,
                'eval(': 'void(',
            }),
            // @ts-expect-error This expression is not callable
            rollupPluginNodeResolve(),
            // @ts-expect-error This expression is not callable
            rollupPluginTypescript({
                rootDir: absolutePath('.'),
                typescript,
                tsconfig: absolutePath('src/tsconfig.json'),
                compilerOptions: (platform === PLATFORM.CHROMIUM_MV3) ? {
                    target: 'ES2022',
                } : undefined,
                noImplicitAny: debug ? false : true,
                noUnusedLocals: debug ? false : true,
                strictNullChecks: debug ? false : true,
                strictPropertyInitialization: false,
                removeComments: debug ? false : true,
                sourceMap: debug ? true : false,
                inlineSources: debug ? true : false,
                noEmitOnError: true,
                outDir,
                paths: {
                    '@plus/*': ['./stubs/*'],
                },
            }),
            // @ts-expect-error This expression is not callable
            rollupPluginReplace({
                preventAssignment: true,
                ...replace,
                __DEBUG__: debug,
                __CHROMIUM_MV2__: false,
                __CHROMIUM_MV3__: platform === PLATFORM.CHROMIUM_MV3,
                __FIREFOX_MV2__: platform === PLATFORM.FIREFOX_MV2,
                __THUNDERBIRD__: false,
                __PLUS__: false,
                __TEST__: false,
            }),
        ].filter(Boolean),
    });
    await bundle.write({
        file: `${outDir}/${dest}`,
        strict: true,
        format: 'iife',
        sourcemap: debug ? 'inline' : false,
    });
}

/**
 * @param {JSEntry[]} jsEntries
 * @returns {ReturnType<typeof createTask>}
 */
export function createBundleJSTask(jsEntries) {
    /** @type {(options: TaskOptions) => Promise<void>} */
    const bundleEachPlatform = async ({platforms, debug}) => {
        const allPlatforms = Object.values(PLATFORM);
        for (const entry of jsEntries) {
            const possiblePlatforms = entry.platforms || allPlatforms;
            const targetPlatforms = possiblePlatforms.filter((platform) => platforms[platform]);
            for (const platform of targetPlatforms) {
                await bundleJS(entry, platform, debug);
            }
        }
    };

    return createTask('bundle-js', bundleEachPlatform);
}

export default createBundleJSTask(jsEntries);