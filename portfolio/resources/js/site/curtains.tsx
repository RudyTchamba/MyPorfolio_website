/* About, first set of photographs: curtains. One stands open; the others show a slice and open when
   chosen. Side by side under the top bar, stacked beside the side rail. */
import { Pause, Play } from 'lucide-react';
import { useRef } from 'react';
import { useI18n } from '../lib/i18n';
import type { Image } from '../types';
import { usePresentation } from './presentation';

export function Curtains({ photos }: { photos: Image[] }) {
    const ref = useRef<HTMLDivElement>(null);
    const show = usePresentation(ref, photos.length);
    const { t } = useI18n();
    return (
        <div className="a-curtains" ref={ref} {...show.hold}>
            <ul role="list">
                {photos.map((photo, i) => (
                    <li key={photo.src} data-open={show.index === i} data-cut={photo.cut || undefined}>
                        <button type="button" data-track="curtain" aria-pressed={show.index === i} aria-label={photo.caption || photo.alt} onClick={() => show.choose(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && show.choose(i)}>
                            <img src={photo.src} srcSet={photo.srcset} sizes="(max-width: 767px) 100vw, 600px" alt={photo.alt} style={{ objectPosition: photo.focus }} />
                        </button>
                        {photo.caption ? <p aria-hidden>{photo.caption}</p> : null}
                        {show.index === i && show.playing ? <i className="a-curtain-time" data-running={show.running} onAnimationEnd={show.next} aria-hidden /> : null}
                    </li>
                ))}
            </ul>
            {show.reduced || photos.length < 2 ? null : (
                <button type="button" data-track="slides-pause" className="a-curtains-play" onClick={show.toggle}>
                    {show.playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}{show.playing ? t('pausePhotos') : t('playPhotos')}
                </button>
            )}
        </div>
    );
}
