import { describe, expect, it } from 'vitest';
import { buildPack, chunkDoc, DocFormatError, MAX_CHUNK_CHARS, parseDoc } from '../src/domain/markdown-doc.ts';

const SAMPLE = `---
id: sample
title: Sample doc
lang: fr
source: Test source
url: https://example.org/sample
room: hall
kind: guide
tags: a, b،c
---
Intro with **bold** and a [link](https://x.y).

## First section

- one
- two

## Second section

Text.`;

describe('parseDoc', () => {
  it('reads front matter, tags with Latin or Arabic commas, and body', () => {
    const doc = parseDoc(SAMPLE, 'sample.md');
    expect(doc).toMatchObject({
      id: 'sample',
      title: 'Sample doc',
      lang: 'fr',
      source: 'Test source',
      url: 'https://example.org/sample',
      tags: ['a', 'b', 'c'],
      room: 'hall',
      kind: 'guide',
    });
    expect(doc.body.startsWith('Intro')).toBe(true);
  });

  it('rejects missing required fields, bad lang and missing front matter', () => {
    expect(() => parseDoc(SAMPLE.replace('source: Test source\n', ''), 'x.md')).toThrow(/source/);
    expect(() => parseDoc(SAMPLE.replace('lang: fr', 'lang: de'), 'x.md')).toThrow(DocFormatError);
    expect(() => parseDoc('no front matter', 'x.md')).toThrow(/front matter/);
  });
});

describe('chunkDoc', () => {
  it('creates one chunk per section with plain text and list markers', () => {
    const chunks = chunkDoc(parseDoc(SAMPLE, 'sample.md'));
    expect(chunks.map((c) => c.heading)).toEqual(['', 'First section', 'Second section']);
    expect(chunks[0].text).toBe('Intro with bold and a link.');
    expect(chunks[1].text).toBe('- one\n- two');
    expect(chunks[1].id).toBe('sample#1');
    expect(chunks.every((c) => c.source === 'Test source' && c.url)).toBe(true);
  });

  it('splits long sections at paragraph boundaries', () => {
    const para = 'word '.repeat(100).trim();
    const doc = parseDoc(SAMPLE.replace('Text.', [para, para, para].join('\n\n')), 's.md');
    const second = chunkDoc(doc).filter((c) => c.heading === 'Second section');
    expect(second.length).toBeGreaterThan(1);
    expect(second.every((c) => c.text.length <= MAX_CHUNK_CHARS)).toBe(true);
  });
});

describe('buildPack', () => {
  it('collects example questions from the optional "question" field', () => {
    const withQuestion = parseDoc(SAMPLE.replace('tags:', 'question: How?\ntags:'), 'q.md');
    const other = parseDoc(SAMPLE.replace('id: sample', 'id: other'), 'o.md');
    expect(buildPack([withQuestion, other]).examples).toEqual([
      { docId: 'sample', lang: 'fr', question: 'How?' },
    ]);
  });

  it('rejects duplicate ids and gives a stable version for the same content', () => {
    const doc = parseDoc(SAMPLE, 'sample.md');
    expect(() => buildPack([doc, doc])).toThrow(/duplicate/);
    expect(buildPack([doc]).version).toBe(buildPack([doc]).version);
  });
});
