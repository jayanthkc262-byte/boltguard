#pragma once
#include <stdint.h>
#include "Trace.h"
struct Reading {
  uint32_t seq,uptime,ms,n,lo,adc,hi,edges;
};
class Window {
  uint32_t start=0,last=0,edge=0,total=0,n=0,lo=4095,hi=0,edges=0,seq=0;
  bool running=false,previous=false,hasEdge=false;
 public:
  Trace trace;
  void begin(uint32_t now,bool level) {
    trace.begin(level);
    start=now; last=now-10; n=total=hi=edges=0; lo=4095;
    previous=level; running=true; hasEdge=false;
  }
  bool waiting()const{return !running;}
  bool resting(uint32_t now)const{return !running && now-last<2000;}
  bool due(uint32_t now)const{
    return running && now-start<5000 && now-last>=10;
  }
  bool tick(uint32_t now,uint16_t adc,bool level,Reading &r) {
    // Unsigned elapsed time, including when millis() rolls over.
    if(!running){
      if(now-last<2000)return false;
      begin(now,level);
    }
    if(now-start>=5000){
      r={++seq,now,now-start,n,n?lo:0,n?total/n:0,hi,edges};
      trace.seal(r.seq,r.uptime,r.n);
      running=false; last=now;
      return true;
    }
    if(!due(now))return false;
    last=now;
    if(adc<lo)lo=adc;
    if(adc>hi)hi=adc;
    trace.append(n,now-start,level,adc);
    n++;total+=adc;
    if(previous!=level && (!hasEdge || now-edge>=100)){
      edge=now;hasEdge=true;edges++;
    }
    previous=level;
    return false;
  }
};
