#import <CoreGraphics/CoreGraphics.h>
#import <CoreMedia/CoreMedia.h>
#import <CoreMediaIO/CMIOHardware.h>
#import <CoreVideo/CoreVideo.h>
#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
#import <unistd.h>
static NSData *props(UInt32 obj, UInt32 sel) {
  CMIOObjectPropertyAddress p = {sel, kCMIOObjectPropertyScopeGlobal,
                                 kCMIOObjectPropertyElementMain};
  UInt32 n = 0;
  if (CMIOObjectGetPropertyDataSize(obj, &p, 0, NULL, &n) || !n)
    return nil;
  NSMutableData *d = [NSMutableData dataWithLength:n];
  return CMIOObjectGetPropertyData(obj, &p, 0, NULL, n, &n, d.mutableBytes)
             ? nil
             : d;
}
static UInt32 val(UInt32 obj, UInt32 sel) {
  UInt32 v = UINT32_MAX;
  NSData *d = props(obj, sel);
  if (d.length == 4)
    [d getBytes:&v length:4];
  return v;
}
static NSString *str(UInt32 obj, UInt32 sel) {
  CFStringRef s = NULL;
  NSData *d = props(obj, sel);
  if (d.length == sizeof s)
    [d getBytes:&s length:sizeof s];
  return CFBridgingRelease(s);
}
typedef struct {
  UInt32 dev, sink, src;
} Device;
static Device discover(void) {
  Device out = {0};
  NSData *devs = props(kCMIOObjectSystemObject, kCMIOHardwarePropertyDevices);
  for (int i = 0; i < devs.length / 4; i++) {
    UInt32 dev = ((UInt32 *)devs.bytes)[i];
    if (![str(dev, kCMIOObjectPropertyName)
            isEqualToString:@"OBS Virtual Camera"])
      continue;
    out.dev = dev;
    NSData *streams = props(dev, kCMIODevicePropertyStreams);
    for (int j = 0; j < streams.length / 4; j++) {
      UInt32 s = ((UInt32 *)streams.bytes)[j];
      UInt32 dir = val(s, kCMIOStreamPropertyDirection);
      if (dir == 0)
        out.sink = s;
      if (dir == 1)
        out.src = s;
    }
  }
  return out;
}
