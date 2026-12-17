import { type APICollapsibleComponent, ComponentType } from 'discord-api-types/v10';
import { type ComponentBase, componentId, constructComponent, render, validateText } from '../internal';
import type { DividerComponent } from './divider';
import type { FileComponent } from './file';
import type { WithFragments } from './fragment';
import type { GalleryComponent } from './gallery';
import type { InRowComponentBase, RowComponent } from './row';
import type { SectionComponent } from './section';
import type { TextComponent } from './text';

export type InCollapsibleItemComponentBase =
  | TextComponent
  | DividerComponent
  | RowComponent
  | GalleryComponent
  | SectionComponent
  | InRowComponentBase
  | FileComponent;

export type InCollapsibleItemComponent = WithFragments<InCollapsibleItemComponentBase>;

export type CollapsibleItem = {
  label: string;
  description?: string;
  expanded?: boolean;
  components: readonly (InCollapsibleItemComponent | null)[];
};

export interface CollapsibleComponent extends ComponentBase<'Collapsible', Omit<APICollapsibleComponent, 'type'>> {
  id: (id: number) => this;
  add: (item: CollapsibleItem) => this;
}

export function collapsible(...items: (CollapsibleItem | null)[]): CollapsibleComponent {
  let idVar: number | undefined;

  const output = {
    ...constructComponent('Collapsible', ({ stack, context }) => {
      const parent = stack.at(-1);
      if (parent && parent !== 'Container' && parent !== 'UI') {
        throw new Error('Collapsibles must be at the top level or inside a container.');
      }

      const visible = items.filter((item) => item !== null);
      if (visible.length < 1 || visible.length > 10) {
        throw new Error('A collapsible requires 1–10 items.');
      }

      const rendered = visible.map(({ label, description, expanded, components }) => {
        validateText(label, 'Collapsible item label', 100);
        if (description !== undefined) {
          validateText(description, 'Collapsible item description', 100);
        }

        const children = render(components, [...stack, 'Collapsible'], context);
        if (!children.length) {
          throw new Error('Each collapsible item requires at least one component.');
        }
        if (
          !children.every(
            (child) =>
              child.type === ComponentType.ActionRow ||
              child.type === ComponentType.Section ||
              child.type === ComponentType.TextDisplay ||
              child.type === ComponentType.MediaGallery ||
              child.type === ComponentType.File ||
              child.type === ComponentType.Separator,
          )
        ) {
          throw new Error('Collapsible items can only contain rows, sections, text, galleries, files, and dividers.');
        }

        return { label, description, expanded, components: children };
      });

      return { id: idVar, items: rendered };
    }),

    id: (id: number) => {
      idVar = componentId(id);
      return output;
    },

    add: (item: CollapsibleItem) => {
      items.push(item);
      return output;
    },
  };

  return output;
}
