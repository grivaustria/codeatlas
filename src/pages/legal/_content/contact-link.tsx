import { OPERATOR } from './operator';

/** The operator's email as a mailto link, optionally with a subject that routes the request. */
export const ContactLink = ({ subject }: { subject?: string }) => {
  const href = `mailto:${OPERATOR.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
  return <a href={href}>{OPERATOR.email}</a>;
};
