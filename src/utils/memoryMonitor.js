const os = require("os");
const chalk = require("chalk");

/**
 * Memory monitoring utility
 */
class MemoryMonitor {
  constructor(client, options = {}) {
    this.client = client;
    this.options = {
      warningThreshold: options.warningThreshold || 400, // MB
      criticalThreshold: options.criticalThreshold || 500, // MB
      checkInterval: options.checkInterval || 30000, // 30 seconds
      enableGC: options.enableGC !== false,
      ...options,
    };

    this.warningShown = false;
    this.criticalShown = false;
    this.intervalId = null;
  }

  start() {
    this.client.logger.info("Starting memory monitor...");
    this.intervalId = setInterval(
      () => this.checkMemory(),
      this.options.checkInterval
    );
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.client.logger.info("Memory monitor stopped");
    }
  }

  checkMemory() {
    const memUsage = process.memoryUsage();
    const heapUsed = memUsage.heapUsed / 1024 / 1024; // Convert to MB
    const heapTotal = memUsage.heapTotal / 1024 / 1024;
    const external = memUsage.external / 1024 / 1024;
    const rss = memUsage.rss / 1024 / 1024;

    // Log memory stats periodically
    if (this.client.logger) {
      this.client.logger.debug(
        `Memory: Heap=${heapUsed.toFixed(1)}MB/${heapTotal.toFixed(
          1
        )}MB, RSS=${rss.toFixed(1)}MB, External=${external.toFixed(1)}MB`
      );
    }

    // Warning threshold
    if (heapUsed > this.options.warningThreshold && !this.warningShown) {
      this.client.logger.warn(
        `High memory usage: ${heapUsed.toFixed(1)}MB (threshold: ${
          this.options.warningThreshold
        }MB)`
      );
      this.warningShown = true;

      // Force garbage collection if enabled
      if (this.options.enableGC && global.gc) {
        global.gc();
        this.client.logger.info(
          "Forced garbage collection due to high memory usage"
        );
      }
    } else if (heapUsed < this.options.warningThreshold - 50) {
      this.warningShown = false;
    }

    // Critical threshold
    if (heapUsed > this.options.criticalThreshold && !this.criticalShown) {
      this.client.logger.error(
        `Critical memory usage: ${heapUsed.toFixed(1)}MB (threshold: ${
          this.options.criticalThreshold
        }MB)`
      );
      this.criticalShown = true;

      // Emergency garbage collection
      if (global.gc) {
        global.gc();
        this.client.logger.info("Emergency garbage collection performed");
      }
    } else if (heapUsed < this.options.criticalThreshold - 100) {
      this.criticalShown = false;
    }
  }

  getMemoryStats() {
    const memUsage = process.memoryUsage();
    return {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
      external: Math.round(memUsage.external / 1024 / 1024),
      rss: Math.round(memUsage.rss / 1024 / 1024),
      systemFree: Math.round(os.freemem() / 1024 / 1024),
      systemTotal: Math.round(os.totalmem() / 1024 / 1024),
    };
  }
}

module.exports = MemoryMonitor;
