#import "device.h"
#import <arpa/inet.h>
#import <mach/mach_time.h>
#import <signal.h>
static void altered(CMIOStreamID s, void *t, void *r) {}
static volatile sig_atomic_t done = 0;
static void quit(int signo) { done = 1; }
static CMSampleBufferRef convert(NSData *jpg) {
  CGImageSourceRef src =
      CGImageSourceCreateWithData((__bridge CFDataRef)jpg, NULL);
  if (!src)
    return NULL;
  CGImageRef img = CGImageSourceCreateImageAtIndex(src, 0, NULL);
  CFRelease(src);
  if (!img)
    return NULL;
  int w = (int)CGImageGetWidth(img), h = (int)CGImageGetHeight(img);
  CVPixelBufferRef pix = NULL;
  CMSampleBufferRef sb = NULL;
  if (w == 1280 && h == 720 &&
      !CVPixelBufferCreate(
          NULL, w, h, kCVPixelFormatType_32BGRA,
          (__bridge CFDictionaryRef)
              @{(id)kCVPixelBufferIOSurfacePropertiesKey : @{}},
          &pix)) {
    if (CVPixelBufferLockBaseAddress(pix, 0) != kCVReturnSuccess) {
      CVPixelBufferRelease(pix);
      CGImageRelease(img);
      return NULL;
    }
    CGColorSpaceRef cs = CGColorSpaceCreateDeviceRGB();
    CGContextRef c = CGBitmapContextCreate(
        CVPixelBufferGetBaseAddress(pix), w, h, 8,
        CVPixelBufferGetBytesPerRow(pix), cs,
        kCGBitmapByteOrder32Little |
            (CGBitmapInfo)kCGImageAlphaPremultipliedFirst);
    if (c) {
      CGContextDrawImage(c, CGRectMake(0, 0, w, h), img);
      CGContextRelease(c);
    }
    CGColorSpaceRelease(cs);
    CVPixelBufferUnlockBaseAddress(pix, 0);
    CMVideoFormatDescriptionRef fmt = NULL;
    if (c && !CMVideoFormatDescriptionCreateForImageBuffer(NULL, pix, &fmt)) {
      CMSampleTimingInfo t = {CMTimeMake(1, 24),
                              CMClockGetTime(CMClockGetHostTimeClock()),
                              kCMTimeInvalid};
      CMSampleBufferCreateReadyWithImageBuffer(NULL, pix, fmt, &t, &sb);
      CFRelease(fmt);
    }
    CVPixelBufferRelease(pix);
  }
  CGImageRelease(img);
  return sb;
}
static OSStatus start(Device d, UInt32 id, CMSimpleQueueRef *q) {
  OSStatus s = CMIOStreamCopyBufferQueue(id, altered, NULL, q);
  if (!s && *q)
    s = CMIODeviceStartStream(d.dev, id);
  return s;
}
int main(void) {
  @autoreleasepool {
    signal(SIGINT, quit);
    signal(SIGTERM, quit);
    Device d = discover();
    if (!d.dev || !d.sink)
      return 2;
    CMSimpleQueueRef q = NULL;
    if (start(d, d.sink, &q) || !q)
      return 3;
    puts("READY");
    fflush(stdout);
    while (!done) {
      @autoreleasepool {
        uint32_t n;
        if (fread(&n, 4, 1, stdin) != 1)
          break;
        n = ntohl(n);
        if (n < 4 || n > 3000000)
          break;
        NSMutableData *jpeg = [NSMutableData dataWithLength:n];
        if (fread(jpeg.mutableBytes, 1, n, stdin) != n)
          break;
        if (CMSimpleQueueGetCount(q) >= CMSimpleQueueGetCapacity(q))
          continue;
        CMSampleBufferRef sb = convert(jpeg);
        if (!sb)
          break;
        // Ownership passes to the camera extension only on successful enqueue.
        if (CMSimpleQueueEnqueue(q, sb))
          CFRelease(sb);
      }
    }
    CMIODeviceStopStream(d.dev, d.sink);
    CFRelease(q);
    return 0;
  }
}
