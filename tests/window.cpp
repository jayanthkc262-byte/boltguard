#include <initializer_list>
#include "../firmware/BoltGuard/Window.h"
#include <cassert>
int main(){
 for(uint32_t t:{0u,4294967000u}){
  Window w;Reading r{};
  w.begin(t,false);
  for(unsigned i=0;i<5000;i++){
   bool level=(i>=20&&i<60)||(i>=100&&i<120);
   assert(!w.tick(t+i,i<2500?100:300,level,r));
  }
  assert(w.tick(t+5000,0,0,r));
  assert(r.seq==1&&r.ms==5000&&r.n==500&&r.adc==200&&r.lo==100&&r.hi==300&&r.edges==2);
  assert(w.resting(t+6999)&&!w.resting(t+7000));
  assert(!w.tick(t+7000,200,true,r));
  assert(w.tick(t+12000,0,0,r)&&r.n==1&&r.seq==2&&r.edges==0);
  w.begin(t,false);
  assert(w.tick(t+5000,0,false,r)&&!r.n&&!r.adc&&!r.lo);
 }
}
