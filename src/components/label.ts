import type { APIComponentInLabel } from 'discord-api-types/v10';
import { type ComponentBase, componentId, constructComponent, render } from '../internal';
import type { ChannelSelectComponent } from './channel-select';
import type { CheckboxComponent } from './checkbox';
import type { CheckboxGroupComponent } from './checkbox-group';
import type { ColorPickerComponent } from './color-picker';
import type { SingleWithFragments } from './fragment';
import type { InputComponent } from './input';
import type { MentionableSelectComponent } from './mentionable-select';
import type { RadioGroupComponent } from './radio-group';
import type { RoleSelectComponent } from './role-select';
import type { SelectComponent } from './select';
import type { UserSelectComponent } from './user-select';

export type LabelChildComponentBase =
  | SelectComponent
  | UserSelectComponent
  | RoleSelectComponent
  | MentionableSelectComponent
  | ChannelSelectComponent
  | InputComponent
  | RadioGroupComponent
  | CheckboxGroupComponent
  | CheckboxComponent
  | ColorPickerComponent;

export type LabelChildComponent = SingleWithFragments<LabelChildComponentBase>;

export interface LabelComponent
  extends ComponentBase<
    'Label',
    {
      id?: number;
      label: string;
      description: string | undefined;
      component: APIComponentInLabel;
    }
  > {
  id: (id: number) => this;
  description: (description: string | undefined) => this;
}

export function label(labelText: string, component: LabelChildComponent): LabelComponent {
  let idVar: number | undefined;
  let descriptionVar: string | undefined;

  const output = {
    ...constructComponent('Label', ({ stack, context }) => {
      const inputs = render([component], [...stack, 'Label'], context);
      if (inputs.length !== 1) {
        throw new Error('A label requires exactly one input component.');
      }
      return {
        id: idVar,
        label: labelText,
        description: descriptionVar,
        component: inputs[0] as APIComponentInLabel,
      };
    }),

    id: (id: number) => {
      idVar = componentId(id);
      return output;
    },

    description: (description: string | undefined) => {
      descriptionVar = description;

      return output;
    },
  };

  return output;
}
