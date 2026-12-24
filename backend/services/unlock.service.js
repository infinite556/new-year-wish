const MESSAGE_UNLOCK_TIMESTAMP = Date.parse("2026-12-31T22:00:00.000Z");

export const getMessageUnlockStatus = () => ({
  isUnlocked: Date.now() >= MESSAGE_UNLOCK_TIMESTAMP,
  unlockAt: new Date(MESSAGE_UNLOCK_TIMESTAMP).toISOString(),
});
