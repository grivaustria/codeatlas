import { describe, expect, it } from 'vitest';
import { ApiError } from '@/api/client';
import { describeError, splitValidation } from '@/utils/friendly-error';

describe('describeError', () => {
  it('lists each validation problem without field names', () => {
    const problem = describeError(
      new ApiError(400, 'VALIDATION_ERROR', 'Name: Required. | Code: Too long.')
    );
    expect(problem.kind).toBe('invalid');
    expect(problem.details).toEqual(['Required.', 'Too long.']);
  });

  it('tells a missing record apart from an unknown address', () => {
    expect(describeError(new ApiError(404, 'NOT_FOUND', 'x')).kind).toBe('missing');
    expect(describeError(new ApiError(404, 'SYSTEM_ERROR', 'x')).kind).toBe('unavailable');
  });

  it('treats a failed fetch as offline and a stale chunk as an update', () => {
    expect(describeError(new TypeError('Failed to fetch')).kind).toBe('offline');
    expect(describeError(new Error('Failed to fetch dynamically imported module')).kind).toBe(
      'updated'
    );
  });

  it('never shows server internals for 5xx', () => {
    const problem = describeError(
      new ApiError(500, 'SYSTEM_ERROR', 'NullReferenceException at ...')
    );
    expect(problem.message).not.toContain('NullReference');
  });
});

describe('splitValidation', () => {
  it('drops empty parts', () => {
    expect(splitValidation(' | a: b | ')).toEqual(['b']);
  });
});
