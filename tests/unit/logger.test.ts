import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("logger", () => {
  const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});

  beforeEach(() => {
    vi.resetModules();
    logSpy.mockClear();
    warnSpy.mockClear();
    errorSpy.mockClear();
    debugSpy.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not log on browser side", async () => {
    const { logger } = await import("@/lib/logger");
    logger.info("a");
    logger.warn("b");
    logger.error("c");
    logger.debug("d");
    expect(logSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(debugSpy).not.toHaveBeenCalled();
  });

  it("logs on server side in development", async () => {
    vi.stubGlobal("window", undefined);
    const { logger } = await import("@/lib/logger");
    logger.info("a");
    logger.warn("b");
    logger.error("c");
    logger.debug("d");
    expect(logSpy).toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalled();
    expect(debugSpy).toHaveBeenCalled();
  });
});
