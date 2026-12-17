import { type APIOverflowMenuComponent, ComponentType } from 'discord-api-types/v10';
import { type ComponentBase, componentId, constructComponent, render, validateText } from '../internal';
import type { WithFragments } from './fragment';
import type { MenuActionItemComponent } from './menu-action-item';

type MenuAction = WithFragments<MenuActionItemComponent> | null;
type GroupArgs = [labelOrAction?: string | MenuAction, ...actions: MenuAction[]];

type OverflowMenuGroup = {
  label?: string;
  components: MenuAction[];
};

export interface OverflowMenuComponent extends ComponentBase<'OverflowMenu', Omit<APIOverflowMenuComponent, 'type'>> {
  id: (id: number) => this;
  /** Add a group of actions, optionally preceded by a label. */
  group: (...args: GroupArgs) => this;
}

export function overflow(...initial: GroupArgs): OverflowMenuComponent {
  const groups: OverflowMenuGroup[] = [];
  let idVar: number | undefined;

  const output = {
    ...constructComponent('OverflowMenu', ({ stack, context }) => {
      if (groups.length < 1 || groups.length > 8) {
        throw new Error('An overflow menu requires 1–8 groups.');
      }

      let total = 0;
      const rendered = groups.map(({ label, components }) => {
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

    group: (first?: string | MenuAction, ...actions: MenuAction[]) => {
      if (typeof first === 'string') {
        groups.push({ label: first, components: actions });
      } else {
        groups.push({ components: [first ?? null, ...actions] });
      }
      return output;
    },
  };

  if (initial.length) {
    output.group(...initial);
  }
  return output;
}
