import { Link } from '@tanstack/react-router';
import { Tag } from 'lucide-react';
import type { TagRef } from '@/api/assets';
import { sectionByTypeCode } from '@/constants/library-sections';
import { cn } from '@/utils/cn';

type TagChipsProps = {
  tags: TagRef[];
  /** The asset's type: a chip opens that library section filtered by the tag. */
  typeCode: string;
  /** Show at most this many chips, then "+N" (tables); all by default. */
  max?: number;
  className?: string;
};

const CHIP =
  'text-muted-foreground inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs leading-5';

/** An asset's tags as small chips (no hashtags); each opens the library filtered by that tag. */
export const TagChips = ({ tags, typeCode, max, className }: TagChipsProps) => {
  if (tags.length === 0) return null;
  const section = sectionByTypeCode(typeCode);
  const shown = max === undefined ? tags : tags.slice(0, max);
  const hidden = tags.slice(shown.length);
  return (
    <ul aria-label="Tags" className={cn('flex flex-wrap gap-1.5', className)}>
      {shown.map((tag) => (
        <li key={tag.slug}>
          {section ? (
            <Link
              to="/library/$section"
              params={{ section: section.section }}
              search={{ tag: tag.slug }}
              title={`Show ${section.label.toLowerCase()} tagged “${tag.name}”`}
              className={cn(
                CHIP,
                'hover:bg-accent hover:text-foreground focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]'
              )}
            >
              <Tag className="size-3" aria-hidden />
              {tag.name}
            </Link>
          ) : (
            <span className={CHIP}>
              <Tag className="size-3" aria-hidden />
              {tag.name}
            </span>
          )}
        </li>
      ))}
      {hidden.length > 0 ? (
        <li className={CHIP} title={hidden.map((t) => t.name).join(', ')}>
          +{hidden.length}
        </li>
      ) : null}
    </ul>
  );
};
