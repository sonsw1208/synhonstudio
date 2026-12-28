"""Synhon: tim vat theo ten bang SAM 3.1 (ma chon doi tuong cua MuggledSAM)."""
from pathlib import Path
import sys
import cv2
import numpy as np
import torch
from muggled_sam.make_sam import make_sam_from_state_dict

source, dest, weights, text, limit, where = sys.argv[1:7]
image = cv2.imdecode(np.fromfile(source, dtype=np.uint8), cv2.IMREAD_COLOR)
if image is None:
    raise ValueError("Khong doc duoc anh")


def find(device, dtype):
    with torch.inference_mode():
        core = make_sam_from_state_dict(weights, weights_only=True)
        model = core.get_detector_context()
        model.to(device=device, dtype=dtype)
        seen = model.encode_image(image, None, True)
        words = model.encode_exemplars(seen, text)
        masks, _, scores, _ = model.generate_detections(seen, words)
        if not torch.isfinite(scores).all():
            raise ArithmeticError("nan")
        ok = scores[0] > float(limit)
        if not bool(ok.any()):
            return None
        return masks[0][ok].float().sigmoid().amax(dim=0).cpu().numpy()


best, done = None, False
if where != "cpu" and torch.cuda.is_available():
    try:
        best = find("cuda", torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16)
        done = True
    except (torch.cuda.OutOfMemoryError, ArithmeticError):
        torch.cuda.empty_cache()
if not done:
    best = find("cpu", torch.float32)
if best is None:
    sys.exit("KHONG_THAY")
h, w = image.shape[:2]
best = np.nan_to_num(cv2.resize(best, (w, h), interpolation=cv2.INTER_LINEAR))
rgba = np.empty((h, w, 4), dtype=np.uint8)
rgba[:, :, :3] = [72, 47, 255]
rgba[:, :, 3] = np.round(np.clip(best, 0, 1) * 255).astype(np.uint8)
cv2.imencode(".png", rgba)[1].tofile(dest)
