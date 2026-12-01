// Copyright (C) 2018 to the present, Crestron Electronics, Inc.
// All rights reserved.
// No part of this software may be reproduced in any form, machine
// or natural, without the express written consent of Crestron Electronics.
// Use of this source code is subject to the terms of the Crestron Software License Agreement
// under which you licensed this source code.

import {TSignalNonStandardTypeName, TSignalValue} from "../types/core";
import {Ch5SignalFactory} from "../ch5-signal-factory";
import {getSignalOfType, toStandardTypeName} from "./signal-by-type";
import {Ch5Signal} from "../ch5-signal";

/**
 * Utility function that returns the current value of a signal, or a default value.
 */
export function getState(signalType:TSignalNonStandardTypeName, signalName:string, defaultValue?:TSignalValue):TSignalValue|null {
    const type = toStandardTypeName(signalType);
    if (type === undefined) {
        return null;
    }

    const csf = Ch5SignalFactory.getInstance();

    let retVal: TSignalValue|null = null;

    if (typeof defaultValue !== "undefined"
        && null !== defaultValue) {
        retVal = defaultValue;
    }

    // augment signal name in case of join numbers
    signalName = Ch5Signal.getSubscriptionSignalName(signalName);

    const sig = getSignalOfType(csf, type, signalName, false);
    if (null !== sig && sig.hasChangedSinceInit()) {
        retVal = sig.value;
    }

    return retVal;
}

/**
 * Utility function that returns the value of a boolean signal
 *
 * If the signal does not exist or has not been changed it returns null (or the value contained in the defaultValue param)
 */
export function getBooleanSignalValue(signalName:string, defaultValue?:boolean):boolean|null {
    return getState('boolean', signalName, defaultValue) as boolean|null;
}

/**
 * Utility function that returns the value of a numeric/number signal
 *
 * If the signal does not exist or has not been changed it returns null (or the value contained in the defaultValue param)
 */
export function getNumericSignalValue(signalName: string, defaultValue?: number): number|null {
    return getState('number', signalName, defaultValue) as number|null;
}

/**
 * Utility function that returns the value of a string signal
 *
 * If the signal does not exist or has not been changed it returns null (or the value contained in the defaultValue param)
 */
export function getStringSignalValue(signalName: string, defaultValue?: string): string|null {
    return getState('string', signalName, defaultValue) as string|null;
}

/**
 * Utility function that returns the value of an object signal
 *
 * If the signal does not exist or has not been changed it returns null (or the value contained in the defaultValue param)
 */
export function getObjectSignalValue(signalName: string, defaultValue?: object): object|null {
    return getState('object', signalName, defaultValue) as object|null;
}
