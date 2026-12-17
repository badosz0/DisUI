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
  it('accepts actions with or without a leading group label', () => {
    const menu = overflow('Manage', action('Edit', 'edit'), action('Pin', 'pin')).group(null, action('Help', 'help'));
    const chained = overflow()
      .group('Manage', action('Edit', 'edit'), action('Pin', 'pin'))
      .group(action('Help', 'help'));
    expect(resolveDisUI(menu)).toEqual(resolveDisUI(chained));
  });

  it('renders grouped actions alongside buttons and inherits IDs and disabled state', () => {
    const menu = overflow()
      .group(
        'Actions',
        fragment(null, action('Edit', 'edit').id(3).emoji('📝')),
        action('Delete', 'delete').style('danger').description('Permanent').disabled(false),
      )
      .id(2)
      .group(action('Docs', ` ${TEST_URLS.docs} `).style('link').emoji({ id: TEST_IDS.customEmoji }));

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
    const menu = overflow(action('Edit', 'edit'));
    expect(resolveDisUI(ui(menu, section(text('Entry'), fragment(menu)))).data.components).toMatchObject([
      { type: ComponentType.ActionRow, components: [{ type: ComponentType.OverflowMenu }] },
      { type: ComponentType.Section, accessory: { type: ComponentType.OverflowMenu } },
    ]);
    expect(() => resolveDisUI(action('Loose', 'loose'))).toThrow('overflow menu group');
    expect(() => resolveDisUIEmbed(container(menu))).toThrow('link buttons');
  });

  it('enforces row composition after adding and flattening children', () => {
    const menu = overflow().group(action('Open', 'open'));
    const buttons = Array.from({ length: 4 }, (_, i) => button('Button', String(i)));
    const actions = row(fragment(...buttons), null, menu);
    expect(() => resolveDisUI(actions)).not.toThrow();
    expect(() => resolveDisUI(actions.add(menu))).toThrow('5 buttons');
    expect(() => resolveDisUI(row(menu, fragment(select('choice'))))).toThrow('only share a row');
  });

  it('checks group counts and counts actions across all groups', () => {
    const actions = Array.from({ length: 9 }, (_, i) => action('Action', String(i)));
    const menu = overflow();
    expect(() => resolveDisUI(overflow())).toThrow('1–8 groups');
    for (const item of actions.slice(0, 8)) {
      menu.group(item);
    }
    expect(() => resolveDisUI(menu)).not.toThrow();
    expect(() => resolveDisUI(menu.group(actions[8]))).toThrow('1–8 groups');
    expect(() => resolveDisUI(overflow(fragment(null)))).toThrow('one or more');
    expect(() => resolveDisUI(overflow(actions[0]).group(fragment(...actions.slice(1))))).toThrow('at most 8');
  });

  it('validates labels, descriptions, URLs and the final prefixed custom ID', () => {
    const long = 'a'.repeat(101);
    expect(() => resolveDisUI(overflow('', action('Go', 'go')))).toThrow('group label');
    expect(() => resolveDisUI(overflow(action(long, 'go')))).toThrow('item label');
    expect(() => resolveDisUI(overflow(action('Go', 'go').description(long)))).toThrow('description');
    expect(() => resolveDisUI(container(overflow(action('Go', 'a'.repeat(100)))).id('x'))).toThrow('custom ID');
    expect(() => resolveDisUI(overflow(action('Go', 'invalid').style('link')))).toThrow('absolute URL');
    expect(() => resolveDisUI(overflow(action('Go', TEST_URLS.docs + long.repeat(5)).style('link')))).toThrow('URL');
  });
});

describe('collapsibles', () => {
  it('applies fluent options only to the current item', () => {
    const details = collapsible()
      .add('First', text('One'))
      .add('Second', text('Two'), text('Three'))
      .description('More info')
      .expanded()
      .add('Third', text('Four'));

    expect(resolveDisUI(details).data.components).toEqual([
      {
        type: ComponentType.Collapsible,
        items: [
          { label: 'First', components: [{ type: ComponentType.TextDisplay, content: 'One' }] },
          {
            label: 'Second',
            description: 'More info',
            expanded: true,
            components: [
              { type: ComponentType.TextDisplay, content: 'Two' },
              { type: ComponentType.TextDisplay, content: 'Three' },
            ],
          },
          { label: 'Third', components: [{ type: ComponentType.TextDisplay, content: 'Four' }] },
        ],
      },
    ]);
  });

  it('renders expanded and collapsed items with nested attachments and inherited context', () => {
    const icon = { name: 'icon.png', data: Buffer.from('icon') };
    const doc = { name: 'guide.pdf', data: Buffer.from('doc') };
    const details = collapsible(
      'Guide',
      fragment(text(''), section(text('Preview'), image(icon).size('small'))),
      divider(),
      file(doc),
    )
      .description('Start here')
      .expanded()
      .id(1)
      .add('Actions', null, button('Open', 'open'))
      .expanded(false);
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
    const details = collapsible();
    expect(() => resolveDisUI(collapsible())).toThrow('1–10 items');
    expect(() => details.expanded()).toThrow('Add a collapsible item');
    expect(() => details.description('Empty')).toThrow('Add a collapsible item');
    for (let i = 0; i < 10; i++) {
      details.add('Info', text('Details'));
    }
    expect(() => resolveDisUI(details)).not.toThrow();
    expect(() => resolveDisUI(details.add('Extra', text('Overflow')))).toThrow('1–10 items');
    expect(() => resolveDisUI(collapsible('', text('Details')))).toThrow('item label');
    expect(() => resolveDisUI(collapsible('Info', text('Details')).description('a'.repeat(101)))).toThrow(
      'description',
    );
    expect(() => resolveDisUI(collapsible('Info', null, fragment(text(''))))).toThrow('at least one');
    expect(() => resolveDisUI(collapsible('Info', collapsible() as never))).toThrow('top level');
    expect(() => resolveDisUIEmbed(container(collapsible('Info', text('Details'))))).toThrow('not supported');
  });

  it('walks and counts components inside items and groups, excluding the wrappers', () => {
    const menu = overflow(action('Pin', 'pin'));
    const details = collapsible().add('Info', section(text('Post'), menu));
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
