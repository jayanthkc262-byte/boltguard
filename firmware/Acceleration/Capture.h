#pragma once
#include <stdint.h>

// Bus exposes read(register, buffer, count) and write(register, value).
// Read a short burst into RAM first so serial backpressure cannot disturb sampling.
struct Capture {
  static constexpr int count = 128;
  int16_t data[count][3]{};
  template<class Bus, class Clock>
  bool acquire(Bus& bus, Clock& clock) {
    uint8_t id = 0;
    if (!bus.read(0,&id,1) || id!=0xe5) return false;
    // Standby, reset FIFO, 100 Hz, full resolution +/-2g, FIFO mode, measure.
    if (!bus.write(0x2d,0) || !bus.write(0x38,0) || !bus.write(0x2c,0x0a)
        || !bus.write(0x31,0x08) || !bus.write(0x38,0x40) || !bus.write(0x2d,8)) return false;
    int n=0;
    const uint32_t start=clock.now();
    while (n<count && uint32_t(clock.now()-start)<2500) {
      uint8_t level=0, bytes[6];
      if (!bus.read(0x39,&level,1)) break;
      level &= 0x3f;
      if (level>=32) break;  // A full FIFO may have lost observations.
      if (level) {
        if (!bus.read(0x32, bytes, 6)) break;
        for (int j=0;j<3;j++) {
          const int16_t value=int16_t(uint16_t(bytes[2*j]) | (uint16_t(bytes[2*j+1])<<8));
          if (value<=-512 || value>=511) {bus.write(0x2d,0);return false;}
          data[n][j]=value;
        }
        ++n;
      }
      clock.wait();
    }
    return bus.write(0x2d,0) && n==count;
  }
};
