/// <reference path="globals.d.ts" />
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  // Project configurations for each viewport breakpoint
  projects: [
    {
      name: 'test-desktop-large',
      use: {
        deviceScaleFactor: 2,
        viewport: { width: 1920, height: 1080 },
        baseURL: 'http://localhost:3001/',
        screenshot: 'only-on-failure',
      },
    },
    {
      name: 'test-desktop-large-1366',
      use: {
        deviceScaleFactor: 2,
        viewport: { width: 1366, height: 900 },
        baseURL: 'http://localhost:3001/',
        screenshot: 'only-on-failure',
      },
    },
    {
      name: 'test-tablet-portrait',
      use: {
        deviceScaleFactor: 2,
        viewport: { width: 768, height: 1024 },
        baseURL: 'http://localhost:3001/',
        screenshot: 'only-on-failure',
      },
    },
    {
      name: 'test-tablet-landscape',
      use: {
        deviceScaleFactor: 2,
        viewport: { width: 1024, height: 768 },
        baseURL: 'http://localhost:3001/',
        screenshot: 'only-on-failure',
      },
    },
    {
      name: 'test-mobile-portrait',
      use: {
        deviceScaleFactor: 2,
        viewport: { width: 480, height: 900 },
        baseURL: 'http://localhost:3001/',
        screenshot: 'only-on-failure',
      },
    },
    {
      name: 'test-mobile-landscape',
      use: {
        deviceScaleFactor: 2,
        viewport: { width: 390, height: 844 },
        baseURL: 'http://localhost:3001/',
        screenshot: 'only-on-failure',
      },
    },
  ],

  testDir: './tests/responsive',
  fullyParallel: true,
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['html', { outputFolder: 'test-results/report' }],
  ],
  retries: 1,
  use: {
    trace: 'on-first-retry',
  },
});
