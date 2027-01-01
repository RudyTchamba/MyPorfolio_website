import { Blocks } from '../../site/blocks';
import { PageTitle } from '../../site/parts';
import type { Block } from '../../types';

export default function Page({ page }: { page: { title: string; summary: string; blocks: Block[] } }) {
    // A page that opens with a hero block already has its title.
    return (
        <>
            {page.blocks[0]?.type === 'hero' ? null : <PageTitle title={page.title} intro={page.summary} />}
            <Blocks blocks={page.blocks} />
        </>
    );
}
