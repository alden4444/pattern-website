import list from './stories.json';

type Story = { customer: string; result: string; link?: string };

/**
 * Customer stories, under the numbers. Nothing shows until a story is added to stories.json,
 * so only add one once the customer has approved it.
 */
export function stories(host: HTMLElement) {
  const all: Story[] = list;
  if (!all.length) return;
  host.hidden = false;
  host.replaceChildren(...all.map(({ customer, result, link }) => {
    const row = document.createElement(link ? 'a' : 'div');
    row.className = 'story';
    if (link) (row as HTMLAnchorElement).href = link;
    for (const [tag, text] of [['h3', customer], ['p', result]]) row.append(Object.assign(document.createElement(tag), { textContent: text }));
    return row;
  }));
}
