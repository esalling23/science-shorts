import { type Check, type CheckIssue, CheckSeverity, defineErrors, refuse, runChecks } from '@eeeron/core';
import { SOURCE_TERMS, type SourceTerms, termsFor } from './source-terms';
import type { DiscoverySource } from './types';

export const DISCOVERY_ERRORS = defineErrors({
  SOURCE_TERMS_FAILED: {
    message: 'A configured source has no confirmed permission for commercial use.',
    why: 'The channel earns money, so every source needs a first-party terms page that allows commercial use.',
    fix: 'Remove the source from discovery.sources, or read its terms page and add a verified entry to SOURCE_TERMS in src/modules/discovery/source-terms.ts.',
  },
});

const error = (code: string, message: string, path: string, fix: string): CheckIssue => ({ code, message, severity: CheckSeverity.Error, path, fix });

/** Every configured source must have a register entry that allows commercial use. */
export function sourcesHaveCommercialTerms(register: readonly SourceTerms[] = SOURCE_TERMS): Check<readonly DiscoverySource[]> {
  return {
    id: 'sources-have-commercial-terms',
    description: 'Every discovery source has a register entry whose terms page allows commercial use.',
    run: (sources) =>
      sources.flatMap((source, index): CheckIssue[] => {
        const path = `discovery.sources[${index}] (${source.id})`;
        const terms = termsFor(source, register);
        if (!terms) {
          return [
            error('SOURCE_HAS_NO_TERMS_ENTRY', `Source "${source.id}" has no entry in the terms register, so nobody read its terms.`, path, 'Read the first-party terms page and add an entry to SOURCE_TERMS, or remove the source.'),
          ];
        }
        if (terms.verdict === 'not-allowed') {
          return [error('SOURCE_NOT_ALLOWED', `The terms of "${terms.id}" do not allow commercial use (${terms.termsUrl}).`, path, 'Remove the source from discovery.sources.')];
        }
        if (terms.verdict === 'not-confirmed') {
          return [
            error('SOURCE_TERMS_NOT_CONFIRMED', `No terms page that allows commercial use was read for "${terms.id}" (${terms.termsUrl}).`, path, 'Remove the source, or find a first-party page that states the terms and update the entry.'),
          ];
        }
        if (terms.verdict === 'allowed-with-limits') {
          return [
            {
              code: 'SOURCE_HAS_CONDITIONS',
              message: `"${terms.id}" is allowed on this condition: ${terms.conditions ?? 'see the terms page'}`,
              severity: CheckSeverity.Warn,
              path,
              fix: `Follow the condition. Terms: ${terms.termsUrl}`,
            },
          ];
        }
        return [];
      }),
  };
}

/** Every register entry must show where and when its verdict was read. */
export const termsRegisterIsComplete: Check<readonly SourceTerms[]> = {
  id: 'terms-register-is-complete',
  description: 'Every register entry has an https terms page, the supporting text and the date it was read.',
  run: (register) =>
    register.flatMap((entry): CheckIssue[] => {
      const path = `SOURCE_TERMS (${entry.id})`;
      const problems: CheckIssue[] = [];
      if (!entry.termsUrl.startsWith('https://')) problems.push(error('TERMS_URL_INVALID', `Entry "${entry.id}" has no https terms page.`, path, 'Set termsUrl to the first-party terms page that was read.'));
      if (entry.evidence.trim() === '') problems.push(error('TERMS_EVIDENCE_MISSING', `Entry "${entry.id}" does not say what the terms page states.`, path, 'Write what the page says that supports the verdict.'));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.checkedOn) || Number.isNaN(Date.parse(entry.checkedOn))) {
        problems.push(error('TERMS_DATE_INVALID', `Entry "${entry.id}" has no valid date for when the page was read.`, path, 'Set checkedOn to a date such as 2026-12-25.'));
      }
      return problems;
    }),
};

/** Throws when a source is not allowed, so that discovery reads nothing. A condition on a source is a warning and does not throw. */
export function assertSourcesAllowed(sources: readonly DiscoverySource[], register: readonly SourceTerms[] = SOURCE_TERMS): void {
  const report = runChecks([sourcesHaveCommercialTerms(register)], sources);
  if (report.ok) return;
  const problems = report.issues.filter((issue) => issue.severity === CheckSeverity.Error);
  refuse(DISCOVERY_ERRORS.SOURCE_TERMS_FAILED, { issues: problems }, { message: `${problems.length} configured source(s) have no confirmed permission for commercial use. ${problems.map((issue) => issue.message).join(' ')}` });
}
