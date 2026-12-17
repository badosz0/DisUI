import type { APIColorPickerComponent } from 'discord-api-types/v10';
import { type ComponentBase, componentId, constructComponent, validateText } from '../internal';

export interface ColorPickerComponent extends ComponentBase<'ColorPicker', Omit<APIColorPickerComponent, 'type'>> {
  id: (id: number) => this;
  required: (condition?: boolean) => this;
  default: (color: number | string | undefined) => this;
}

function rgb(color: number | string) {
  if (typeof color === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color)) {
    const hex = color.slice(1);
    return Number.parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
  }
  if (typeof color === 'number' && Number.isInteger(color) && color >= 0 && color <= 0xffffff) {
    return color;
  }
  throw new Error('Color picker defaults must be RGB integers from 0 to 0xFFFFFF or #RGB or #RRGGBB hex colors.');
}

export function colorPicker(id: string): ColorPickerComponent {
  const fields: Omit<APIColorPickerComponent, 'type' | 'custom_id'> = {};

  const output = {
    ...constructComponent('ColorPicker', ({ stack, context }) => {
      if (stack.at(-1) !== 'Label') {
        throw new Error('Color pickers must be inside a label.');
      }

      const custom_id = context.id ? `${context.id}-${id}` : id;
      validateText(custom_id, 'Color picker custom ID', 100);
      return { ...fields, custom_id };
    }),

    id: (value: number) => {
      fields.id = componentId(value);
      return output;
    },

    required: (condition = true) => {
      fields.required = condition;
      return output;
    },

    default: (color: number | string | undefined) => {
      fields.default = color === undefined ? undefined : rgb(color);
      return output;
    },
  };

  return output;
}
