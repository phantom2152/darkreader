import {m} from 'malevic';
import {getContext} from 'malevic/dom';

import type {ViewProps} from '../../../definitions';
import {CONFIG_URL_BASE} from '../../../utils/links';
import {Button, ControlGroup, MessageBox} from '../../controls';

export function UpdateConfigs(props: ViewProps): Malevic.Child {
    const context = getContext();
    const {updatedAt, updating, error} = props.data.configStatus;

    function showDialog() {
        if (updating) {
            return;
        }
        context.store.isDialogVisible = true;
        context.refresh();
    }

    function hideDialog() {
        context.store.isDialogVisible = false;
        context.refresh();
    }

    function update() {
        context.store.isDialogVisible = false;
        context.refresh();
        props.actions.updateConfigs();
    }

    const dialog = context.store.isDialogVisible ? (
        <MessageBox
            caption={`This will download 6 config files from raw.githubusercontent.com (GitHub), from ${CONFIG_URL_BASE}/. GitHub will see your IP address and the time of the request. Nothing else is sent. Continue?`}
            onOK={update}
            onCancel={hideDialog}
        />
    ) : null;

    const status = updating
        ? 'Updating…'
        : error
            ? `Update failed: ${error}`
            : updatedAt
                ? `Last updated: ${new Date(updatedAt).toLocaleString()}`
                : 'Using the site fixes bundled with this build';

    return (
        <ControlGroup>
            <ControlGroup.Control>
                <Button onclick={showDialog} class="advanced__update-configs-button">
                    Update site fixes
                    {dialog}
                </Button>
            </ControlGroup.Control>
            <ControlGroup.Description>
                {status}
            </ControlGroup.Description>
        </ControlGroup>
    );
}

export function ResetConfigs(props: ViewProps): Malevic.Child {
    if (props.data.configStatus.updatedAt === null) {
        return null;
    }
    return (
        <ControlGroup>
            <ControlGroup.Control>
                <Button onclick={() => props.actions.resetConfigs()} class="advanced__update-configs-button">
                    Use bundled site fixes
                </Button>
            </ControlGroup.Control>
            <ControlGroup.Description>
                Discard downloaded site fixes and go back to the ones shipped with this build
            </ControlGroup.Description>
        </ControlGroup>
    );
}