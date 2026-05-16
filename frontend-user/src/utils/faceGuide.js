export const GUIDE = {
  cxRatio: 0.5,
  cyRatio: 0.42,
  wRatio: 0.36,
  hRatio: 0.48,
};

export function getFaceAlignmentHint(faces, frameW, frameH) {
  if (!frameW || !frameH) {
    return { status: 'waiting', text: 'Đang khởi động camera...' };
  }
  if (!faces?.length) {
    return {
      status: 'no_face',
      text: 'Đưa khuôn mặt vào khung oval để quét cửa',
    };
  }

  const face = faces[0];
  const cx = face.x + face.w / 2;
  const cy = face.y + face.h / 2;
  const guideCx = frameW * GUIDE.cxRatio;
  const guideCy = frameH * GUIDE.cyRatio;
  const guideW = frameW * GUIDE.wRatio;
  const guideH = frameH * GUIDE.hRatio;
  const areaRatio = (face.w * face.h) / (guideW * guideH);

  if (Math.abs(cx - guideCx) > guideW * 0.22 || Math.abs(cy - guideCy) > guideH * 0.22) {
    return { status: 'off_center', text: 'Căn mặt vào giữa khung' };
  }
  if (areaRatio < 0.32) {
    return { status: 'too_far', text: 'Tiến lại gần hơn' };
  }
  if (areaRatio > 1.15) {
    return { status: 'too_close', text: 'Lùi xa một chút' };
  }

  const name = faces[0].name;
  if (name && name !== 'Unknown') {
    return { status: 'recognized', text: `Đã nhận diện: ${name}` };
  }
  return { status: 'good', text: 'Giữ yên — đang nhận diện...' };
}
