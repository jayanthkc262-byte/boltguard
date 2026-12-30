// Optional standalone bench sketch. Send c over the monitor for one CSV block.
// Timestamps use the ADXL345 nominal sample period, not the MCU read time.
#include <Arduino.h>
#include <Wire.h>
#include "Capture.h"
struct I2CBus {
  const uint8_t addr=0x53;
  bool write(uint8_t reg,uint8_t value) {
    Wire.beginTransmission(addr);
    Wire.write(reg); Wire.write(value);
    return Wire.endTransmission()==0;
  }
  bool read(uint8_t reg,uint8_t* dst,uint8_t n) {
    Wire.beginTransmission(addr);
    Wire.write(reg);
    if (Wire.endTransmission(false)!=0 || Wire.requestFrom(addr,n)!=n) return false;
    while (n--) *dst++=uint8_t(Wire.read());
    return true;
  }
};
struct SampleClock {
  uint32_t now() {return millis();}
  void wait() {delay(1);}
};
I2CBus bus;
SampleClock ticks;
Capture block;
void setup() {
  Serial.begin(115200);
  Wire.begin();
}
void loop() {
  if (!Serial.available() || Serial.read()!='c') {delay(5);return;}
  if (!block.acquire(bus,ticks)) {
    Serial.println("Capture rejected. Check identity, bus, FIFO, timing and clipping.");
    return;
  }
  Serial.println("time_ms,x_g,y_g,z_g");
  for (int i=0;i<Capture::count;i++) {
    Serial.print(i*10);
    for (int k=0;k<3;k++) {
      Serial.print(',');
      Serial.print(block.data[i][k]*0.0039f,6);
    }
    Serial.println();
  }
}
