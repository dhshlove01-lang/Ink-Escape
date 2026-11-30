// 갤러리 실패 (code: 'tooBig' | 'network' | 'denied' | 'unknown')
export class GalleryError extends Error {
  constructor(code, detail = '') {
    super(code + (detail ? ': ' + detail : ''));
    this.code = code;
  }
}
