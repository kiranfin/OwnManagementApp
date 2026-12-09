const TEMP_ID_PREFIX = "temp-";

/** Id of an item that only exists on this device until its `create` was sent. Also used as `clientId` of Health entries. */
export function createTempId() {
  return `${TEMP_ID_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isTempId(id: string) {
  return id.startsWith(TEMP_ID_PREFIX);
}
