import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus, SendHorizontal, Trash2 } from 'lucide-react';
import { deleteConversation, getConversation, getConversations, sendChatMessage } from '../api';
import { shortDate } from '../format';
import { useApiError, useDomains, useRunningJob } from '../hooks';
import { href, navigate, redirect, useRoute } from '../routes';
import { confirmFirst } from '../ui/confirm';
import Page from '../ui/Page';
import Split, { Item } from '../ui/Split';
import Markdown from './Markdown';
import type { AppliedToolCall, ChatReply, ConversationDetail, ConversationListItem } from '../types';

/** The stored tool calls are raw provider JSON; only the names are worth showing. */
function toolNames(json: string | null) {
  if (!json) {
    return [];
  }

  try {
    const calls = JSON.parse(json) as { Name?: string; name?: string }[];

    return calls.map((call) => call.Name ?? call.name ?? '').filter(Boolean);
  } catch {
    return [];
  }
}

/** Not a conversation yet: nothing is stored until the first message names it. */
const NEW = 'new';

const LIST = href('chat', 'all');

export default function Chat({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item } = useRoute();
  const domains = useDomains(fail);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [active, setActive] = useState<ConversationDetail | null>(null);
  const [domainId, setDomainId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [applied, setApplied] = useState<AppliedToolCall[]>([]);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  // What send() has already put on screen, so that moving to its URL does not
  // fetch it again and wipe the list of what it just did.
  const loadedId = useRef<string | null>(null);

  const id = item === NEW ? null : item;

  const reloadList = useCallback(() => getConversations().then(setConversations).catch(fail), [fail]);

  useEffect(() => {
    reloadList();
  }, [reloadList]);

  useEffect(() => {
    if (id !== null && loadedId.current === id) {
      return;
    }

    let stale = false;

    loadedId.current = null;
    setActive(null);
    setApplied([]);
    setError(null);

    if (id !== null) {
      getConversation(id)
        .then((conversation) => {
          if (!stale) {
            loadedId.current = id;
            setActive(conversation);
          }
        })
        .catch(fail);
    }

    return () => {
      stale = true;
    };
  }, [id, fail, setError]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [active, busy]);

  async function remove(conversation: ConversationListItem) {
    if (!(await confirmFirst(`Delete "${conversation.title}"?`))) {
      return;
    }

    try {
      await deleteConversation(conversation.id);
      await reloadList();
      redirect(LIST);
    } catch (e) {
      fail(e);
    }
  }

  async function follow(turn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);

    try {
      await turn();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  // A turn can create or complete tasks, so re-read the conversation afterwards
  // rather than appending the reply locally.
  async function show(reply: ChatReply) {
    const conversation = await getConversation(reply.conversationId);

    loadedId.current = conversation.id;
    setMessage('');
    setApplied(reply.appliedToolCalls);
    setActive(conversation);
    await reloadList();
    redirect(href('chat', 'all', conversation.id));
  }

  function send(event: FormEvent) {
    event.preventDefault();
    follow(async () => show(await sendChatMessage(id, message, domainId)));
  }

  // With a conversation open, only its own turn. Otherwise any: the first turn
  // of a new one has no conversation yet to know it by.
  useRunningJob<ChatReply>(
    { chat: 'send' },
    (target) => id === null || target === id,
    (_, turn) => follow(turn),
    show,
  );

  const listed = conversations.find((conversation) => conversation.id === id);

  return (
    <Page
      actions={
        <button type="button" disabled={busy} onClick={() => navigate(href('chat', 'all', NEW))}>
          <Plus /> New chat
        </button>
      }
    >
      <Split
        open={item !== null}
        // Not the id: a new chat gets one with its first reply, and swapping
        // the pane out from under the keyboard then would lose the focus.
        detailKey="thread"
        backLabel="All chats"
        onBack={() => navigate(LIST)}
        list={
          conversations.length === 0 ? (
            <p className="empty">No chats yet. The first message names one.</p>
          ) : (
            conversations.map((conversation) => (
              <Item
                key={conversation.id}
                href={href('chat', 'all', conversation.id)}
                active={conversation.id === id}
                title={conversation.title}
                sub={`${conversation.messageCount} messages`}
                trail={shortDate(conversation.updatedAt)}
              />
            ))
          )
        }
      >
        <div className="thread">
          <header className="thread-head">
            <h2>{listed?.title ?? 'New chat'}</h2>
            {listed && (
              <button type="button" className="danger" disabled={busy} onClick={() => remove(listed)}>
                <Trash2 /> Delete
              </button>
            )}
          </header>

          <div className="messages">
            {id === null && !busy && <p className="empty">Ask for a plan, or tell it what you did.</p>}

            {active?.messages.map((entry) => (
              <div key={entry.id} className={`message ${entry.role}`}>
                {entry.content &&
                  (entry.role === 'user' ? <p>{entry.content}</p> : <Markdown>{entry.content}</Markdown>)}
                {toolNames(entry.toolCalls).length > 0 && (
                  <small>Used: {toolNames(entry.toolCalls).join(', ')}</small>
                )}
              </div>
            ))}

            {busy && (
              <>
                {/* Not known when the page was reloaded meanwhile. */}
                {message !== '' && (
                  <div className="message user">
                    <p>{message}</p>
                  </div>
                )}
                <p className="empty">Thinking…</p>
              </>
            )}

            {applied.length > 0 && (
              <ul className="rows applied">
                {applied.map((call, index) => (
                  <li key={index} className={call.isError ? 'error' : undefined}>
                    <span className="badge">{call.name}</span>
                    <span className="grow">{call.result}</span>
                  </li>
                ))}
              </ul>
            )}

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            <div ref={end} />
          </div>

          <form className="composer" onSubmit={send}>
            <select
              aria-label="Domain"
              value={domainId ?? ''}
              onChange={(e) => setDomainId(e.target.value === '' ? null : Number(e.target.value))}
            >
              <option value="">No domain</option>
              {domains.map((domain) => (
                <option key={domain.id} value={domain.id}>
                  {domain.name}
                </option>
              ))}
            </select>

            <input
              aria-label="Message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask or tell…"
              required
              maxLength={20000}
            />

            <button type="submit" disabled={busy}>
              <SendHorizontal /> Send
            </button>
          </form>
        </div>
      </Split>
    </Page>
  );
}
