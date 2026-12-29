import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useMemo } from 'react';

interface MathTexProps {
  tex: string;
  display?: boolean;
  className?: string;
}

export function MathTex({ tex, display = false, className = '' }: MathTexProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return '';
    }
  }, [tex, display]);

  if (!html) {
    return <code className={`font-mono ${className}`}>{tex}</code>;
  }

  return display ? (
    <div
      className={`overflow-x-auto subtle-scroll py-1 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
}
