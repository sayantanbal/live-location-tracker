import { startPersistenceConsumer } from "./persistence/consumer";

const retryWithBackoff = async (fn: () => Promise<void>, maxRetries = 10) => {
  let lastError: unknown;
  for (let i = 0; i < maxRetries; i++) {
    try {
      await fn();
      return;
    } catch (error) {
      lastError = error;
      const delayMs = Math.min(1000 * Math.pow(2, i), 30000);
      console.warn(
        `Consumer start failed. Retrying in ${delayMs}ms... (attempt ${i + 1}/${maxRetries})`,
        error,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  console.error(
    "Failed to start persistence consumer after retries",
    lastError,
  );
  process.exit(1);
};

retryWithBackoff(() => startPersistenceConsumer()).catch((error) => {
  console.error("Consumer startup error", error);
  process.exit(1);
});
