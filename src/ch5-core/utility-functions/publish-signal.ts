// Copyright (C) 2018 to the present, Crestron Electronics, Inc.
// All rights reserved.
// No part of this software may be reproduced in any form, machine
// or natural, without the express written consent of Crestron Electronics.
// Use of this source code is subject to the terms of the Crestron Software License Agreement
// under which you licensed this source code.

import {TSignalNonStandardTypeName, TSignalValue} from "../types/core";
import {Ch5SignalFactory} from "../ch5-signal-factory";
import {getSignalOfType, toStandardTypeName} from "./signal-by-type";

/**
 * Utility function that publishes a signal value
 */
export function publishEvent(signalType:TSignalNonStandardTypeName, signalName:string, value:TSignalValue):void {
    const csf = Ch5SignalFactory.getInstance();

    const type = toStandardTypeName(signalType);
    if (type === undefined) {
        return;
    }
    const sig = getSignalOfType(csf, type, signalName);
    if (null !== sig) {
        sig.publish(value);
    }
}
