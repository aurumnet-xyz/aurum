import { Chat } from '@/components/hub/chat';

export const metadata = { title: 'Chat' };

export default function ChatPage() {
  return (
    <>
      <h1>Chat</h1>
      <p className="hub-lede">Ask anything. Answers stream from your own OpenRouter account, straight from your browser. Nothing is saved: close the tab and the conversation is gone.</p>
      <Chat />
    </>
  );
}
