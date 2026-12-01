import subprocess, sys, os
lines=[l.split() for l in open('loops.txt') if l.strip()]
sel=set(sys.argv[1:])
for slug, src, ranges in lines:
    if sel and slug not in sel: continue
    R=[tuple(map(float,r.split('-'))) for r in ranges.split(',')]
    dur=sum(b-a for a,b in R)
    parts=[f'[0:v]trim=start={a}:end={b},setpts=PTS-STARTPTS,scale=720:1280:flags=lanczos,setsar=1,fps=24[v{i}]' for i,(a,b) in enumerate(R)]
    if len(R)>1: parts.append(''.join(f'[v{i}]' for i in range(len(R)))+f'concat=n={len(R)}:v=1:a=0[c]'); last='[c]'
    else: last='[v0]'
    parts.append(f'{last}fade=t=in:st=0:d=0.4,fade=t=out:st={dur-0.5:.3f}:d=0.5,format=yuv420p[o]')
    out=f'previews/{slug}.mp4'; tmp=f'previews/{slug}.tmp.mp4'
    cmd=['ffmpeg','-v','error','-y','-i',src,'-filter_complex',';'.join(parts),'-map','[o]','-an',
         '-c:v','libx264','-preset','slow','-crf','25','-maxrate','1100k','-bufsize','2200k',
         '-profile:v','high','-level','4.0','-g','48','-movflags','+faststart',tmp]
    subprocess.run(cmd,check=True); os.replace(tmp,out)
    print(f'{slug}: {os.path.getsize(out)/1e6:.2f} MB, {dur:.1f}s', flush=True)
