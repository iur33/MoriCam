// Packaging tool. Derive Direct's JPEG loop from the same 8 x 6 transparent
// sprite sheets as the browser source. No screen or camera input is used.
#import <CoreGraphics/CoreGraphics.h>
#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
#import <math.h>

static BOOL render(CGImageRef sheet, int index, NSURL *path) {
  const size_t tile = 384;
  CGRect rect = CGRectMake(index % 8 * tile, index / 8 * tile, tile, tile);
  CGImageRef animal = CGImageCreateWithImageInRect(sheet, rect);
  if (!animal)
    return NO;
  CGColorSpaceRef rgb = CGColorSpaceCreateDeviceRGB();
  CGContextRef c = CGBitmapContextCreate(
      NULL, 1280, 720, 8, 0, rgb, (CGBitmapInfo)kCGImageAlphaNoneSkipLast);
  CGFloat colors[] = {0.714, 0.859, 0.804, 1, 0.965, 0.937, 0.749, 1};
  CGGradientRef g = CGGradientCreateWithColorComponents(rgb, colors, NULL, 2);
  CGColorSpaceRelease(rgb);
  if (!c || !g) {
    if (c)
      CGContextRelease(c);
    if (g)
      CGGradientRelease(g);
    CGImageRelease(animal);
    return NO;
  }
  CGContextDrawLinearGradient(c, g, CGPointMake(100, 720), CGPointMake(960, 0),
                              kCGGradientDrawsBeforeStartLocation |
                                  kCGGradientDrawsAfterEndLocation);
  CGGradientRelease(g);
  CGContextSetRGBFillColor(c, 1, 1, 0.92, 0.31);
  CGContextFillEllipseInRect(c, CGRectMake(329, 34, 622, 622));
  double y = 354 - 7 * sin(4 * M_PI * index / 48);
  CGContextSetInterpolationQuality(c, kCGInterpolationHigh);
  CGContextDrawImage(c, CGRectMake(279, y - 361, 722, 722), animal);
  CGImageRelease(animal);
  CGImageRef image = CGBitmapContextCreateImage(c);
  CGContextRelease(c);
  if (!image)
    return NO;
  CGImageDestinationRef dst = CGImageDestinationCreateWithURL(
      (__bridge CFURLRef)path, CFSTR("public.jpeg"), 1, NULL);
  if (!dst) {
    CGImageRelease(image);
    return NO;
  }
  CGImageDestinationAddImage(dst, image, NULL);
  CGImageRelease(image);
  BOOL ok = CGImageDestinationFinalize(dst);
  CFRelease(dst);
  return ok;
}

int main(int argc, char **argv) {
  @autoreleasepool {
    if (argc != 3)
      return 1;
    NSURL *input = [NSURL fileURLWithPath:@(argv[1])];
    NSURL *out = [NSURL fileURLWithPath:@(argv[2])];
    for (int p = 0; p < 4; p++) {
      NSURL *url = [input
          URLByAppendingPathComponent:[NSString
                                          stringWithFormat:@"%d.webp", p]];
      CGImageSourceRef src =
          CGImageSourceCreateWithURL((__bridge CFURLRef)url, NULL);
      if (!src)
        return 2;
      CGImageRef sheet = CGImageSourceCreateImageAtIndex(
          src, 0,
          (__bridge CFDictionaryRef)
              @{(id)kCGImageSourceShouldCacheImmediately : @YES});
      CFRelease(src);
      if (!sheet || CGImageGetWidth(sheet) != 3072 ||
          CGImageGetHeight(sheet) != 2304)
        return 3;
      for (int i = 0; i < 48; i++) {
        @autoreleasepool {
          NSString *name = [NSString stringWithFormat:@"%d-%02d.jpg", p, i];
          if (!render(sheet, i, [out URLByAppendingPathComponent:name]))
            return 4;
        }
      }
      CGImageRelease(sheet);
    }
  }
  return 0;
}
