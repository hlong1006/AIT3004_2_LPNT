/** Oval hướng dẫn (tỉ lệ theo kích thước video gốc). */
export const GUIDE = {
  cxRatio: 0.5,
  cyRatio: 0.42,
  wRatio: 0.36,
  hRatio: 0.48,
};

export const ENROLLMENT_POSES = [
  {
    id: 'front',
    step: 1,
    title: 'Chính diện',
    instruction: 'Nhìn thẳng vào camera',
    detail: 'Đặt mặt vào giữa khung oval, ánh sáng đều, không đeo khẩu trang',
  },
  {
    id: 'left',
    step: 2,
    title: 'Góc trái',
    instruction: 'Quay mặt nhẹ sang trái khoảng 15°',
    detail: 'Vẫn nhìn về phía ống kính, giữ khoảng cách 50–70 cm',
  },
  {
    id: 'right',
    step: 3,
    title: 'Góc phải',
    instruction: 'Quay mặt nhẹ sang phải khoảng 15°',
    detail: 'Giữ đầu thẳng, tránh che mặt bằng tay hoặc tóc',
  },
];

/**
 * Gợi ý căn mặt theo bbox từ server (pixel coords trên frame gốc).
 */
export function getFaceAlignmentHint(faces, frameW, frameH) {
  if (!frameW || !frameH) {
    return { status: 'waiting', text: 'Đang khởi động camera...' };
  }
  if (!faces?.length) {
    return {
      status: 'no_face',
      text: 'Chưa thấy khuôn mặt — đưa mặt vào giữa khung oval',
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
    return { status: 'off_center', text: 'Căn mặt vào giữa khung oval' };
  }
  if (areaRatio < 0.32) {
    return { status: 'too_far', text: 'Tiến lại gần camera một chút' };
  }
  if (areaRatio > 1.15) {
    return { status: 'too_close', text: 'Lùi xa camera một chút' };
  }
  return { status: 'good', text: 'Vị trí tốt — giữ yên' };
}
