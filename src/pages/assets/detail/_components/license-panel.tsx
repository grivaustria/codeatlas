import { Link } from '@tanstack/react-router';
import { Scale } from 'lucide-react';
import type { Asset } from '@/api/assets';

/**
 * The asset's licence and copyright notice (legal programme Phase 3). With no confirmed licence the asset is
 * all rights reserved (D-54): visitors are told so rather than left to guess.
 */
export const LicensePanel = ({
  asset,
}: {
  asset: Pick<Asset, 'license' | 'copyrightHolder' | 'copyrightYear'>;
}) => {
  const { license, copyrightHolder, copyrightYear } = asset;
  const notice = copyrightHolder && copyrightYear ? `© ${copyrightYear} ${copyrightHolder}` : null;

  return (
    <section
      aria-labelledby="license-heading"
      className="flex flex-col gap-2 rounded-lg border p-4 text-sm"
    >
      <h2 id="license-heading" className="flex items-center gap-2 font-semibold">
        <Scale className="size-4" aria-hidden /> Licence
      </h2>
      {license ? (
        <>
          <p>
            <span className="font-medium">{license.name}</span>
            {license.spdxId ? (
              <span className="text-muted-foreground font-mono"> ({license.spdxId})</span>
            ) : null}
          </p>
          {notice ? <p>{notice}</p> : null}
          <p className="text-muted-foreground">{license.summary}</p>
          <p>
            <span className="font-medium">If you reuse it: </span>
            {license.requirements}
          </p>
        </>
      ) : (
        <>
          <p>
            <span className="font-medium">No licence granted: all rights reserved.</span>
          </p>
          {notice ? <p>{notice}</p> : null}
          <p className="text-muted-foreground">
            A licence for this asset hasn&apos;t been confirmed. You may view it here, but not copy,
            modify or redistribute it without the copyright holder&apos;s permission.
          </p>
        </>
      )}
      <p className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
        {license?.fullTextUrl ? (
          <a
            href={license.fullTextUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-visible:ring-ring/50 rounded-sm underline underline-offset-4 outline-none focus-visible:ring-[3px]"
          >
            Full licence text<span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
        <Link
          to="/legal/$doc"
          params={{ doc: 'copyright' }}
          className="focus-visible:ring-ring/50 rounded-sm underline underline-offset-4 outline-none focus-visible:ring-[3px]"
        >
          Copyright and Licensing Policy
        </Link>
      </p>
      {license ? (
        <p className="text-muted-foreground text-xs">
          The summary is a guide only; the full licence text governs.
        </p>
      ) : null}
    </section>
  );
};
