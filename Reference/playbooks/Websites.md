# Websites: complete a visitor's task

**Use for:** a plain web page or form. Whatever a client, customer or guest will see starts with [showpiece](<../../.claude/skills/showpiece/SKILL.md>) instead; a page driven by scrolling with [scroll-site](<../../.claude/skills/scroll-site/SKILL.md>). Start with one audience, one goal and the primary action the visitor must finish. Write the expected result of that action before polishing the interface.

- Keep real navigation and clear return paths. Give loading, empty, error and success states human labels; don't leave decorative buttons that imply a working feature.
- **Check:** `node scripts/page-check.mjs <folder or localhost address>` first. Then, from a fresh visit, finish the main task on desktop and a narrow touch layout; repeat key steps by keyboard. Check text/labels, focus, broken links and reduced motion. Report the URL or local build actually tested, not an assumed deployment.
