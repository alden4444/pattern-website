"""Carry the light of a graded picture onto a sharper copy of the same photo.
Each small area gets its own colour mapping, so edges and detail stay those of the real photo."""
import sys, cv2, numpy as np
sharp, graded, out, r, eps = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), float(sys.argv[5])
S = cv2.imread(sharp).astype(np.float32) / 255; G = cv2.imread(graded)
W = 1500; H = round(W * S.shape[0] / S.shape[1])
I = cv2.resize(S, (W, H), interpolation=cv2.INTER_AREA); G = cv2.resize(G, (W, H), interpolation=cv2.INTER_CUBIC)
g = lambda x: cv2.createCLAHE(3, (8, 8)).apply(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY))
I8 = (I * 255).astype(np.uint8)
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); f = dis.calc(g(I8), g(G), None)
f = cv2.GaussianBlur(f, (0, 0), 12); print('shift px: median', np.median(np.hypot(*np.moveaxis(f, 2, 0))), 'max', np.hypot(*np.moveaxis(f, 2, 0)).max())
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
P = cv2.remap(G, x + f[..., 0], y + f[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) / 255
b = lambda a: cv2.blur(a, (2 * r + 1, 2 * r + 1), borderType=cv2.BORDER_REFLECT)
mI, mP = b(I), b(P)
C = np.empty((H, W, 3, 3)); K = np.empty((H, W, 3, 3))
for i in range(3):
    for j in range(3):
        C[..., i, j] = b(I[..., i] * I[..., j]) - mI[..., i] * mI[..., j] + (eps if i == j else 0)
        K[..., i, j] = b(I[..., i] * P[..., j]) - mI[..., i] * mP[..., j] + (eps if i == j else 0)
A = np.linalg.solve(C, K); B = mP - np.einsum('hwi,hwij->hwj', mI, A)
A = b(A.reshape(H, W, 9).astype(np.float32)); B = b(B.astype(np.float32))
h, w = S.shape[:2]; A = cv2.resize(A[..., :4], (w, h)), cv2.resize(A[..., 4:8], (w, h)), cv2.resize(A[..., 8:], (w, h)).reshape(h, w, 1)
A = np.concatenate(A, 2).reshape(h, w, 3, 3); B = cv2.resize(B, (w, h))
O = np.einsum('hwi,hwij->hwj', S, A) + B
cv2.imwrite(out, (np.clip(O, 0, 1) * 255 + .5).astype(np.uint8))
