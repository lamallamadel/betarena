import type { NewsContent } from './types';

const base = { image_url: '', image_credit: '', league_id: null, team_id: null };

/** Articles d'exemple (dev) : ils parlent du jeu, sans fait inventé sur de vrais clubs. */
export const SAMPLE_ARTICLES: NewsContent[] = [
    {
        ...base, category: 'botola', league_id: 200,
        fr: {
            title: 'Botola : tes pronostics de la journée',
            summary: 'Vainqueur ou score exact, tout se joue avant le coup d’envoi.',
            body: 'Chaque journée de Botola Pro est ouverte aux pronostics dès que le calendrier est connu. Choisis 1, N ou 2, puis ta mise en pièces.\n\nTon choix reste modifiable jusqu’au coup d’envoi. Si tu changes d’avis, ton ancienne mise t’est rendue.\n\n## Le score exact reste ouvert plus longtemps\n\nTu peux tenter un score exact jusqu’au début de la seconde période. C’est plus difficile, mais cela rapporte trois fois et demie ta mise.',
        },
        ar: {
            title: 'البطولة: توقعاتك لهذه الجولة',
            summary: 'الفائز أو النتيجة الدقيقة، كل شيء يُحسم قبل صافرة البداية.',
            body: 'كل جولة من البطولة الاحترافية مفتوحة للتوقعات بمجرد معرفة البرنامج. اختر 1 أو N أو 2 ثم حدد رهانك بالقطع.\n\nيمكنك تعديل اختيارك حتى انطلاق المباراة، وتُعاد إليك قطعك السابقة إذا غيرت رأيك.\n\n## النتيجة الدقيقة تبقى مفتوحة مدة أطول\n\nيمكنك تجربة النتيجة الدقيقة حتى بداية الشوط الثاني. الأمر أصعب، لكنه يمنحك ثلاثة أضعاف ونصف ما وضعته.',
        },
    },
    {
        ...base, category: 'guides',
        fr: {
            title: 'Ligues privées : défie tes amis',
            summary: 'Un code à partager, et le même classement pour tout le groupe.',
            body: 'Crée une ligue, partage son code, et chacun joue les mêmes matchs. Un score exact vaut 3 points, un bon 1N2 en vaut 1.\n\n## Tout le monde part à égalité\n\nLes pièces ne comptent pas dans une ligue. Seuls comptent les matchs commencés après ton arrivée.',
        },
        ar: { title: '', summary: '', body: '' },
    },
    {
        ...base, category: 'fantazia',
        fr: {
            title: 'Trois critères pour choisir son capitaine',
            summary: 'Ses points comptent double : autant ne pas se tromper.',
            body: 'Le capitaine marque deux fois plus de points que les autres joueurs. Regarde d’abord s’il est titulaire, puis son poste, puis son adversaire.\n\n## Un banc prêt à entrer\n\nSi un titulaire ne joue pas, le premier remplaçant compatible prend sa place. L’ordre de ton banc compte.',
        },
        ar: {
            title: 'ثلاثة معايير لاختيار القائد',
            summary: 'نقاطه تُحتسب مضاعفة، فاختر جيدًا.',
            body: 'يحصل القائد على ضعف نقاط باقي اللاعبين. انظر أولًا إن كان أساسيًا، ثم مركزه، ثم خصمه.\n\n## دكة جاهزة للدخول\n\nإذا لم يلعب لاعب أساسي، يحل محله أول بديل مناسب. ترتيب دكتك مهم.',
        },
    },
    {
        ...base, category: 'europe', league_id: 39,
        fr: {
            title: 'Premier League : où suivre les matchs dans l’app',
            summary: 'Calendrier, résultats et classement sont réunis sur une page.',
            body: 'Ouvre la page de la compétition pour voir le classement général, à domicile et à l’extérieur.\n\nAvec l’étoile, la compétition remonte en haut de ton accueil.',
        },
        ar: { title: '', summary: '', body: '' },
    },
    {
        ...base, category: 'guides',
        fr: {
            title: 'Score exact ou 1N2 : le barème expliqué',
            summary: 'Ce que rapporte chaque type de pronostic.',
            body: 'Un 1N2 rapporte ta mise multipliée par la cote du match. Un score exact rapporte trois fois et demie ta mise.\n\nSi un match est annulé ou reporté, ta mise t’est rendue.',
        },
        ar: { title: '', summary: '', body: '' },
    },
];
