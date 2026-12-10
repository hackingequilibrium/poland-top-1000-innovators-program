export type UpdateInline = { text: string; bold?: boolean; href?: string };

/** Only web links become anchors; other schemes remain ordinary text. */
export function updateInlineParts(text: string): UpdateInline[] {
  const tokens = /(\*\*[^*\n]+\*\*|https?:\/\/[^\s<>]+|\btop1000\.polsv\.org\/[^\s<>]*)/g;
  const parts: UpdateInline[] = [];
  let end = 0;
  for (const match of text.matchAll(tokens)) {
    const index = match.index ?? 0;
    if (index > end) parts.push({ text: text.slice(end, index) });
    const token = match[0];
    if (token.startsWith('**')) {
      parts.push(...updateInlineParts(token.slice(2, -2)).map(part => ({ ...part, bold: true })));
    } else {
      const clean = token.replace(/[.,;!?]+$/, '');
      const href = clean.startsWith('http') ? clean : `https://${clean}`;
      try {
        const url = new URL(href);
        if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) parts.push({ text: clean, href });
        else parts.push({ text: clean });
      } catch { parts.push({ text: clean }); }
      if (clean.length < token.length) parts.push({ text: token.slice(clean.length) });
    }
    end = index + token.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}

export function updateMessageBlocks(message: string) {
  return message.replace(/\r\n/g, '\n').split(/\n\s*\n/).filter(Boolean).flatMap(block => {
    const lines = block.split('\n');
    const blocks: { ordered: boolean; lines: string[]; start: number }[] = [];
    for (const line of lines) {
      const match = line.match(/^\s*(\d+)\.\s+(.+)$/);
      const ordered = Boolean(match);
      const last = blocks.at(-1);
      const content = match ? match[2] : line;
      if (last && last.ordered === ordered) last.lines.push(content);
      else blocks.push({ ordered, lines: [content], start: match ? Number(match[1]) : 1 });
    }
    return blocks;
  });
}
