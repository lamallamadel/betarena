import React from 'react';

/** Texte brut en paragraphes et intertitres (« ## »). Jamais de HTML venu de la base. */
export const ArticleBody: React.FC<{ body: string }> = ({ body }) => (
    <div className="flex flex-col gap-5 text-lg leading-relaxed md:text-xl md:leading-relaxed">
        {body.trim().split(/\n(?=## )|\n\s*\n/).filter((block) => block.trim()).map((block, index) => {
            const [first, ...rest] = block.trim().split('\n');
            const paragraph = first.startsWith('## ') ? rest.join('\n').trim() : block.trim();
            return (
                <React.Fragment key={index}>
                    {first.startsWith('## ') && <h2 className="pt-3 text-3xl leading-tight font-extrabold md:text-4xl">{first.slice(3)}</h2>}
                    {paragraph && <p className="break-words whitespace-pre-line">{paragraph}</p>}
                </React.Fragment>
            );
        })}
    </div>
);
