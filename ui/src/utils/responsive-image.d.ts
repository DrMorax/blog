export interface ResponsiveImageResult {
  src: string;
  width: number;
  height: number;
  avifSrcSet: string;
  webpSrcSet: string;
  fallbackSrc: string;
}

export function getResponsiveImage(
  publicUrl: string,
  options?: { widths?: number[] },
): Promise<ResponsiveImageResult | null>;

export function publicImagesIntegration(): import("astro").AstroIntegration;
export function transformHtmlImages(
  html: string,
  options?: { widths?: number[]; sizes?: string },
): Promise<string>;
