import React from 'react';
import { useTranslation } from 'react-i18next';
import { Flag } from 'lucide-react';
import { useChatRoom, type ChatRoomProps } from '../../hooks/useChatRoom';
import { Block } from '../ui/Block';

const Initial: React.FC<{ name: string }> = ({ name }) => (
    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-bold">{[...name.trim()][0]?.toUpperCase()}</span>
);

/** Chat en bulles : les miennes à la fin de la ligne, celles des autres au début, avec leur nom. `titled` : avec son titre et le nombre de connectés. */
export const ChatBubbles: React.FC<ChatRoomProps & { titled?: boolean }> = ({ roomId, leagueId, label, user, titled = false }) => {
    const { t } = useTranslation();
    const { messages, usersOnline, input, setInput, error, reported, listRef, send, report } = useChatRoom({ roomId, leagueId, user });
    const room = (
        <div className="flex flex-col gap-3 text-ink">
            {messages.length === 0
                ? <p className="px-1 py-2 text-muted">{t('chat.empty')}</p>
                : (
                    <ul ref={listRef} tabIndex={0} aria-label={label} className="flex max-h-96 flex-col gap-2.5 overflow-y-auto xl:max-h-[calc(100dvh-var(--bar-top)-12rem)]">
                        {messages.map((message) => {
                            const isMine = message.userId === user.uid;
                            return (
                                <li key={message.id} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
                                    <Initial name={message.pseudo} />
                                    <div
                                        data-tone={isMine ? undefined : 'card'}
                                        className={`min-w-0 max-w-[75%] rounded-xl px-3 py-2 wrap-break-word ${isMine ? 'rounded-ee-sm bg-action text-on-action' : 'rounded-es-sm border border-line bg-surface text-ink'}`}
                                    >
                                        <bdi className={isMine ? 'sr-only' : 'label-caps block text-xs font-bold text-accent'}>{message.pseudo}</bdi>
                                        {message.isHidden ? <span className="italic">{t('chat.hidden')}</span> : <bdi>{message.content}</bdi>}
                                    </div>
                                    {!isMine && !message.isHidden && (
                                        <button
                                            type="button"
                                            onClick={() => report(message.id)}
                                            disabled={reported.includes(message.id)}
                                            aria-label={t(reported.includes(message.id) ? 'chat.reported' : 'chat.report', { name: message.pseudo })}
                                            className="grid size-9 shrink-0 place-items-center self-center text-muted enabled:hover:text-live disabled:text-live"
                                        >
                                            <Flag size={14} />
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            {error && <p role="alert" className="px-1 text-live">{error}</p>}
            <form onSubmit={send} data-tone="card" className="flex overflow-clip rounded-xl border border-line bg-surface text-ink">
                <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={280}
                    aria-label={t('chat.placeholder')}
                    placeholder={t('chat.placeholder')}
                    className="min-h-12 min-w-0 flex-1 bg-transparent px-4 placeholder:text-muted focus-visible:-outline-offset-2"
                />
                <button type="submit" disabled={!input.trim()} className="px-4 font-bold text-accent disabled:text-muted">{t('chat.send')}</button>
            </form>
        </div>
    );
    return titled ? <Block title={label} aside={usersOnline !== null && t('chat.online', { count: usersOnline })}>{room}</Block> : room;
};
