import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Random file and test order on every run (the seed is printed), so hidden order and
    // port dependencies show up instead of hiding behind a fixed order.
    sequence: { shuffle: true },
    // Same parallelism on a laptop and on a CI runner.
    maxWorkers: 2,
    reporters: [
      'default',
      // addFileAttribute writes <testcase file="test/x.test.ts">, which Flakeprint's "Propose fix" needs.
      ['junit', { addFileAttribute: true }],
    ],
    outputFile: { junit: 'reports/junit.xml' },
  },
});
