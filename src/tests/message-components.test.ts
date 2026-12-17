import { ComponentType, MenuActionItemStyle, MessageFlags, ThumbnailSize } from 'discord-api-types/v10';
import { describe, expect, it } from 'vitest';
import {
  action,
  button,
  collapsible,
  container,
  divider,
  file,
  fragment,
  gallery,
  image,
  overflow,
  resolveDisUI,
  resolveDisUIEmbed,
  row,
  section,
  select,
  text,
  ui,
  walkComponents,
} from '../index';
import { getContainerChildren, getRowChildren, TEST_IDS, TEST_URLS } from './helpers';

describe('overflow menus', () => {
  it('renders grouped actions alongside buttons and inherits IDs and disabled state', () => {
    const menu = overflow(null, {
      label: 'Actions',
      components: [
        fragment(null, action('Edit', 'edit').id(3).emoji('📝')),
        action('Delete', 'delete').style('danger').description('Permanent').disabled(false),
      ],
    })
      .id(2)
      .group({
        components: [action('Docs', ` ${TEST_URLS.docs} `).style('link').emoji({ id: TEST_IDS.customEmoji })],
      });

    const { data } = resolveDisUI(container(row(button('Open', 'open'), fragment(menu)).disabled()).id('post'));
    expect(data.flags).toBe(MessageFlags.IsComponentsV2);
    const [open, actions] = getRowChildren(getContainerChildren(data)[0]);
    expect(open).toMatchObject({ type: ComponentType.Button, custom_id: 'post-open' });
    if (actions.type !== ComponentType.OverflowMenu) {
      throw new Error('Expected an overflow menu');
    }
    expect(actions.id).toBe(2);
    expect(actions.groups[0].label).toBe('Actions');
    const [edit, remove] = actions.groups[0].components;
    const [help] = actions.groups[1].components;
    expect(edit).toMatchObject({
      type: ComponentType.MenuActionItem,
      id: 3,
      label: 'Edit',
      style: MenuActionItemStyle.Default,
      custom_id: 'post-edit',
      emoji: { name: '📝' },
      disabled: true,
    });
    expect(remove).toMatchObject({
      style: MenuActionItemStyle.Danger,
      custom_id: 'post-delete',
      description: 'Permanent',
      disabled: false,
    });
    expect(help).toMatchObject({
      style: MenuActionItemStyle.Link,
      url: TEST_URLS.docs,
      emoji: { id: TEST_IDS.customEmoji },
      disabled: true,
    });
    expect(edit).not.toHaveProperty('url');
    expect(remove).not.toHaveProperty('url');
    expect(help).not.toHaveProperty('custom_id');
  });

  it('auto-wraps bare menus in rows and leaves section accessories unwrapped', () => {
    const menu = overflow({ components: [action('Edit', 'edit')] });
    expect(resolveDisUI(ui(menu, section(text('Entry'), fragment(menu)))).data.components).toMatchObject([
      { type: ComponentType.ActionRow, components: [{ type: ComponentType.OverflowMenu }] },
      { type: ComponentType.Section, accessory: { type: ComponentType.OverflowMenu } },
    ]);
    expect(() => resolveDisUI(action('Loose', 'loose'))).toThrow('overflow menu group');
    expect(() => resolveDisUIEmbed(container(menu))).toThrow('link buttons');
  });

  it('enforces row composition after adding and flattening children', () => {
    const menu = overflow({ components: [action('Open', 'open')] });
    const buttons = Array.from({ length: 4 }, (_, i) => button('Button', String(i)));
    const actions = row(fragment(...buttons), null, menu);
    expect(() => resolveDisUI(actions)).not.toThrow();
    expect(() => resolveDisUI(actions.add(menu))).toThrow('5 buttons');
    expect(() => resolveDisUI(row(menu, fragment(select('choice'))))).toThrow('only share a row');
  });

  it('checks group counts and counts actions across all groups', () => {
    const actions = Array.from({ length: 9 }, (_, i) => action('Action', String(i)));
    const groups = actions.map((item) => ({ components: [item] }));
    expect(() => resolveDisUI(overflow())).toThrow('1–8 groups');
    expect(() => resolveDisUI(overflow(...groups))).toThrow('1–8 groups');
    expect(() => resolveDisUI(overflow({ components: [fragment(null)] }))).toThrow('one or more');
    expect(() => resolveDisUI(overflow(...groups.slice(0, 8)))).not.toThrow();
    expect(() => resolveDisUI(overflow(groups[0], { components: [fragment(...actions.slice(1))] }))).toThrow(
      'at most 8',
    );
  });

  it('validates labels, descriptions, URLs and the final prefixed custom ID', () => {
    const long = 'a'.repeat(101);
    const menu = (item: ReturnType<typeof action>, label?: string) => overflow({ label, components: [item] });
    expect(() => resolveDisUI(menu(action('Go', 'go'), ''))).toThrow('group label');
    expect(() => resolveDisUI(menu(action(long, 'go')))).toThrow('item label');
    expect(() => resolveDisUI(menu(action('Go', 'go').description(long)))).toThrow('description');
    expect(() => resolveDisUI(container(menu(action('Go', 'a'.repeat(100)))).id('x'))).toThrow('custom ID');
    expect(() => resolveDisUI(menu(action('Go', 'invalid').style('link')))).toThrow('absolute URL');
    expect(() => resolveDisUI(menu(action('Go', TEST_URLS.docs + long.repeat(5)).style('link')))).toThrow('URL');
  });
});

describe('collapsibles', () => {
  it('renders expanded and collapsed items with nested attachments and inherited context', () => {
    const icon = { name: 'icon.png', data: Buffer.from('icon') };
    const doc = { name: 'guide.pdf', data: Buffer.from('doc') };
    const details = collapsible(null, {
      label: 'Guide',
      description: 'Start here',
      expanded: true,
      components: [fragment(text(''), section(text('Preview'), image(icon).size('small'))), divider(), file(doc)],
    })
      .id(1)
      .add({ label: 'Actions', expanded: false, components: [null, button('Open', 'open')] });
    const { data, files } = resolveDisUI(container(fragment(details)).id('help').disabled());
    expect(files).toEqual([icon, doc]);
    expect(getContainerChildren(data)[0]).toMatchObject({
      type: ComponentType.Collapsible,
      id: 1,
      items: [
        {
          label: 'Guide',
          description: 'Start here',
          expanded: true,
          components: [
            {
              type: ComponentType.Section,
              accessory: { media: { url: 'attachment://icon.png' }, size: ThumbnailSize.Small },
            },
            { type: ComponentType.Separator },
            { type: ComponentType.File, file: { url: 'attachment://guide.pdf' } },
          ],
        },
        {
          label: 'Actions',
          expanded: false,
          components: [{ type: ComponentType.ActionRow, components: [{ custom_id: 'help-open', disabled: true }] }],
        },
      ],
    });
  });

  it('checks item bounds, labels, descriptions and rendered child types', () => {
    const item = { label: 'Info', components: [text('Details')] };
    expect(() => resolveDisUI(collapsible())).toThrow('1–10 items');
    expect(() => resolveDisUI(collapsible(...Array(10).fill(item)))).not.toThrow();
    expect(() => resolveDisUI(collapsible(...Array(11).fill(item)))).toThrow('1–10 items');
    expect(() => resolveDisUI(collapsible({ ...item, label: '' }))).toThrow('item label');
    expect(() => resolveDisUI(collapsible({ ...item, description: 'a'.repeat(101) }))).toThrow('description');
    expect(() => resolveDisUI(collapsible({ ...item, components: [null, fragment(text(''))] }))).toThrow(
      'at least one',
    );
    expect(() => resolveDisUI(collapsible({ ...item, components: [collapsible(item) as never] }))).toThrow('top level');
    expect(() => resolveDisUIEmbed(container(collapsible(item)))).toThrow('not supported');
  });

  it('walks and counts components inside items and groups, excluding the wrappers', () => {
    const menu = overflow({ components: [action('Pin', 'pin')] });
    const details = collapsible({ label: 'Info', components: [section(text('Post'), menu)] });
    const visited: ComponentType[] = [];
    walkComponents(resolveDisUI(details).data.components ?? [], (component) => visited.push(component.type));
    expect(visited).toEqual([
      ComponentType.Collapsible,
      ComponentType.Section,
      ComponentType.OverflowMenu,
      ComponentType.MenuActionItem,
      ComponentType.TextDisplay,
    ]);
    const extra = Array.from({ length: 35 }, () => text('More'));
    expect(() => resolveDisUI(ui(details, ...extra))).not.toThrow();
    expect(() => resolveDisUI(ui(details, ...extra, divider()))).toThrow('40 components');
  });
});

describe('thumbnail sizes', () => {
  it.each([
    ['large-responsive', 0],
    ['large', 1],
    ['medium-responsive', 2],
    ['medium', 3],
    ['small', 4],
  ] as const)('maps %s to size %i', (size, value) => {
    expect(resolveDisUI(section(text('Preview'), image(TEST_URLS.image).size(size))).data.components).toMatchObject([
      { accessory: { type: ComponentType.Thumbnail, size: value } },
    ]);
  });

  it('omits unset sizes and does not apply thumbnail sizing to gallery items', () => {
    const sized = image(TEST_URLS.image).size(ThumbnailSize.LargeResponsive);
    const { data } = resolveDisUI(
      ui(section(text('Sized'), sized), gallery(sized), section(text('Default'), image(TEST_URLS.image))),
    );
    expect(data.components?.[0]).toHaveProperty('accessory.size', 0);
    expect(data.components?.[1]).not.toHaveProperty('items.0.size');
    expect(data.components?.[2]).not.toHaveProperty('accessory.size');
  });
});
