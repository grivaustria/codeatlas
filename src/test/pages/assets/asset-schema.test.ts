import { describe, expect, it } from 'vitest';
import { assetSchema } from '@/pages/assets/form/asset-schema';

const valid = {
  name: 'Status badge',
  summary: 'A small badge.',
  typeCode: 'helper',
  categoryUid: '',
  technologyCode: '',
  visibility: 'Public' as const,
  licenseCode: 'mit',
  copyrightHolder: 'Example Holder',
  copyrightYear: '2024',
};

const holderErrors = (copyrightHolder: string) =>
  assetSchema
    .safeParse({ ...valid, copyrightHolder })
    .error?.issues.filter((issue) => issue.path[0] === 'copyrightHolder') ?? [];

describe('assetSchema copyright holder', () => {
  it('accepts one line of text, including accented letters', () => {
    expect(holderErrors('Example Holder')).toEqual([]);
    expect(holderErrors(`Example Ho${String.fromCodePoint(0xf1)}a`)).toEqual([]);
  });

  it('refuses line breaks, control and bidirectional characters (they would land in LICENSE files)', () => {
    for (const code of [0x0a, 0x0d, 0x09, 0x202e, 0x200b, 0x2028]) {
      expect(holderErrors(`Own${String.fromCodePoint(code)}er`)).toHaveLength(1);
    }
  });
});
