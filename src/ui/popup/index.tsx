import {m} from 'malevic';
import {sync} from 'malevic/dom';

import type {ExtensionData, ExtensionActions} from '../../definitions';
import {isMobile, isFirefox} from '../../utils/platform';
import Connector from '../connect/connector';
import {getFontList} from '../utils';

import Body from './components/body';
import {fixNotClosingPopupOnNavigation} from './utils/issues';
import {initAltUI, shouldUseAltUI} from '@plus/popup/plus-body';

declare const __PLUS__: boolean;

function renderBody(data: ExtensionData, fonts: string[], installation: {date: number; version: string}, actions: ExtensionActions) {
    if (data.settings.previewNewDesign) {
        if (!document.documentElement.classList.contains('preview')) {
            document.documentElement.classList.add('preview');
        }
    } else if (document.documentElement.classList.contains('preview')) {
        document.documentElement.classList.remove('preview');
    }

    if (data.news && data.news.length > 0) {
        const latest = data.news[0];
        if (latest && !latest.displayed) {
            actions.markNewsAsDisplayed([latest.id]);
        }
    }

    sync(document.body, (
        <Body data={data} actions={actions} fonts={fonts} installation={installation} />
    ));
}

async function getInstallationData() {
    return new Promise<any>((resolve) => {
        chrome.storage.local.get<Record<string, any>>({installation: {}}, (data) => {
            if (data?.installation?.version) {
                resolve(data.installation);
            } else {
                resolve({});
            }
        });
    });
}

async function start() {
    if (__PLUS__ && shouldUseAltUI()) {
        return await initAltUI();
    }

    const connector = new Connector();
    window.addEventListener('unload', () => connector.disconnect());

    const [data, fonts, installation] = await Promise.all([
        connector.getData(),
        getFontList(),
        getInstallationData(),
    ]);
    renderBody(data, fonts, installation, connector);
    connector.subscribeToChanges((data) => renderBody(data, fonts, installation, connector));
}

window.addEventListener('load', start);

document.documentElement.classList.toggle('mobile', isMobile);
document.documentElement.classList.toggle('firefox', isFirefox);

if (isFirefox) {
    fixNotClosingPopupOnNavigation();
}
