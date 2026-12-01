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

/**
 * Utility function that unsubscribes from a signal
 */
export function unsubscribeState(signalType: TSignalNonStandardTypeName, signalName: string, subscriptionId: string): void {
	const csf = Ch5SignalFactory.getInstance();

	// if subscription is made for a join number signal name, make sure unsubscribe is made for the right signal name
	// check for join number signal name and append prefix if needed (ex: 200 => fb200, test22 => test22)
	signalName = Ch5Signal.getSubscriptionSignalName(signalName);

	const type = toStandardTypeName(signalType);
	if (type === undefined) {
		return;
	}
	const sig = getSignalOfType(csf, type, signalName);
	if (null !== sig) {
		sig.unsubscribe(subscriptionId);
	}
}
