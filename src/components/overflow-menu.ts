import { type APIOverflowMenuComponent, ComponentType } from 'discord-api-types/v10';
import { type ComponentBase, componentId, constructComponent, render, validateText } from '../internal';
import type { WithFragments } from './fragment';
import type { MenuActionItemComponent } from './menu-action-item';

export type OverflowMenuGroup = {
  label?: string;
  components: readonly (WithFragments<MenuActionItemComponent> | null)[];
};

export interface OverflowMenuComponent extends ComponentBase<'OverflowMenu', Omit<APIOverflowMenuComponent, 'type'>> {
  id: (id: number) => this;
  group: (group: OverflowMenuGroup) => this;
}

export function overflow(...groups: (OverflowMenuGroup | null)[]): OverflowMenuComponent {
  let idVar: number | undefined;

  const output = {
    ...constructComponent('OverflowMenu', ({ stack, context }) => {
      const visible = groups.filter((group) => group !== null);
      if (visible.length < 1 || visible.length > 8) {
        throw new Error('An overflow menu requires 1–8 groups.');
      }

      let total = 0;
      const rendered = visible.map(({ label, components }) => {
        if (label !== undefined) {
          validateText(label, 'Overflow menu group label', 80);
        }

        const items = render(components, [...stack, 'OverflowMenu'], context);
        if (!items.length || !items.every((item) => item.type === ComponentType.MenuActionItem)) {
          throw new Error('Each overflow menu group must contain one or more menu action items.');
        }
        total += items.length;
        if (total > 8) {
          throw new Error('An overflow menu can contain at most 8 menu action items across all groups.');
        }

        return { label, components: items };
      });

      return { id: idVar, groups: rendered };
    }),

    id: (id: number) => {
      idVar = componentId(id);
      return output;
    },

    group: (group: OverflowMenuGroup) => {
      groups.push(group);
      return output;
    },
  };

  return output;
}
