import { useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const SUGGESTIONS = [
  "What departments are available?",
  "How do I submit an admission inquiry?",
  "How can I track my inquiry?",
  "Tell me about the AI and ML department.",
];

export default function AdmissionChatbot({ token }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm your Smart Campus Admission Assistant. Ask me about departments, campus information, or the admission inquiry process.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(value = input) {
    const message = value.trim();

    if (!message || loading) return;

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    const previousMessages = messages.slice(1);
    const updatedMessages = [...messages, { role: "user", content: message }];

    setMessages(updatedMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/admission-chatbot/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message,
          history: previousMessages.slice(-8),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to get a response. Please try again.",
        );
      }

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.answer,
        },
      ]);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  return (
    <section className="ac-chat">
      <div className="ac-chat-header">
        <div className="ac-chat-avatar">AI</div>
        <div>
          <h2>Admission Assistant</h2>
          <p>
            <span className="ac-online-dot" />
            Smart Campus · AI powered assistance
          </p>
        </div>
        <span className="ac-chat-tag">ASSISTANT</span>
      </div>

      <div className="ac-chat-welcome">
        <span className="ac-eyebrow">YOUR CAMPUS GUIDE</span>
        <h3>How can I help you today?</h3>
        <p>
          Explore departments, understand the inquiry process, and get guidance
          about the campus.
        </p>

        <div className="ac-suggestions">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(suggestion)}
            >
              {suggestion}
              <span>↗</span>
            </button>
          ))}
        </div>
      </div>

      <div className="ac-chat-messages">
        {messages.map((message, index) => (
          <div
            key={`${index}-${message.role}`}
            className={`ac-message-row ${
              message.role === "user" ? "ac-user-row" : ""
            }`}
          >
            {message.role === "assistant" && (
              <div className="ac-message-avatar">AI</div>
            )}

            <div
              className={`ac-message ${
                message.role === "user"
                  ? "ac-user-message"
                  : "ac-assistant-message"
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="ac-message-row">
            <div className="ac-message-avatar">AI</div>
            <div className="ac-message ac-assistant-message ac-typing">
              Thinking<span>.</span>
              <span>.</span>
              <span>.</span>
            </div>
          </div>
        )}
      </div>

      {error && <div className="ac-chat-error">{error}</div>}

      <form
        className="ac-chat-input-area"
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage();
        }}
      >
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything about admissions or campus..."
          rows={2}
          maxLength={2000}
          disabled={loading}
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
        >
          {loading ? "..." : "↑"}
        </button>
      </form>

      <p className="ac-chat-footnote">
        AI responses may require verification. Official admission information
        should be confirmed with the admission office.
      </p>

      <style>{`
        .ac-chat {
          background: #fff;
          border: 1px solid #e5eaf2;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 12px 40px rgba(25, 45, 80, .07);
          color: #17243b;
        }

        .ac-chat-header {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 20px 24px;
          background: linear-gradient(115deg, #101f42, #174c79);
          color: white;
        }

        .ac-chat-avatar,
        .ac-message-avatar {
          width: 40px;
          height: 40px;
          flex: 0 0 40px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          background: linear-gradient(135deg, #55c7e8, #6685f4);
          color: white;
          font-weight: 800;
          font-size: 13px;
        }

        .ac-chat-header h2 {
          margin: 0 0 5px;
          font-size: 17px;
        }

        .ac-chat-header p {
          margin: 0;
          color: #d5e4f7;
          font-size: 12px;
        }

        .ac-online-dot {
          display: inline-block;
          width: 7px;
          height: 7px;
          margin-right: 6px;
          border-radius: 50%;
          background: #55e0a2;
        }

        .ac-chat-tag {
          margin-left: auto;
          border: 1px solid #ffffff40;
          border-radius: 20px;
          padding: 6px 10px;
          font-size: 9px;
          letter-spacing: 1px;
        }

        .ac-chat-welcome {
          padding: 24px 25px 18px;
          background: #f7faff;
          border-bottom: 1px solid #e8edf5;
        }

        .ac-eyebrow {
          color: #3275b9;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .ac-chat-welcome h3 {
          margin: 8px 0;
          font-size: 22px;
        }

        .ac-chat-welcome p {
          margin: 0;
          color: #68778d;
          font-size: 13px;
          line-height: 1.6;
        }

        .ac-suggestions {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          margin-top: 17px;
        }

        .ac-suggestions button {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border: 1px solid #dce6f2;
          border-radius: 10px;
          background: white;
          color: #294b70;
          cursor: pointer;
          font-size: 12px;
          text-align: left;
        }

        .ac-suggestions button:hover {
          border-color: #478dcc;
          background: #f0f7ff;
        }

        .ac-suggestions button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .ac-suggestions button span {
          color: #3988c8;
        }

        .ac-chat-messages {
          display: flex;
          flex-direction: column;
          gap: 17px;
          min-height: 230px;
          max-height: 430px;
          overflow-y: auto;
          padding: 22px 24px;
          background: #fff;
        }

        .ac-message-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;
        }

        .ac-user-row {
          justify-content: flex-end;
        }

        .ac-message-avatar {
          width: 30px;
          height: 30px;
          flex-basis: 30px;
          border-radius: 10px;
          font-size: 10px;
        }

        .ac-message {
          max-width: min(78%, 570px);
          padding: 12px 15px;
          border-radius: 14px;
          font-size: 13px;
          line-height: 1.65;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .ac-assistant-message {
          background: #f0f4fa;
          color: #263b57;
          border-top-left-radius: 4px;
        }

        .ac-user-message {
          background: #1d568c;
          color: white;
          border-top-right-radius: 4px;
        }

        .ac-typing span {
          animation: ac-blink 1s infinite;
        }

        .ac-typing span:nth-child(2) {
          animation-delay: .2s;
        }

        .ac-typing span:nth-child(3) {
          animation-delay: .4s;
        }

        @keyframes ac-blink {
          0%, 80%, 100% { opacity: .2; }
          40% { opacity: 1; }
        }

        .ac-chat-error {
          margin: 0 22px 12px;
          padding: 10px 13px;
          border-radius: 9px;
          background: #fff1f0;
          color: #a63832;
          font-size: 12px;
        }

        .ac-chat-input-area {
          display: flex;
          align-items: flex-end;
          gap: 12px;
          padding: 15px 20px;
          border-top: 1px solid #e8edf4;
        }

        .ac-chat-input-area textarea {
          flex: 1;
          resize: vertical;
          min-height: 44px;
          max-height: 110px;
          padding: 12px 14px;
          border: 1px solid #dce4ef;
          border-radius: 11px;
          outline: none;
          font: inherit;
          font-size: 13px;
        }

        .ac-chat-input-area textarea:focus {
          border-color: #438dca;
          box-shadow: 0 0 0 3px #438dca18;
        }

        .ac-chat-input-area button {
          width: 44px;
          height: 44px;
          border: 0;
          border-radius: 12px;
          background: #195b91;
          color: white;
          font-size: 24px;
          cursor: pointer;
        }

        .ac-chat-input-area button:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .ac-chat-footnote {
          margin: 0;
          padding: 0 22px 16px;
          color: #8793a4;
          font-size: 10px;
        }

        @media (max-width: 600px) {
          .ac-chat-header,
          .ac-chat-welcome {
            padding-left: 16px;
            padding-right: 16px;
          }

          .ac-chat-tag {
            display: none;
          }

          .ac-chat-messages {
            padding: 17px 13px;
          }

          .ac-message {
            max-width: 88%;
          }
        }
      `}</style>
    </section>
  );
}
