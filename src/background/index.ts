import {keepListeningToEvents} from '../background/utils/extension-api';

import {Extension} from './extension';
import {makeChromiumHappy} from './make-chromium-happy';

// Start extension
Extension.start();

declare const __CHROMIUM_MV3__: boolean;

if (__CHROMIUM_MV3__) {
    chrome.runtime.onInstalled.addListener(async () => {
        Extension.isFirstLoad = true;
    });
    keepListeningToEvents();
}

makeChromiumHappy();

function writeInstallationVersion(
    storage: chrome.storage.SyncStorageArea | chrome.storage.LocalStorageArea,
    details: chrome.runtime.InstalledDetails,
) {
    storage.get<Record<string, any>>({installation: {version: ''}}, (data) => {
        if (data?.installation?.version) {
            return;
        }
        storage.set({installation: {
            date: Date.now(),
            reason: details.reason,
            version: details.previousVersion ?? chrome.runtime.getManifest().version,
        }});
    });
}

chrome.runtime.onInstalled.addListener((details) => {
    writeInstallationVersion(chrome.storage.local, details);
    writeInstallationVersion(chrome.storage.sync, details);
});