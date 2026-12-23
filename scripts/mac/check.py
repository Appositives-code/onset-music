# Independent check of every signature: page hashes, Info.plist, sealed resources and nested code.
import sys,os,struct,hashlib,plistlib,re
app=sys.argv[1]; bad=[]; n=0
def slices(d):
    m,=struct.unpack('>I',d[:4])
    if m==0xcafebabe:
        for i in range(struct.unpack('>I',d[4:8])[0]):
            c,s,o,z,a=struct.unpack('>iiIII',d[8+20*i:28+20*i]); assert o%(1<<a)==0; yield c,d[o:o+z],a
    elif m==0xcffaedfe: yield struct.unpack('<i',d[4:8])[0],d,None
def cds(s):
    nc=struct.unpack('<I',s[16:20])[0]; p=32; sig=None
    for _ in range(nc):
        c,z=struct.unpack('<II',s[p:p+8])
        if c==0x1d: sig=struct.unpack('<II',s[p+8:p+16])
        p+=z
    if not sig: return None
    b=s[sig[0]:sig[0]+sig[1]]; mg,ln,k=struct.unpack('>III',b[:12]); assert mg==0xfade0cc0; r={}
    for i in range(k):
        t,o=struct.unpack('>II',b[12+8*i:20+8*i]); l=struct.unpack('>I',b[o+4:o+8])[0]; r[t]=b[o:o+l]
    return sig[0],r
H={1:hashlib.sha1,2:hashlib.sha256}
def check(path,info,res):
    global n; out={}; d=open(path,'rb').read()
    for cpu,s,al in slices(d):
        x=cds(s)
        if not x: bad.append((path,cpu,'no signature')); continue
        lim,r=x
        for t in [k for k in r if k==0 or 0x1000<=k<0x1005]:
            c=r[t]; mg,ln,ver,fl,ho,io,ns,nc,cl,hs,ht,pf,ps=struct.unpack('>IIIIIIIIIBBBB',c[:40]); h=H[ht]; pg=1<<ps
            if cl!=lim: bad.append((path,cpu,'limit',cl,lim))
            for i in range(nc):
                if h(s[i*pg:min((i+1)*pg,cl)]).digest()!=c[ho+i*hs:ho+(i+1)*hs]: bad.append((path,cpu,'page',i)); break
            if nc!=(cl+pg-1)//pg: bad.append((path,cpu,'page count'))
            sp=lambda i:c[ho-i*hs:ho-i*hs+hs] if ns>=i else None
            z=b'\0'*hs
            for i,want in ((1,info),(3,res)):
                g=sp(i)
                if want is not None and g!=h(want).digest(): bad.append((path,cpu,'slot',i,'mismatch'))
                if want is None and g not in (None,z) and i==3: bad.append((path,cpu,'slot',i,'unexpected'))
            for i,bl in ((2,2),(5,5),(7,7)):
                g=sp(i)
                if bl in r and g!=h(r[bl]).digest(): bad.append((path,cpu,'blob slot',i))
            ident=c[io:c.index(b'\0',io)].decode(); out.setdefault('cd',{}).setdefault(cpu,[]).append((ht,h(c).digest()[:20],fl,ident,al))
        n+=1
    return out
def ismacho(p):
    with open(p,'rb') as f: return f.read(4) in (b'\xcf\xfa\xed\xfe',b'\xca\xfe\xba\xbe')
seen={}
def bundle(b,label):
    fw=b.endswith('.framework')
    if fw:
        v=os.path.join(b,'Versions',os.readlink(os.path.join(b,'Versions/Current'))); root=v; info=os.path.join(v,'Resources/Info.plist')
    else: root=os.path.join(b,'Contents'); info=os.path.join(root,'Info.plist')
    i=open(info,'rb').read(); pl=plistlib.loads(i); exe=os.path.join(root,pl['CFBundleExecutable']) if fw else os.path.join(root,'MacOS',pl['CFBundleExecutable'])
    cr=open(os.path.join(root,'_CodeSignature/CodeResources'),'rb').read(); r=plistlib.loads(cr); f2=r['files2']; got=set()
    main=check(exe,i,cr); seen[b]=main; nested=[]
    for dp,dn,fn in os.walk(root):
        for x in list(dn):
            p=os.path.join(dp,x); rel=os.path.relpath(p,root)
            if os.path.islink(p): fn.append(x); continue
            if x.endswith(('.app','.framework','.xpc')): nested.append((p,rel)); dn.remove(x); got.add(rel)
            if rel=='_CodeSignature': dn.remove(x)
        for x in fn:
            p=os.path.join(dp,x); rel=os.path.relpath(p,root)
            if p==exe or rel in ('Info.plist','PkgInfo') and not fw: continue
            got.add(rel); e=f2.get(rel)
            if e is None:
                # optional or omitted by the rules?
                om=[k for k,v in r['rules2'].items() if isinstance(v,dict) and v.get('omit') and re.search(k,rel)]
                if not om: bad.append((b,'not sealed',rel)); 
                continue
            if os.path.islink(p):
                if e.get('symlink')!=os.readlink(p): bad.append((b,'link',rel))
            elif ismacho(p):
                o=check(p,None,None); 
                if 'cdhash' in e:
                    if e['cdhash'] not in [c[1] for v in o['cd'].values() for c in v]: bad.append((b,'nested hash',rel))
                elif e.get('hash2')!=hashlib.sha256(open(p,'rb').read()).digest(): bad.append((b,'hash',rel))
            elif e.get('hash2')!=hashlib.sha256(open(p,'rb').read()).digest(): bad.append((b,'hash',rel))
    for k in f2:
        if k not in got: bad.append((b,'missing',k))
    for p,rel in nested:
        o=bundle(p,rel); e=f2.get(rel)
        if not e or e.get('cdhash') not in [c[1] for v in o['cd'].values() for c in v]: bad.append((b,'nested bundle',rel,bool(e)))
    print('%-46s'%os.path.basename(b),len(f2),'sealed ',{('arm64' if k==0x100000c else 'x86_64'):[(c[0],hex(c[2]),c[3],c[4]) for c in v] for k,v in main['cd'].items()}); return main
bundle(app.rstrip('/'),''); print('code pieces checked',n,'problems',len(bad)); [print(' ',b) for b in bad[:20]]
sys.exit(1 if bad else 0)
