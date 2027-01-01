/* About, first set of photographs: four curtains. One stands open; the others show a slice and open
   when chosen. Side by side under the top bar, stacked beside the side rail. */
import { Pause, Play } from 'lucide-react';
import { useRef } from 'react';
import { photos } from '../shared/photos';
import { usePresentation } from '../shared/usePresentation';

const SET = [photos.conference, photos.speaking, photos.laptop, photos.smile];

export function Curtains() {
    const ref = useRef<HTMLDivElement>(null);
    const show = usePresentation(ref, SET.length);
    return (
        <div className="a-curtains" ref={ref} {...show.hold}>
            <ul role="list">
                {SET.map((p, i) => (
                    <li key={p.src} data-open={show.index === i} data-cut={p.cut || undefined}>
                        <button type="button" aria-pressed={show.index === i} aria-label={p.caption} onClick={() => show.choose(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && show.choose(i)}>
                            <img src={p.src} alt={p.alt} style={{ objectPosition: p.focus }} />
                        </button>
                        <p aria-hidden>{p.caption}</p>
                        {show.index === i && show.playing ? <i className="a-curtain-time" data-running={show.running} onAnimationEnd={show.next} aria-hidden /> : null}
                    </li>
                ))}
            </ul>
            {show.reduced ? null : (
                <button type="button" className="a-curtains-play" onClick={show.toggle}>
                    {show.playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}{show.playing ? 'Pause photographs' : 'Play photographs'}
                </button>
            )}
        </div>
    );
}
