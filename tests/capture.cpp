#include <cassert>
#include "../firmware/Acceleration/Capture.h"
struct Sim {
  uint32_t t=0xfffffffe;
  uint8_t id=0xe5,level=1;
  bool clip=false,standby=false;
  uint32_t now(){return t;}
  void wait(){++t;}
  bool write(uint8_t r,uint8_t v){if(r==0x2d)standby=v==0;return true;}
  bool read(uint8_t r,uint8_t* d,uint8_t n){
    if(r==0)*d=id;
    else if(r==0x39)*d=level;
    else{assert(n==6 && r==0x32);d[0]=0xff;d[1]=0xff;d[2]=0;d[3]=0;d[4]=clip?255:0;d[5]=1;}
    return true;
  }
};
int main(){
  Capture capture;
  Sim sensor;
  assert(capture.acquire(sensor,sensor)&&sensor.standby);
  for(auto& xyz:capture.data)assert(xyz[0]==-1 && xyz[1]==0 && xyz[2]==256);
  sensor.id=0;assert(!capture.acquire(sensor,sensor));
  sensor.id=0xe5;sensor.level=32;assert(!capture.acquire(sensor,sensor));
  sensor.level=0;assert(!capture.acquire(sensor,sensor)&&sensor.standby);
  sensor.level=1;sensor.clip=true;assert(!capture.acquire(sensor,sensor)&&sensor.standby);
}
