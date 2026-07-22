// 主角立绘：使用外部图片资源（public/portraits/hero_portrait.png）
import { assetUrl } from '../utils/assetUrl';
const portraitImg = assetUrl('portraits/hero_portrait.png');

export default function PlayerPortrait({ hit }: { hit?: boolean }) {
  return (
    <div className={`portrait portrait-player ${hit ? 'is-hit' : ''}`} aria-hidden>
      <img
        src={portraitImg}
        alt="主角立绘"
        className="portrait-img"
        draggable={false}
      />
    </div>
  );
}
