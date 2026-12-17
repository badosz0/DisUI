import {
  type APIMenuActionItemBase,
  type APIMenuActionItemComponentWithCustomId,
  type APIMenuActionItemComponentWithURL,
  type APIMessageComponentEmoji,
  type APIPartialEmoji,
  MenuActionItemStyle,
} from 'discord-api-types/v10';
import { type ComponentBase, componentId, constructComponent, validateText } from '../internal';
import { emoji } from '../structures';

const styles = {
  default: MenuActionItemStyle.Default,
  danger: MenuActionItemStyle.Danger,
  link: MenuActionItemStyle.Link,
} as const;

type MenuActionItemData =
  | Omit<APIMenuActionItemComponentWithCustomId, 'type'>
  | Omit<APIMenuActionItemComponentWithURL, 'type'>;

type MenuEmoji = APIPartialEmoji | APIMessageComponentEmoji | null | undefined;

export interface MenuActionItemComponent extends ComponentBase<'MenuActionItem', MenuActionItemData> {
  id: (id: number) => this;
  style: (style: keyof typeof styles) => this;
  description: (description: string | undefined) => this;
  emoji: (input: string | MenuEmoji) => this;
  disabled: (condition?: boolean) => this;
}

export function action(label: string, idOrUrl: string): MenuActionItemComponent {
  const fields: Omit<APIMenuActionItemBase, 'type'> = { label };
  let style: MenuActionItemStyle = MenuActionItemStyle.Default;

  const output = {
    ...constructComponent('MenuActionItem', ({ stack, context }) => {
      if (stack.at(-1) !== 'OverflowMenu') {
        throw new Error('Menu action items must be inside an overflow menu group.');
      }

      validateText(label, 'Menu action item label', 80);
      if (fields.description !== undefined) {
        validateText(fields.description, 'Menu action item description', 100);
      }

      const disabled = fields.disabled ?? !!context.disabled;
      if (style === MenuActionItemStyle.Link) {
        const url = idOrUrl.trim();
        validateText(url, 'Menu action item URL', 512);
        if (!URL.canParse(url)) {
          throw new Error('Link menu action items require an absolute URL.');
        }
        return { ...fields, disabled, style, url };
      }

      const custom_id = context.id ? `${context.id}-${idOrUrl}` : idOrUrl;
      validateText(custom_id, 'Menu action item custom ID', 100);
      return { ...fields, disabled, style, custom_id };
    }),

    id: (id: number) => {
      fields.id = componentId(id);
      return output;
    },

    style: (value: keyof typeof styles) => {
      style = styles[value];
      return output;
    },

    description: (value: string | undefined) => {
      fields.description = value;
      return output;
    },

    emoji: (input: string | MenuEmoji) => {
      const value: MenuEmoji = typeof input === 'string' ? emoji(input) : input;
      fields.emoji = value
        ? { id: value.id ?? undefined, name: value.name ?? undefined, animated: value.animated }
        : undefined;
      return output;
    },

    disabled: (condition = true) => {
      fields.disabled = condition;
      return output;
    },
  };

  return output;
}
