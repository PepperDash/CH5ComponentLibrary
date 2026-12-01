// Copyright (C) 2018 to the present, Crestron Electronics, Inc.
// All rights reserved.
// No part of this software may be reproduced in any form, machine
// or natural, without the express written consent of Crestron Electronics.
// Use of this source code is subject to the terms of the Crestron Software License Agreement
// under which you licensed this source code.

import { TSignalNonStandardTypeName, TSignalStandardTypeName } from "../types/core";
import { Ch5SignalFactory } from "../ch5-signal-factory";
import { Ch5Signal } from "../ch5-signal";

/**
 * Turns a short or long type name (b, boolean, n, number, numeric, s, string, o, object) into the standard one.
 * Returns undefined for any other name.
 *
 * Internal helper, not part of the published library.
 */
export function toStandardTypeName(signalType: TSignalNonStandardTypeName): TSignalStandardTypeName | undefined {
    switch (signalType.toLowerCase()) {
        case 'b':
        case 'boolean':
            return 'boolean';
        case 'n':
        case 'number':
        case 'numeric':
            return 'number';
        case 's':
        case 'string':
            return 'string';
        case 'o':
        case 'object':
            return 'object';
        default:
            return undefined;
    }
}

/**
 * Asks the factory for the signal of the given standard type.
 *
 * Internal helper, not part of the published library.
 */
export function getSignalOfType(csf: Ch5SignalFactory, type: TSignalStandardTypeName, signalName: string,
                                createNewIfNotFound: boolean = true): Ch5Signal<any> | null {
    switch (type) {
        case 'boolean':
            return csf.getBooleanSignal(signalName, createNewIfNotFound);
        case 'number':
            return csf.getNumberSignal(signalName, createNewIfNotFound);
        case 'string':
            return csf.getStringSignal(signalName, createNewIfNotFound);
        case 'object':
            return csf.getObjectSignal(signalName, createNewIfNotFound);
    }
}
