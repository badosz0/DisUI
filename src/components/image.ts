import { ThumbnailSize } from 'discord-api-types/v10';
import { DisUIComponentType } from '../core/constants';
import { type ComponentBase, constructComponent } from '../internal';
import type { MultipartFile } from '../util/multipart';

const sizes = {
  'large-responsive': ThumbnailSize.LargeResponsive,
  large: ThumbnailSize.Large,
  'medium-responsive': ThumbnailSize.MediumResponsive,
  medium: ThumbnailSize.Medium,
  small: ThumbnailSize.Small,
} as const;

export type ImageSize = keyof typeof sizes | ThumbnailSize;

export interface ImageComponent
  extends ComponentBase<
    'Thumbnail',
    {
      type: number | undefined;
      media: { url: string | MultipartFile };
      description: string | undefined;
      spoiler: boolean | undefined;
      size?: ThumbnailSize;
    }
  > {
  alt: (alt: string) => this;
  spoiler: (condition?: boolean) => this;
  size: (size: ImageSize | undefined) => this;
}

export function image(url: string | MultipartFile | { url: string | MultipartFile }): ImageComponent {
  let altVar: string | undefined;
  let spoilerVar: boolean | undefined;
  let sizeVar: ThumbnailSize | undefined;

  const output = {
    ...constructComponent('Thumbnail', ({ stack }) => {
      const inGallery = stack.at(-1) === 'MediaGallery';
      return {
        type: inGallery ? undefined : DisUIComponentType.Thumbnail,
        ...(!inGallery && sizeVar !== undefined && { size: sizeVar }),
        media: {
          url: typeof url === 'object' && 'url' in url ? url.url : url,
        },
        description: altVar,
        spoiler: spoilerVar,
      };
    }),

    alt: (alt: string) => {
      altVar = alt;

      return output;
    },

    spoiler: (condition = true) => {
      spoilerVar = condition;

      return output;
    },

    size: (size: ImageSize | undefined) => {
      const value = typeof size === 'string' ? sizes[size] : size;
      if (size !== undefined && (value === undefined || !Object.values(sizes).includes(value))) {
        throw new Error('Invalid thumbnail size.');
      }
      sizeVar = value;
      return output;
    },
  };

  return output;
}
