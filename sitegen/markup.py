"""Indent trusted HTML fragments without reserializing their tags or text."""
from functools import lru_cache
from html.parser import HTMLParser

VOID = frozenset("area base br col embed hr img input link meta param source track wbr".split())
LITERAL = {"pre", "code", "textarea", "script", "style"}


class Fragment(HTMLParser):
    def __init__(self, source, depth):
        super().__init__(convert_charrefs=False)
        self.source = source
        self.depth = depth
        self.lines = [0] + [i + 1 for i, c in enumerate(source) if c == "\n"]
        self.stack = []
        self.roots = []

    def source_pos(self):
        line, column = self.getpos()
        return self.lines[line - 1] + column

    def append(self, start, end, html):
        children = self.stack[-1][3] if self.stack else self.roots
        children.append((start, end, html))

    def handle_startendtag(self, tag, attrs):
        start = self.source_pos()
        opening = self.get_starttag_text()
        self.append(start, start + len(opening), opening)

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            self.handle_startendtag(tag, attrs)
        else:
            self.stack.append((tag, self.source_pos(), self.get_starttag_text(), []))

    def handle_endtag(self, tag):
        name, start, opening, children = self.stack.pop()
        if name != tag:
            raise ValueError(f"Unexpected closing tag </{tag}> inside <{name}>")
        close = self.source_pos()
        end = self.source.index(">", close) + 1
        html = self.source[start:end]
        if children and tag not in LITERAL:
            content = self.join(children, start + len(opening), close, self.depth + len(self.stack) + 1)
            if content is not None:
                html = opening + "\n" + content + "\n" + "  " * (self.depth + len(self.stack)) + self.source[close:end]
        self.append(start, end, html)

    def join(self, children, start, end, depth):
        # Preserve mixed text, inline spaces, entities and React comment boundaries.
        def has_text(gap):
            return bool(gap) and ("\n" not in gap or bool(gap.strip()))

        lines = []
        for left, right, html in children:
            if has_text(self.source[start:left]):
                return None
            lines.append("  " * depth + html)
            start = right
        return None if has_text(self.source[start:end]) else "\n".join(lines)


@lru_cache(maxsize=16)
def indent_fragment(source, depth):
    source = str(source)
    fragment = Fragment(source, depth)
    fragment.feed(source)
    fragment.close()
    if fragment.stack:
        raise ValueError(f"Unclosed <{fragment.stack[-1][0]}> in generated markup")
    result = fragment.join(fragment.roots, 0, len(source), depth)
    return result if result is not None else source
