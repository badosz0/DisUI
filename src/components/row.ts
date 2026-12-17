import { type APIMessageComponent, ComponentType } from 'discord-api-types/v10';
import { type ComponentBase, constructComponent, render } from '../internal';
import type { ButtonComponent } from './button';
import type { ChannelSelectComponent } from './channel-select';
import type { WithFragments } from './fragment';
import type { MentionableSelectComponent } from './mentionable-select';
import type { OverflowMenuComponent } from './overflow-menu';
import type { RoleSelectComponent } from './role-select';
import type { SelectComponent } from './select';
import type { UserSelectComponent } from './user-select';

export type InRowComponentBase =
  | ButtonComponent
  | OverflowMenuComponent
  | SelectComponent
  | UserSelectComponent
  | RoleSelectComponent
  | MentionableSelectComponent
  | ChannelSelectComponent;

export type InRowComponent = WithFragments<InRowComponentBase>;

export interface RowComponent extends ComponentBase<'Row', { components: APIMessageComponent[] }> {
  add: (component: InRowComponent) => this;
  disabled: (condition?: boolean) => this;
}

export function row(...components: (InRowComponent | null)[]): RowComponent {
  const componentsVar: (InRowComponent | null)[] = components;
  let disabledVar: boolean | undefined;

  const output = {
    ...constructComponent('Row', ({ stack, context }) => {
      const children = render(componentsVar, [...stack, 'Row'], {
        ...context,
        disabled: disabledVar ?? context.disabled,
      });

      if (children.length > 5) {
        throw new Error('An action row can contain at most 5 buttons and overflow menus combined.');
      }
      if (
        children.some((child) => child.type === ComponentType.OverflowMenu) &&
        children.some((child) => child.type !== ComponentType.Button && child.type !== ComponentType.OverflowMenu)
      ) {
        throw new Error('Overflow menus can only share a row with buttons and other overflow menus.');
      }

      return { components: children };
    }),

    add: (component: InRowComponent) => {
      componentsVar.push(component);

      return output;
    },

    disabled: (condition = true) => {
      disabledVar = condition;
      return output;
    },
  };

  return output;
}
