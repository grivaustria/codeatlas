import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LegalDocumentPage, LegalIndexPage } from '@/pages/legal';
import { LEGAL_DOCUMENTS } from '@/pages/legal/_content/legal-documents';
import { OPERATOR } from '@/pages/legal/_content/operator';
import { isLegalSlug, LEGAL_SLUGS } from '@/pages/legal/legal.types';

// Layout only: links render as anchors; no router is mounted in this unit test.
vi.mock('@tanstack/react-router', async () => (await import('@/test/router-mock')).routerMock);

describe('legal documents', () => {
  it('has exactly one document per slug, in footer order', () => {
    expect(LEGAL_DOCUMENTS.map((d) => d.slug)).toEqual([...LEGAL_SLUGS]);
  });

  it('accepts only known slugs', () => {
    expect(isLegalSlug('privacy')).toBe(true);
    expect(isLegalSlug('cookies')).toBe(false);
    expect(isLegalSlug(undefined)).toBe(false);
  });

  it.each(LEGAL_DOCUMENTS.map((d) => [d.slug, d] as const))(
    '%s: unique section anchors and ISO dates',
    (_slug, document) => {
      const ids = document.sections.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(document.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  );

  it.each(LEGAL_DOCUMENTS.map((d) => [d.slug, d] as const))(
    '%s: renders title, dates, contents and sections in heading order',
    (slug, document) => {
      render(<LegalDocumentPage slug={slug} />);
      expect(screen.getByRole('heading', { level: 1, name: document.title })).toBeInTheDocument();
      expect(screen.getByText('Last updated:')).toBeInTheDocument();
      expect(screen.getByText(document.version)).toBeInTheDocument();

      const contents = screen.getByRole('navigation', { name: 'On this page' });
      const anchors = within(contents).getAllByRole('link');
      expect(anchors.map((a) => a.getAttribute('href'))).toEqual(
        document.sections.map((s) => `#${s.id}`)
      );
      document.sections.forEach((section, i) => {
        expect(
          screen.getByRole('heading', { level: 2, name: `${i + 1}. ${section.heading}` })
        ).toBeInTheDocument();
      });

      const others = screen.getByRole('complementary', { name: 'Other legal documents' });
      expect(within(others).getAllByRole('link')).toHaveLength(LEGAL_DOCUMENTS.length - 1);
    }
  );

  it.each(LEGAL_DOCUMENTS.map((d) => [d.slug, d] as const))(
    '%s: a draft says it is not in effect',
    (slug, document) => {
      render(<LegalDocumentPage slug={slug} />);
      if (document.effectiveDate) {
        expect(screen.queryByRole('note')).not.toBeInTheDocument();
        return;
      }
      expect(screen.getByRole('note')).toHaveTextContent(/not yet in effect/);
      expect(screen.getByText('not yet in effect (draft)')).toBeInTheDocument();
    }
  );

  it.each(LEGAL_DOCUMENTS.map((d) => [d.slug, d] as const))(
    '%s: never claims compliance or a guarantee',
    (slug) => {
      const { container } = render(<LegalDocumentPage slug={slug} />);
      const text = container.textContent ?? '';
      expect(text).not.toMatch(/\b(compliant|complies|fully compliant|guarantee[sd]? that)\b/i);
    }
  );

  it('names the operator and a contact address on the privacy notice', () => {
    render(<LegalDocumentPage slug="privacy" />);
    expect(screen.getAllByText(new RegExp(OPERATOR.name)).length).toBeGreaterThan(0);
    const mail = screen.getAllByRole('link', { name: OPERATOR.email });
    expect(mail[0]).toHaveAttribute('href', expect.stringMatching(/^mailto:/));
  });
});

describe('LegalIndexPage', () => {
  it('lists every document with its summary', () => {
    render(<LegalIndexPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Legal' })).toBeInTheDocument();
    LEGAL_DOCUMENTS.forEach((d) => {
      expect(screen.getByRole('link', { name: d.title })).toBeInTheDocument();
      expect(screen.getByText(d.summary)).toBeInTheDocument();
    });
  });
});
