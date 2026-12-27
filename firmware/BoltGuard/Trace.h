#pragma once
#include <stdint.h>
#include <stdio.h>
// Two buffers keep the last complete trace stable while sampling the next.
// Each entry holds elapsed milliseconds, D2 and a twelve-bit A0 reading.
class Trace {
  uint16_t td[2][500]{}, adc[2][500]{};
  bool initial[2]{};
  unsigned active=0, length=0;
  uint32_t seq=0,uptime=0;
 public:
  void begin(bool v){initial[active]=v;}
  void append(unsigned i,uint32_t t,bool level,uint16_t a){
    if(i<500){td[active][i]=uint16_t(t*2+(level?1:0));adc[active][i]=a;}
  }
  void seal(uint32_t number,uint32_t end,unsigned n){
    active^=1;seq=number;uptime=end;length=n;
  }
  // At most 25 samples per chunk. Header tags detect stale or mixed chunks.
  bool pack(int block,char (&out)[220]) const{
    out[0]=0;
    if(block<0||block>=20||unsigned(block)*25>=length||length>500)return false;
    const unsigned b=1-active;
    int k=snprintf(out,sizeof out,"%lu:%lu:%d:%d:",(unsigned long)seq,(unsigned long)uptime,block,initial[b]?1:0);
    for(unsigned i=unsigned(block)*25;i<length&&i<unsigned(block+1)*25;i++){
      if(adc[b][i]>4095)return false;
      k+=snprintf(out+k,sizeof out-k,"%04x%03x",unsigned(td[b][i]),unsigned(adc[b][i]));
    }
    return true;
  }
};
