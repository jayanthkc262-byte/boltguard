#include <cassert>
#include <cstdio>
#include "../firmware/BoltGuard/Window.h"
int main(){
 Window sensor;
 Reading result{};
 const uint32_t start=4294966100u;
 sensor.begin(start,false);
 char buffer[220];
 assert(!sensor.trace.pack(0,buffer));
 for(unsigned i=0;i<5000;i++){
  const bool level=(i>=20&&i<60)||(i>=100&&i<120);
  assert(!sensor.tick(start+i,i<2500?1800:2200,level,result));
 }
 assert(sensor.tick(start+5000,0,false,result));
 assert(result.adc==2000&&result.edges==2&&result.n==500);
 assert(!sensor.tick(start+7000,500,true,result));
 assert(!sensor.trace.pack(-1,buffer)&&!sensor.trace.pack(20,buffer));
 for(int i=0;i<20;i++){
   assert(sensor.trace.pack(i,buffer));puts(buffer);
 }
}
