"""Evaluate preselected bands on independent labeled hardware trials, one vote per trial."""
import csv,sys,collections,statistics
def evaluate(paths):
    trials=collections.defaultdict(list)
    for path in paths:
        with open(path,encoding='utf8') as f:
            for r in csv.DictReader(f):
                if r['source']=='HARDWARE' and r['condition']=='Unlabelled':continue
                if r['source']!='HARDWARE' or r['condition'] not in ('Reference','Adjusted'):
                    raise ValueError('Requires hardware exports labeled Reference or Adjusted')
                if r['status'] in ('Invalid','Pending') or not float(r['baseline']):
                    raise ValueError('Exclude invalid or uncalibrated records')
                trials[r['device'],r['trial']].append(r)
    counts=collections.Counter()
    for key,rows in trials.items():
        if len(rows)<5 or len({r['condition'] for r in rows})!=1 or len({r['time'] for r in rows})!=len(rows):
            raise ValueError('Use unique, non-overlapping trials of at least five windows')
        flag=statistics.mean(abs(float(r['adc'])/float(r['baseline'])-1)>=.08 or int(r['edges'])>=8 for r in rows)>.5
        counts[rows[0]['condition'],flag]+=1
    if any(sum(counts[c,v] for v in (True,False))<2 for c in ('Adjusted','Reference')):
        raise ValueError('Collect at least two independent trials for each condition')
    return counts
if __name__=='__main__':
    for (condition,flag),n in sorted(evaluate(sys.argv[1:]).items()):
        print(condition,'above bands' if flag else 'inside bands',n)
