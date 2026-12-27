"""Read captured 9600-baud monitor text on stdin. No invented timestamp or ADC range."""
import sys,csv,re
def records(lines):
    row=[]
    for line in lines:
        m=re.fullmatch(r'(Average Pressure|Vibration Events|Samples):\s*(\d+)',line.strip())
        if not m:continue
        key,num=m[1],int(m[2])
        if key=='Average Pressure':row=[num]
        elif key=='Vibration Events' and len(row)==1:row.append(num)
        elif key=='Samples' and len(row)==2 and num>0:
            yield row+[num];row=[]
        else:raise ValueError('Incomplete or empty summary')
    if row:raise ValueError('Truncated input')
if __name__=='__main__':
    out=csv.writer(sys.stdout,delimiter='\t')
    out.writerow(['condition','trial','mean_adc','transition_count','sample_count','notes'])
    for i,r in enumerate(records(sys.stdin),1):out.writerow(['unlabelled',i,*r,'legacy'])
