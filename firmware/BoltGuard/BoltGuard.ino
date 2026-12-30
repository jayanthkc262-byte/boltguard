#include <Arduino.h>
#include <Arduino_RouterBridge.h>
#include "Window.h"
#ifndef BG_OLED
#define BG_OLED 0
#endif
#if BG_OLED
#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 oled(128,64,&Wire,-1);
bool displayReady=false;
#endif

Window sensor;
Reading frame;
String latest;
String readWindow(){return latest;}
String readTrace(int block){
  char buf[220];
  if(!sensor.trace.pack(block,buf))return String("");
  return String(buf);
}
void setup(){
  pinMode(2,INPUT);
  analogReadResolution(12);
  Bridge.begin();
  Bridge.provide_safe("boltguard_window",readWindow);
  Bridge.provide_safe("boltguard_trace",readTrace);
  Serial.begin(9600);
#if BG_OLED
  Wire.begin();
  Wire.beginTransmission(0x3c);
  displayReady=(Wire.endTransmission()==0 && oled.begin(SSD1306_SWITCHCAPVCC,0x3c,false,false));
#endif
  sensor.begin(millis(),digitalRead(2));
}
void loop(){
  uint32_t now=millis();
  if(sensor.resting(now))return;
  if(!sensor.waiting()&&!sensor.due(now)){
    // tick also closes expired windows. Non-due samples are ignored.
    if(!sensor.tick(now,0,false,frame))return;
  }else if(!sensor.tick(now,analogRead(A0),digitalRead(2),frame))return;

  const char *quality=frame.n<450 || frame.ms>5500 ? "sparse":
    frame.lo==frame.hi || frame.adc<4 || frame.adc>4091 ? "check":"ok";
  char buf[220];
  snprintf(buf,sizeof(buf),"{\"v\":1,\"seq\":%lu,\"uptime\":%lu,\"ms\":%lu,\"n\":%lu,\"lo\":%lu,\"adc\":%lu,\"hi\":%lu,\"edges\":%lu,\"quality\":\"%s\"}",
    (unsigned long)frame.seq,(unsigned long)frame.uptime,(unsigned long)frame.ms,
    (unsigned long)frame.n,(unsigned long)frame.lo,(unsigned long)frame.adc,
    (unsigned long)frame.hi,(unsigned long)frame.edges,quality);
  latest=buf;
  Serial.println(latest);
#if BG_OLED
  if(displayReady){
    oled.clearDisplay();oled.setTextSize(1);oled.setTextColor(SSD1306_WHITE);oled.setCursor(0,0);
    oled.println("BoltGuard AI");
    oled.print("Mean ADC ");oled.println(frame.adc);
    oled.print("Edges ");oled.println(frame.edges);
    oled.print("Samples ");oled.println(frame.n);
    oled.print("Quality ");oled.println(quality);
    oled.display();
  }
#endif
}
