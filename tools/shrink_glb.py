"""Shrink a .glb for the web without changing how it looks: weld duplicate vertices, index them,
bake uniform vertex colours into the material, store normals/positions as 8/16-bit
(KHR_mesh_quantization), and simplify dense internal parts (see DECIMATE).
Usage: py tools/shrink_glb.py in.glb out.glb"""
import json, struct, sys
import numpy as np
src, dst = sys.argv[1], sys.argv[2]
d = open(src, 'rb').read()
l = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20+l]); B = 20+l+8
for k in ('animations', 'skins'): assert not j.get(k)
CT = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8, 5120: np.int8, 5122: np.int16}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    st = bv.get('byteStride', dt.itemsize*n); o = B+bv.get('byteOffset', 0)+a.get('byteOffset', 0)
    raw = np.frombuffer(d, np.uint8, st*(a['count']-1)+dt.itemsize*n, o)
    pad = np.zeros(st*a['count'], np.uint8); pad[:len(raw)] = raw
    out = pad.reshape(a['count'], st)[:, :dt.itemsize*n].copy().view(dt).reshape(a['count'], n)
    if a.get('normalized'):
        out = out.astype(np.float32) / {np.int8: 127, np.uint8: 255, np.int16: 32767, np.uint16: 65535}[dt.type]
    return out

binbuf = bytearray(); bvs = []; accs = []; pos_q = {}
def add_bv(b, target=None, stride=None):
    while len(binbuf) % 4: binbuf.append(0)
    v = {'buffer': 0, 'byteOffset': len(binbuf), 'byteLength': len(b)}
    if target: v['target'] = target
    if stride: v['byteStride'] = stride
    binbuf.extend(b); bvs.append(v); return len(bvs)-1
def add_acc(arr, ctype, typ, target, normalized=False, stride=None, minmax=False, raw=None):
    bv = add_bv(raw if raw is not None else arr.tobytes(), target, stride)
    a = {'bufferView': bv, 'componentType': ctype, 'count': len(arr), 'type': typ}
    if normalized: a['normalized'] = True
    if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs)-1

# uniform vertex colours per material -> bake into baseColorFactor
mat_cols = {}
for m in j['meshes']:
    for p in m['primitives']:
        c = acc(p['attributes']['COLOR_0']) if 'COLOR_0' in p['attributes'] else None
        key = None if c is None or len(np.unique(c.round(4), axis=0)) > 1 else tuple(c[0][:3].round(5))
        mat_cols.setdefault(p.get('material'), set()).add(key)
bake = {mi: next(iter(s)) for mi, s in mat_cols.items() if len(s) == 1 and None not in s and mi is not None}
for mi, col in bake.items():
    pbr = j['materials'][mi].setdefault('pbrMetallicRoughness', {})
    f = pbr.get('baseColorFactor', [1, 1, 1, 1])
    pbr['baseColorFactor'] = [f[0]*col[0], f[1]*col[1], f[2]*col[2], f[3]]

# node -> mesh users (for position quantisation the node matrix absorbs scale/offset)
mesh_users = {}
for ni, n in enumerate(j['nodes']):
    if 'mesh' in n: mesh_users.setdefault(n['mesh'], []).append(ni)

# which top-level part each mesh belongs to
parent = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}
def part_of(ni):
    while parent.get(ni) is not None and j['nodes'][parent[ni]].get('name') != 'BlueGO_button': ni = parent[ni]
    return j['nodes'][ni].get('name')
mesh_part = {n['mesh']: part_of(ni) for ni, n in enumerate(j['nodes']) if 'mesh' in n}
DECIMATE = {'Mount': 0.7, 'PCB': 0.45, 'Amplifier': 0.45, 'ChargeLED': 0.35}  # cell size, mm
MIN_TRIS = 900
stats = [0, 0]

def cluster(A, idx, cell):
    P = A['POSITION'].astype(np.float64)
    N = A['NORMAL'].astype(np.float64) / 127
    # keep hard edges: only merge vertices whose normals point roughly the same way
    key = np.c_[np.floor(P / cell), np.round(N * 1.5)].astype(np.int64)
    _, cid, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    cid = cid.ravel(); k = len(cnt)
    newP = np.zeros((k, 3)); np.add.at(newP, cid, P); newP /= cnt[:, None]
    newN = np.zeros((k, 3)); np.add.at(newN, cid, N)
    newN /= np.maximum(np.linalg.norm(newN, axis=1, keepdims=True), 1e-12)
    out = {'POSITION': newP.astype(np.float32), 'NORMAL': np.round(newN * 127).astype(np.int8)}
    for kk, v in A.items():  # other attributes: take one representative
        if kk not in out:
            rep = np.zeros(k, np.int64); rep[cid] = np.arange(len(cid)); out[kk] = v[rep]
    t = cid[idx].reshape(-1, 3)
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    t = np.unique(t, axis=0)  # drop exact duplicates
    return out, t.ravel().astype(np.uint32)

# one quantisation box per mesh (shared by all its primitives)
for mi, m in enumerate(j['meshes']):
    P = np.vstack([acc(p['attributes']['POSITION']) for p in m['primitives']]).astype(np.float64)
    lo, hi = P.min(0), P.max(0)
    pos_q[mi] = ((lo + hi) / 2, max((hi - lo).max() / 2, 1e-9))

for mi, m in enumerate(j['meshes']):
    for p in m['primitives']:
        A = {k: acc(v) for k, v in p['attributes'].items()}
        if p.get('material') in bake: A.pop('COLOR_0', None)
        nv = len(A['POSITION'])
        if 'NORMAL' in A:  # quantise normals first so near-identical ones weld together
            nn = A['NORMAL'] / np.maximum(np.linalg.norm(A['NORMAL'], axis=1, keepdims=True), 1e-12)
            A['NORMAL'] = np.round(nn*127).astype(np.int8)
        idx = acc(p['indices']).ravel().astype(np.uint32) if 'indices' in p else np.arange(nv, dtype=np.uint32)
        # weld identical vertices (all attributes equal)
        key = np.concatenate([np.ascontiguousarray(A[k]).view(np.uint8).reshape(nv, -1) for k in sorted(A)], 1)
        key = np.ascontiguousarray(key).view(np.dtype((np.void, key.shape[1]))).ravel()
        _, first, inv = np.unique(key, return_index=True, return_inverse=True)
        order = np.argsort(first); remap = np.empty_like(order); remap[order] = np.arange(len(order))
        keep = first[order]
        A = {k: v[keep] for k, v in A.items()}
        idx = remap[inv.ravel()][idx]
        nv = len(keep)
        cell = DECIMATE.get(mesh_part.get(mi))
        if cell and 'NORMAL' in A and len(idx) // 3 >= MIN_TRIS:
            before = len(idx) // 3
            A, idx = cluster(A, idx, cell)
            nv = len(A['POSITION'])
            stats[0] += before; stats[1] += len(idx) // 3
        at = {}
        for k, v in A.items():
            if k == 'NORMAL':
                q = np.zeros((nv, 4), np.int8)
                q[:, :3] = v
                at[k] = add_acc(q[:, :3], 5120, 'VEC3', 34962, normalized=True, stride=4, raw=q.tobytes())
            elif k == 'POSITION':
                c, h = pos_q[mi]
                q = np.zeros((nv, 4), np.int16)
                q[:, :3] = np.clip(np.round((v - c) / h * 32767), -32767, 32767).astype(np.int16)
                at[k] = add_acc(q[:, :3], 5122, 'VEC3', 34962, normalized=True, stride=8, raw=q.tobytes())
                accs[-1]['min'] = [float(f'{x / 32767:.7g}') for x in q[:, :3].min(0)]
                accs[-1]['max'] = [float(f'{x / 32767:.7g}') for x in q[:, :3].max(0)]
            else:
                v = v.astype(np.float32)
                at[k] = add_acc(v, 5126, {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[v.shape[1]], 34962)
        p['attributes'] = at
        if nv < 65536: ib = idx.astype(np.uint16); ct = 5123
        else: ib = idx; ct = 5125
        p['indices'] = add_acc(ib.reshape(-1, 1), ct, 'SCALAR', 34963)
        if p.get('targets'): raise SystemExit("morph targets not supported")

def local_matrix(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    T = np.eye(4); T[:3, 3] = n.get('translation', [0, 0, 0])
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    R = np.eye(4); R[:3, :3] = [[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                                [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                                [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]
    S = np.diag(n.get('scale', [1, 1, 1]) + [1])
    return T @ R @ S
def set_matrix(n, M):
    for k in ('translation', 'rotation', 'scale'): n.pop(k, None)
    n['matrix'] = [float(f"{x:.7g}") for x in M.T.ravel()]

# the node's matrix absorbs the de-quantisation; children get the inverse so they don't move
for ni, n in enumerate(j['nodes']):
    if 'mesh' in n:
        c, h = pos_q[n['mesh']]
        D = np.eye(4); D[:3, :3] *= h; D[:3, 3] = c
        set_matrix(n, local_matrix(n) @ D)
        for ch in n.get('children', []):
            set_matrix(j['nodes'][ch], np.linalg.inv(D) @ local_matrix(j['nodes'][ch]))
print(f"decimated internals: {stats[0]} -> {stats[1]} triangles")
# images: copy their bytes
for im in j.get('images', []):
    if 'bufferView' in im:
        bv = j['bufferViews'][im['bufferView']]
        o = B+bv.get('byteOffset', 0)
        im['bufferView'] = add_bv(d[o:o+bv['byteLength']])

j['accessors'] = accs; j['bufferViews'] = bvs
while len(binbuf) % 4: binbuf.append(0)
j['buffers'] = [{'byteLength': len(binbuf)}]
for k in ('extensionsUsed', 'extensionsRequired'):
    s = set(j.get(k, [])); s.add('KHR_mesh_quantization'); j[k] = sorted(s)
js = json.dumps(j, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
out = struct.pack('<III', 0x46546C67, 2, 12+8+len(js)+8+len(binbuf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binbuf), 0x004E4942) + bytes(binbuf)
open(dst, 'wb').write(out)
print(f"{len(d)/1e6:.2f} MB -> {len(out)/1e6:.2f} MB  (baked colours on materials {sorted(bake)})")
