import {
  AllowedMentionsTypes,
  type APIInteractionResponseCallbackData,
  type APIMessageTopLevelComponent,
  type APIModalInteractionResponse,
  type APIModalInteractionResponseCallbackComponent,
  InteractionResponseType,
  MessageFlags,
} from 'discord-api-types/v10';
import type { WithFragments } from '../components/fragment';
import type { LabelComponent } from '../components/label';
import type { TextComponent } from '../components/text';
import type { DisUIAllowedMentionType } from '../components/ui';
import { render, validateText } from '../internal';
import { walkComponents } from '../util';
import { type MultipartFile, resolveMultipartFiles } from '../util/multipart';
import { type DisUIComponent, DisUIComponentType, DisUISymbol } from './constants';

export type ResolvedDisUI = {
  data: APIInteractionResponseCallbackData;
  files: MultipartFile[];
};

export function resolveDisUI(component: DisUIComponent): ResolvedDisUI {
  const rendered =
    component[DisUISymbol].type === DisUIComponentType.UI
      ? component[DisUISymbol].render({ stack: [], context: {} })
      : undefined;

  let flags = MessageFlags.IsComponentsV2;
  let allowedMentions: AllowedMentionsTypes[] = [AllowedMentionsTypes.User];

  if (rendered?.ephemeral) {
    flags |= MessageFlags.Ephemeral;
  }

  if (rendered?.mentions) {
    allowedMentions = [];

    for (const mention of rendered.mentions as DisUIAllowedMentionType[]) {
      allowedMentions.push(
        {
          users: AllowedMentionsTypes.User,
          roles: AllowedMentionsTypes.Role,
          everyone: AllowedMentionsTypes.Everyone,
        }[mention],
      );
    }
  }

  const components = (rendered?.components ?? render(component)) as APIMessageTopLevelComponent[];
  let count = 0;
  walkComponents(components, () => {
    if (++count > 40) {
      throw new Error('Discord messages are limited to 40 components, including nested components.');
    }
  });

  const files = resolveMultipartFiles(components);

  return {
    data: {
      components,
      flags,
      attachments: [],
      allowed_mentions: {
        parse: allowedMentions,
      },
    },
    files,
  };
}

/** Resolve labels and text displays into a modal interaction response. */
export function resolveDisUIModal(
  customId: string,
  title: string,
  ...components: (WithFragments<LabelComponent | TextComponent> | null)[]
): APIModalInteractionResponse {
  validateText(customId, 'Modal custom ID', 100);
  validateText(title, 'Modal title', 45);
  const children = render(components) as APIModalInteractionResponseCallbackComponent[];
  if (children.length < 1 || children.length > 5) {
    throw new Error('A modal requires 1–5 components.');
  }
  if (children.some((child) => child.type !== DisUIComponentType.Label && child.type !== DisUIComponentType.Text)) {
    throw new Error('Modal components must be labels or text displays.');
  }
  return {
    type: InteractionResponseType.Modal,
    data: { custom_id: customId, title, components: children },
  };
}

export * from './constants';
export * from './embed';
