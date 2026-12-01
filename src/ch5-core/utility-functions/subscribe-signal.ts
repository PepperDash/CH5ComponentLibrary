// Copyright (C) 2018 to the present, Crestron Electronics, Inc.
// All rights reserved.
// No part of this software may be reproduced in any form, machine
// or natural, without the express written consent of Crestron Electronics.
// Use of this source code is subject to the terms of the Crestron Software License Agreement
// under which you licensed this source code.

import { TSignalNonStandardTypeName } from "../types/core";
import { Ch5SignalFactory } from "../ch5-signal-factory";
import { getSignalOfType, toStandardTypeName } from "./signal-by-type";
import { Ch5Signal } from "../ch5-signal";
import {
    Ch5SignalErrorCallback,
    Ch5SignalUpdateCallback,
    TAllSignalSubscriptionUpdateCallbacks
} from "../types/callbacks";
import isNil from 'lodash/isNil';


/**
 * Utility function that subscribes to a signal
 * Returns the a string representing the subscriptionId.
 * Note: Can return an empty string.
 */
export function subscribeState(signalType: TSignalNonStandardTypeName, signalName: string,
                               callback: TAllSignalSubscriptionUpdateCallbacks,
                               errCallback?: Ch5SignalErrorCallback): string {
    const csf = Ch5SignalFactory.getInstance();

    // check for join number signal name and append prefix if needed (ex: 200 => fb200, test22 => test22)
    signalName = Ch5Signal.getSubscriptionSignalName(signalName);

    const type = toStandardTypeName(signalType);
    if (type === undefined) {
        if (!isNil(errCallback)) {
            errCallback(`Signal: ${signalName}, has unsupported type: ${signalType}`);
        }
        return '';
    }
    const sig = getSignalOfType(csf, type, signalName);
    if (isNil(sig)) {
        return '';
    }
    return sig.subscribe(callback as Ch5SignalUpdateCallback<any>, errCallback as Ch5SignalUpdateCallback<any>);
}
