const isDevelopment = process.env.NODE_ENV !== "production";
const isServer = typeof window === "undefined";

const shouldLog = () => isDevelopment && isServer;

export const logger = {
  info: (...args: unknown[]) => {
    if (shouldLog()) console.log(...args);
  },
  warn: (...args: unknown[]) => {
    if (shouldLog()) console.warn(...args);
  },
  error: (...args: unknown[]) => {
    if (shouldLog()) console.error(...args);
  },
  debug: (...args: unknown[]) => {
    if (shouldLog()) console.debug(...args);
  },
};
