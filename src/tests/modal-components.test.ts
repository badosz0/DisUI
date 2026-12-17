/** biome-ignore-all lint/style/noNonNullAssertion: Test narrowing */
import { ComponentType, InteractionResponseType, TextInputStyle } from 'discord-api-types/v10';
import { describe, expect, it } from 'vitest';
import { checkbox, checkboxGroup, colorPicker, fragment, input, label, radioGroup, select, text } from '../components';
import { resolveDisUIModal } from '../core';
import { render } from '../internal';

describe('modal components', () => {
  it('resolves labeled color pickers into a modal response with RGB defaults', () => {
    const response = resolveDisUIModal(
      'team_setup',
      'Team setup',
      null,
      fragment(
        text('Choose your team colors'),
        label('Accent', fragment(colorPicker('accent').id(2).required().default('#5865F2'))).id(1),
        label('Banner', colorPicker('banner').required(false)).description('Optional'),
      ),
    );
    expect(response).toEqual({
      type: InteractionResponseType.Modal,
      data: {
        custom_id: 'team_setup',
        title: 'Team setup',
        components: [
          { type: ComponentType.TextDisplay, content: 'Choose your team colors' },
          {
            type: ComponentType.Label,
            id: 1,
            label: 'Accent',
            component: {
              type: ComponentType.ColorPicker,
              id: 2,
              custom_id: 'accent',
              required: true,
              default: 0x5865f2,
            },
          },
          {
            type: ComponentType.Label,
            label: 'Banner',
            description: 'Optional',
            component: { type: ComponentType.ColorPicker, custom_id: 'banner', required: false },
          },
        ],
      },
    });
  });

  it('preserves RGB boundaries, expands shorthand hex and allows clearing a default', () => {
    const picker = colorPicker('accent');
    const field = label('Accent', picker);
    for (const color of [0, 0xffffff]) {
      expect(render(label('Accent', picker.default(color)))[0]).toHaveProperty('component.default', color);
    }
    picker.default('#abc');
    expect(render([field], [], { id: 'team' })[0]).toMatchObject({
      component: { custom_id: 'team-accent', default: 0xaabbcc },
    });
    picker.default(undefined);
    expect(JSON.stringify(render(field))).not.toContain('default');
  });

  it('rejects invalid colors and misplaced or unidentified pickers', () => {
    for (const color of [-1, 0x1000000, 1.5, Number.NaN, '#1234', '#zzzzzz', '#ffffffff']) {
      expect(() => colorPicker('accent').default(color)).toThrow('RGB');
    }
    expect(() => render(colorPicker('unlabeled'))).toThrow('inside a label');
    expect(() => render(label('Accent', colorPicker('')))).toThrow('custom ID');
    expect(() => render(label('Colors', fragment(colorPicker('a'), colorPicker('b'))))).toThrow('exactly one');
    expect(() => colorPicker('accent').id(-1)).toThrow('32-bit');
  });

  it('checks modal metadata and the number of rendered components', () => {
    const field = label('Color', colorPicker('color'));
    expect(() => resolveDisUIModal('', 'Palette', field)).toThrow('custom ID');
    expect(() => resolveDisUIModal('id', 'a'.repeat(46), field)).toThrow('title');
    expect(() => resolveDisUIModal('id', 'Palette', fragment(null))).toThrow('1–5 components');
    expect(() => resolveDisUIModal('id', 'Palette', ...Array(6).fill(field))).toThrow('1–5 components');
  });

  it('renders labels around raw label child components', () => {
    const resolved = render(
      label(
        'Choose your class',
        radioGroup('class')
          .addOption('Warrior', 'warrior', false, { description: 'Strong and brave' })
          .addOption('Rogue', 'rogue')
          .addOption('Wizard', 'wizard')
          .default('wizard')
          .required(false),
      ).description('Pick exactly one class.'),
    );

    expect(resolved).toMatchObject([
      {
        type: ComponentType.Label,
        label: 'Choose your class',
        description: 'Pick exactly one class.',
        component: {
          type: ComponentType.RadioGroup,
          custom_id: 'class',
          required: false,
          options: [
            { label: 'Warrior', value: 'warrior', description: 'Strong and brave', default: false },
            { label: 'Rogue', value: 'rogue', default: false },
            { label: 'Wizard', value: 'wizard', default: true },
          ],
        },
      },
    ]);
  });

  it('renders checkbox groups with selection bounds and defaults', () => {
    const resolved = render(
      label(
        'Which days are you free?',
        checkboxGroup('days')
          .addOption('Monday', 'mon')
          .addOption('Tuesday', 'tue', true)
          .addOption('Wednesday', 'wed')
          .default('mon', 'wed')
          .min(0)
          .max(2)
          .required(false),
      ),
    );

    expect(resolved).toMatchObject([
      {
        type: ComponentType.Label,
        component: {
          type: ComponentType.CheckboxGroup,
          custom_id: 'days',
          min_values: 0,
          max_values: 2,
          required: false,
          options: [
            { label: 'Monday', value: 'mon', default: true },
            { label: 'Tuesday', value: 'tue', default: false },
            { label: 'Wednesday', value: 'wed', default: true },
          ],
        },
      },
    ]);
  });

  it('renders standalone checkboxes and does not row-wrap selects inside labels', () => {
    const [checkboxLabel, selectLabel] = render(
      label('Do you agree?', checkbox('agree').default()),
      label('Pick a size', select('size').addOption('Medium', 'm', true)),
    );

    expect(checkboxLabel).toMatchObject({
      type: ComponentType.Label,
      component: {
        type: ComponentType.Checkbox,
        custom_id: 'agree',
        default: true,
      },
    });
    expect(selectLabel).toMatchObject({
      type: ComponentType.Label,
      component: {
        type: ComponentType.StringSelect,
        custom_id: 'size',
      },
    });
    expect((selectLabel as unknown as { component: { components?: unknown[] } }).component.components).toBeUndefined();
  });

  it('renders text inputs as label children', () => {
    const resolved = render(
      label(
        'Tell us more',
        input('bio')
          .style('paragraph')
          .placeholder('Write a short bio')
          .value('Existing text')
          .min(10)
          .max(400)
          .required(false),
      ).description('This is shown above the input.'),
    );

    expect(resolved).toMatchObject([
      {
        type: ComponentType.Label,
        label: 'Tell us more',
        description: 'This is shown above the input.',
        component: {
          type: ComponentType.TextInput,
          custom_id: 'bio',
          style: TextInputStyle.Paragraph,
          placeholder: 'Write a short bio',
          value: 'Existing text',
          min_length: 10,
          max_length: 400,
          required: false,
        },
      },
    ]);
  });
});
