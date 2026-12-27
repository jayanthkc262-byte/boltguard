const zones={
 IN:'India|Asia/Kolkata',GB:'UK|Europe/London',DK:'Denmark|Europe/Copenhagen',PT:'Portugal|Europe/Lisbon',
 BR:'Brazil|America/Sao_Paulo',TR:'Türkiye|Europe/Istanbul',HK:'China|Asia/Hong_Kong',CN:'China|Asia/Shanghai',RU:'Russia|Asia/Vladivostok',
 TH:'Thailand|Asia/Bangkok',BD:'Bangladesh|Asia/Dhaka',MY:'Malaysia|Asia/Kuala_Lumpur',CA:'USA|America/Los_Angeles',
 US:'USA|America/New_York',NS:'Canada|America/Halifax',QC:'Canada|America/Toronto',LA:'USA|America/Chicago',
 SG:'Singapore|Asia/Singapore',AU:'Australia|Australia/Brisbane',ZA:'South Africa|Africa/Johannesburg',CO:'USA|America/Denver',
 NL:'Netherlands|Europe/Amsterdam',HU:'Hungary|Europe/Budapest',CZ:'Czechia|Europe/Prague',IT:'Italy|Europe/Rome',
 BA:'Bosnia and Herzegovina|Europe/Sarajevo',IE:'Ireland|Europe/Dublin',JP:'Japan|Asia/Tokyo'
}
const profiles={beam:'Girder',rail:'Rail truss',truss:'Truss',stay:'Cable-stayed',arch:'Through arch',under:'Deck arch',spar:'Single pylon',multi:'Multi-span stays',rope:'Hanging footbridge',stone:'Multi-arch',slab:'Slab',suspension:'Suspension',cantilever:'Cantilever',hybrid:'Suspension and stays',box:'Box culvert',walkway:'Footbridge'}
const fields=(shape,kind)=>({shape,type:profiles[shape],kind,load:['small','walk'].includes(kind)?'walk':kind==='rail'?'rail':'road',length:({small:24,walk:60,urban:48,local:24})[kind]||120,color:({stone:0xc5a282,rail:0x95736b,rope:0x1f9892,beam:0xb0bdce,slab:0x967f6c,walkway:0xe3af57,box:0xb1babe,under:0xb65a37})[shape]||0x718dad})
const records=`0|Atal Setu · Mumbai Trans Harbour Link|Mumbai Maharashtra|IN|18.981|72.917|beam
1|Vidyasagar Setu|Kolkata West Bengal|IN|22.557|88.328|stay
2|Godavari Arch Bridge|Rajahmundry Andhra Pradesh|IN|17.008|81.756|arch|rail
3|Pamban Road Bridge|Rameswaram Tamil Nadu|IN|9.282|79.189|beam
4|Mahatma Gandhi Setu|Patna Bihar|IN|25.622|85.207|beam
6|New Yamuna Bridge|Prayagraj Uttar Pradesh|IN|25.425|81.861|stay
7|Third Narmada Bridge|Bharuch Gujarat|IN|21.715|73.039|stay
8|Atal Setu · Mandovi|Panaji Goa|IN|15.503|73.837|stay
9|Saraighat Bridge|Guwahati Assam|IN|26.175|91.672|rail|rail
10|Bhupen Hazarika Setu|Dhola–Sadiya Assam|IN|27.799|95.676|beam
11|Kolia Bhomora Setu|Tezpur Assam|IN|26.599|92.858|beam
12|Chenab Rail Bridge|Reasi Jammu and Kashmir|IN|33.151|74.883|under|rail
13|Anji Khad Bridge|Reasi Jammu and Kashmir|IN|33.081|74.913|spar|rail
14|Nivedita Setu|Kolkata West Bengal|IN|22.652|88.353|multi
15|Naranarayan Setu|Goalpara Assam|IN|26.211|90.558|rail|rail
16|Hebbal Flyover|Bengaluru Karnataka|IN|13.043|77.591|beam|urban
18|JP Setu|Patna Bihar|IN|25.668|85.108|rail|rail
19|Vikramshila Setu|Bhagalpur Bihar|IN|25.278|87.027|beam
20|Vembanad Rail Bridge|Kochi Kerala|IN|10.006|76.258|beam|rail
21|Dibang River Bridge|Arunachal Pradesh|IN|28.115|95.819|beam
24|Netravati Bridge|Mangaluru Karnataka|IN|12.839|74.86|beam
98|KR Puram Bridge|Bengaluru Karnataka|IN|12.995|77.68|stay|urban
93|Nisargadhama Hanging Bridge|Kushalnagar Kodagu Karnataka|IN|12.446|75.937|rope|walk
101|Konanur Hanging Bridge|Hassan Karnataka|IN|12.621667|76.052472|rope|walk
102|Kanive Hanging Bridge|Kodagu Karnataka|IN|12.508361|75.962389|rope|walk
104|Mulubagilu · Malathi crossing|Shivamogga Karnataka|IN|13.66104|75.205199|rope|walk
104b|Nagodi · Reservoir crossing|Nittur Karnataka|IN|13.944085|74.900139|rope|walk
97|Wellesley Bridge|Srirangapatna Karnataka|IN|12.426|76.694|stone|urban
108|Kabini River Bridge|Nanjangud Karnataka|IN|12.14033|76.67558|stone|urban
73|Punalur Suspension Bridge|Kollam Kerala|IN|9.018|76.928|rope|walk
74|Malampuzha Hanging Bridge|Palakkad Kerala|IN|10.830|76.683|rope|walk
90|Lakshman Jhula|Rishikesh Uttarakhand|IN|30.126|78.33|rope|walk
91|Ram Jhula|Rishikesh Uttarakhand|IN|30.1233|78.3145|rope|walk
92|Kanyakumari Glass Bridge|Kanyakumari Tamil Nadu|IN|8.078|77.555|arch|walk
96|Hogenakkal Hanging Bridge|Dharmapuri Tamil Nadu|IN|12.123|77.771|rope|walk
30|Tower Bridge|London|GB|51.506|-.075|suspension
31|Forth Bridge|Queensferry Scotland|GB|56|-3.389|cantilever|rail
32|Øresund Bridge|Copenhagen – Malmö|DK|55.571|12.849|stay
33|Great Belt East Bridge|Korsør|DK|55.342|11.036|suspension
34|Vasco da Gama Bridge|Lisbon|PT|38.762|-9.043|stay
35|Rio–Niterói Bridge|Rio de Janeiro|BR|-22.871|-43.153|beam
36|1915 Çanakkale Bridge|Dardanelles|TR|40.34|26.636|suspension
37|Bosphorus Bridge|Istanbul|TR|41.045|29.034|suspension
39|Tsing Ma Bridge|Hong Kong|HK|22.351|114.074|suspension
40|Hong Kong–Zhuhai–Macao Bridge|Pearl River Delta|HK|22.28|113.78|stay
41|Jiaozhou Bay Bridge|Qingdao|CN|36.17|120.298|beam
42|Hangzhou Bay Bridge|Zhejiang|CN|30.45|121.133|stay
43|Russky Bridge|Vladivostok|RU|43.064|131.908|stay
44|Danyang–Kunshan Grand Bridge|Jiangsu|CN|31.598|120.457|beam|rail
45|Bang Na Expressway|Bangkok|TH|13.657|100.658|beam
46|Padma Bridge|Munshiganj|BD|23.444|90.261|rail|rail
47|Jamuna Bridge|Tangail|BD|24.399|89.778|beam
48|Penang Bridge|Penang|MY|5.354|100.353|stay
49|San Francisco–Oakland Bay Bridge|San Francisco|CA|37.818|-122.347|suspension
50|George Washington Bridge|New York|US|40.852|-73.953|suspension
51|Verrazzano-Narrows Bridge|New York|US|40.606|-74.046|suspension
52|Manhattan Bridge|New York|US|40.707|-73.991|suspension
53|Mackinac Bridge|Michigan|US|45.817|-84.728|suspension
54|Confederation Bridge|Prince Edward Island|NS|46.215|-63.746|beam
55|Québec Bridge|Québec City|QC|46.746|-71.288|cantilever
56|Lake Pontchartrain Causeway|Louisiana|LA|30.2|-90.123|beam
57|Helix Bridge|Marina Bay|SG|1.288|103.861|truss|walk
58|Story Bridge|Brisbane|AU|-27.4635|153.036|cantilever
59|Nelson Mandela Bridge|Johannesburg|ZA|-26.197|28.034|stay
60|Sidu River Bridge|Hubei|CN|30.621|110.395|suspension
61|Yavuz Sultan Selim Bridge|Istanbul|TR|41.203|29.112|hybrid
62|Royal Gorge Bridge|Colorado|CO|38.462|-105.325|rope|walk
63|Humber Bridge|Kingston upon Hull|GB|53.706|-.45|suspension
64|Severn Bridge|Aust|GB|51.609|-2.638|suspension
110|Queensferry Crossing|Queensferry Scotland|GB|56.0046|-3.4124|multi
111|Menai Suspension Bridge|Anglesey Wales|GB|53.22|-4.163|suspension
112|Clifton Suspension Bridge|Bristol|GB|51.455|-2.628|suspension
113|Erasmus Bridge|Rotterdam|NL|51.909|4.487|spar
115|Széchenyi Chain Bridge|Budapest|HU|47.499|19.044|suspension
116|Dom Luís I Bridge|Porto|PT|41.14|-8.609|under|rail
114|Charles Bridge|Prague|CZ|50.0864|14.412|stone|walk
118|Gateshead Millennium Bridge|Gateshead|GB|54.9698|-1.5992|arch|walk
119|Millennium Bridge|London|GB|51.51017|-.09844|rope|walk
75|Ponte Vecchio|Florence|IT|43.768|11.253|stone|walk
76|Rialto Bridge|Venice|IT|45.438|12.336|under|small
77|Bridge of Sighs|Venice|IT|45.434|12.341|under|small
78|Stari Most|Mostar|BA|43.337|17.815|under|small
79|Iron Bridge|Ironbridge|GB|52.627|-2.485|under|small
80|Pulteney Bridge|Bath|GB|51.383|-2.358|stone|urban
81|Mathematical Bridge|Cambridge|GB|52.202|.115|truss|small
82|Ha’penny Bridge|Dublin|IE|53.346|-6.263|under|small
83|Carrick-a-Rede Rope Bridge|County Antrim|GB|55.24|-6.331|rope|small
84|Postbridge Clapper Bridge|Dartmoor|GB|50.594|-3.911|slab|small
85|Tarr Steps|Somerset|GB|51.077|-3.618|slab|small
87|Bow Bridge|Central Park New York|US|40.776|-73.972|under|small
88|Gapstow Bridge|Central Park New York|US|40.77|-73.973|under|small
89|Kintai Bridge|Iwakuni|JP|34.168|132.178|stone|walk`
export const additions=records.split('\n').map(line=>{
 const [ref,name,city,code,lat,lon,shape,kind='major']=line.split('|'),[country,tz]=zones[code].split('|')
 return {id:'BR'+ref,name,city,country,lat:+lat,lon:+lon,tz,...fields(shape,kind)}
})
export const templates=[
 ['Village stream bridge','beam','local',12],['Canal footbridge','walkway','small',18],
 ['Farm access culvert','box','local',6],['Town road overpass','beam','local',36],
 ['Forest trail suspension bridge','rope','small',30],['Rural slab crossing','slab','local',8],
 ['Local railway bridge','truss','rail',48],['Highway viaduct','beam','major',120],
 ['Cable-stayed crossing','stay','major',120],['Urban stone arch','under','urban',32]
]
for(const [i,[name,shape,kind,length]] of templates.entries()){
 additions.push({name,id:'LAB'+i,city:'Virtual lab',country:'Concept',lat:null,lon:null,tz:'Asia/Kolkata',...fields(shape,kind),length})
}
export const categories={
 'All bridges':()=>true,'Major bridges':p=>p.country!=='Concept'&&['major','rail'].includes(p.kind)&&p.length>=100,
 'Small & local':p=>p.country!=='Concept'&&(['small','urban','local','walk'].includes(p.kind)||p.length<50),
 'Footbridges':p=>p.country!=='Concept'&&p.load==='walk','Rail':p=>p.country!=='Concept'&&p.load==='rail','Karnataka':p=>/karnataka/i.test(p.city),
 'Virtual lab':p=>p.country==='Concept','My bridges':p=>p.custom
}
export const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,'').replace(/[–-]/g,' ').trim()
export function register(places,data){
 const {name,city,country,lat,lon,length,model,tz}=data||{}
 if(![name,city,country].every(s=>typeof s==='string'&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,’'()-]{0,54}$/u.test(s)))throw Error('Use a name, town and country with letters, numbers and basic punctuation.')
 if(places.some(p=>fold(p.name)===fold(name)))throw Error('Name already used. Add the town to distinguish this bridge.')
 if(!Number.isInteger(model)||!templates[model]||!Number.isFinite(length)||length<1||length>5000)throw Error('Choose a model and enter a length between 1 and 5000 m.')
 if(!(lat===null&&lon===null)&&!(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180))throw Error('Supply both coordinates or leave both blank.')
 if(typeof tz!=='string'||tz.length>60)throw Error('Choose a time zone.')
 try{new Intl.DateTimeFormat('en',{timeZone:tz})}catch{throw Error('Unknown time zone. Try Asia/Kolkata.')}
 const [,shape,kind]=templates[model],index=places.length
 const place={id:'U'+index,index,name,city,country,lat,lon,tz,...fields(shape,kind),length,custom:true}
 places.push(place)
 return place
}
export function position(p,n){return +(n.station*p.length/120).toFixed(2)}
