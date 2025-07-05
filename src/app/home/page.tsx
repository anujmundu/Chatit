"use client";
import { useEffect, useState, useRef } from "react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { UserIcon, Plus, Send, Search, LogOut } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface User {
  id: string;
  name?: string;
  email: string;
}

interface Message {
  id: string;
  content: string;
  sender: { id: string; name?: string; email: string };
  createdAt: string;
}

interface Chat {
  id: string;
  userA: User;
  userB: User;
  messages: Message[];
}

interface AIMessage {
  id: string;
  content: string;
  sender: "user" | "ai";
  createdAt: string;
}

function getInitials(user: { name?: string; email: string }) {
  if (user.name && user.name.trim().length > 0) {
    return user.name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  }
  return user.email?.[0]?.toUpperCase() || "U";
}

function formatTime(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInHours = Math.floor(
    (now.getTime() - date.getTime()) / (1000 * 60 * 60)
  );

  if (diffInHours < 1) return "now";
  if (diffInHours < 24) return `about ${diffInHours} hours ago`;
  return `${Math.floor(diffInHours / 24)} days ago`;
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aiMessages, setAIMessages] = useState<AIMessage[]>([]);
  const [aiInput, setAIInput] = useState("");
  const [aiLoading, setAILoading] = useState(false);
  const aiChatId = "ai-assistant";
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const aiChatSelected = selectedChatId === aiChatId;
  const chatSelected = chats.find((c) => c.id === selectedChatId) || null;
  const chatList = chats;
  const aiChatRef = useRef<HTMLDivElement>(null);
  const [pendingChatUser, setPendingChatUser] = useState<User | null>(null);

  useEffect(() => {
    if (aiChatSelected && aiChatRef.current) {
      aiChatRef.current.scrollTop = aiChatRef.current.scrollHeight;
    }
  }, [aiMessages, aiChatSelected]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, usersRes, chatsRes] = await Promise.all([
          axios.get("/api/v1/user/profile"),
          axios.get("/api/v1/user/all"),
          axios.get("/api/v1/chat"),
        ]);
        setUser(profileRes.data.user);
        setUsers(usersRes.data.users);
        setChats(chatsRes.data.chats);
      } catch (e) {
        window.location.href = "/auth/signin";
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSend = async () => {
    if (!message.trim() || !selectedChat || !user) return;
    try {
      await axios.post("/api/v1/chat", {
        message,
        receiverId:
          selectedChat.userA.id === user.id
            ? selectedChat.userB.id
            : selectedChat.userA.id,
      });
      const chatsRes = await axios.get("/api/v1/chat");
      setChats(chatsRes.data.chats);
      const updated = chatsRes.data.chats.find(
        (c: Chat) => c.id === selectedChat.id
      );
      setSelectedChat(updated);
      setMessage("");
    } catch (e) {}
  };

  const handleStartChat = async (otherUser: User) => {
    if (!user) return;
    try {
      await axios.post("/api/v1/chat", {
        message: "hi",
        receiverId: otherUser.id,
      });
      const chatsRes = await axios.get("/api/v1/chat");
      setChats(chatsRes.data.chats);
      setShowNewChat(false);
    } catch (e) {}
  };

  const handleSendAI = async () => {
    if (!aiInput.trim()) return;
    const userMsg: AIMessage = {
      id: Math.random().toString(36),
      content: aiInput,
      sender: "user",
      createdAt: new Date().toISOString(),
    };
    setAIMessages((msgs) => [...msgs, userMsg]);
    setAIInput("");
    setAILoading(true);
    try {
      const res = await axios.post("/api/v1/chat/ai", { prompt: aiInput });
      const aiMsg: AIMessage = {
        id: Math.random().toString(36),
        content: res.data.response || "(No response)",
        sender: "ai",
        createdAt: new Date().toISOString(),
      };
      setAIMessages((msgs) => [...msgs, aiMsg]);
    } catch {
      setAIMessages((msgs) => [
        ...msgs,
        {
          id: Math.random().toString(36),
          content: "AI error.",
          sender: "ai",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setAILoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post("/api/v1/auth/logout");
    } catch {}
    window.location.href = "/auth/signin";
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900">
      {/* Sidebar */}
      <aside className="w-80 bg-gray-800/40 backdrop-blur-sm border-r border-gray-700/50 flex flex-col h-full">
        {/* User Profile Header */}
        <div className="p-6 border-b border-gray-700/50">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
              {user ? getInitials(user) : <UserIcon size={24} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-white truncate">
                {user?.name || user?.email?.split("@")[0] || "User"}
              </div>
              <div className="text-sm text-gray-400 truncate">
                {user?.email}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-white transition-colors p-1"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="w-full bg-gray-700/50 border border-gray-600 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all text-sm"
              placeholder="Search conversations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* New Chat Button */}
        <div className="px-4 pb-4">
          <Button
            onClick={() => setShowNewChat(true)}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-medium py-2 rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
          >
            <Plus size={18} /> New Chat
          </Button>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {/* AI Assistant */}
          <div
            className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-700/30 transition-colors ${
              aiChatSelected ? "bg-gray-700/50" : ""
            }`}
            onClick={() => setSelectedChatId(aiChatId)}
          >
            <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold">
              A
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-white">AI Assistant</div>
              <div className="text-xs text-gray-400 truncate">
                {aiMessages.length > 0
                  ? formatTime(aiMessages[aiMessages.length - 1].createdAt)
                  : "Chat with Gemini AI"}
              </div>
            </div>
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          </div>

          {/* User Chats */}
          {chatList.length === 0 && !aiChatSelected && (
            <div className="p-4 text-gray-400 text-center text-sm">
              No chats yet
            </div>
          )}
          {chatList
            .filter((chat) => {
              const other =
                chat.userA.id === user?.id ? chat.userB : chat.userA;
              const searchTerm = search.toLowerCase();
              return (
                other.name?.toLowerCase().includes(searchTerm) ||
                other.email.toLowerCase().includes(searchTerm)
              );
            })
            .map((chat) => {
              const other =
                chat.userA.id === user?.id ? chat.userB : chat.userA;
              const lastMessage = chat.messages[chat.messages.length - 1];
              return (
                <div
                  key={chat.id}
                  className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-700/30 transition-colors ${
                    selectedChatId === chat.id ? "bg-gray-700/50" : ""
                  }`}
                  onClick={() => setSelectedChatId(chat.id)}
                >
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold">
                    {getInitials(other)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-white truncate">
                      {other.name || other.email.split("@")[0]}
                    </div>
                    <div className="text-xs text-gray-400 truncate">
                      {lastMessage
                        ? formatTime(lastMessage.createdAt)
                        : "No messages yet"}
                    </div>
                  </div>
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                </div>
              );
            })}
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col">
        {/* AI Assistant Chat */}
        {aiChatSelected ? (
          <div className="flex flex-col h-full">
            <div
              ref={aiChatRef}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              {aiMessages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center mb-6">
                    <UserIcon className="w-10 h-10 text-white" />
                  </div>
                  <h1 className="text-3xl font-bold text-white mb-4">
                    AI Assistant
                  </h1>
                  <p className="text-gray-300 mb-8 max-w-md">
                    Start a conversation with Gemini AI! Ask questions, get
                    help, or just chat.
                  </p>
                </div>
              )}
              {aiMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-3 shadow-lg ${
                      msg.sender === "user"
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white"
                        : "bg-gray-700/80 text-white"
                    }`}
                  >
                    {msg.sender === "ai" ? (
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    ) : (
                      <div className="text-sm break-words">{msg.content}</div>
                    )}
                  </div>
                </div>
              ))}
              {aiLoading && (
                <div className="flex justify-start">
                  <div className="max-w-xs rounded-2xl px-4 py-3 shadow-lg bg-gray-700/80 text-white opacity-70 animate-pulse">
                    <div className="text-sm">AI is typing...</div>
                  </div>
                </div>
              )}
            </div>
            <form
              className="p-4 border-t border-gray-700/50 bg-gray-800/40 backdrop-blur-sm"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendAI();
              }}
            >
              <div className="flex gap-3">
                <input
                  className="flex-1 bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="Ask something..."
                  value={aiInput}
                  onChange={(e) => setAIInput(e.target.value)}
                  disabled={aiLoading}
                />
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-6 py-3 rounded-lg transition-all duration-200 flex items-center gap-2"
                  disabled={!aiInput.trim() || aiLoading}
                >
                  <Send size={18} />
                </Button>
              </div>
            </form>
          </div>
        ) : chatSelected ? (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {chatSelected.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.sender.id === user?.id ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-3 shadow-lg ${
                      msg.sender.id === user?.id
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white"
                        : "bg-gray-700/80 text-white"
                    }`}
                  >
                    <div className="text-sm break-words">{msg.content}</div>
                  </div>
                </div>
              ))}
            </div>
            <form
              className="p-4 border-t border-gray-700/50 bg-gray-800/40 backdrop-blur-sm"
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
            >
              <div className="flex gap-3">
                <input
                  className="flex-1 bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="Type a message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-6 py-3 rounded-lg transition-all duration-200 flex items-center gap-2"
                  disabled={!message.trim()}
                >
                  <Send size={18} />
                </Button>
              </div>
            </form>
          </div>
        ) : pendingChatUser ? (
          // Pending Chat - this should come BEFORE the welcome screen
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  {getInitials(pendingChatUser)}
                </div>
                <div className="text-white text-lg mb-2">
                  {pendingChatUser.name || pendingChatUser.email}
                </div>
                <div className="text-gray-400">Start a new conversation</div>
              </div>
            </div>
            <form
              className="p-4 border-t border-gray-700/50 bg-gray-800/40 backdrop-blur-sm"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!message.trim() || !user) return;
                try {
                  await axios.post("/api/v1/chat", {
                    message,
                    receiverId: pendingChatUser.id,
                  });
                  const chatsRes = await axios.get("/api/v1/chat");
                  setChats(chatsRes.data.chats);
                  setPendingChatUser(null);
                  setMessage("");
                } catch {}
              }}
            >
              <div className="flex gap-3">
                <input
                  className="flex-1 bg-gray-700/50 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder={`Type a message to ${
                    pendingChatUser.name || pendingChatUser.email
                  }...`}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-6 py-3 rounded-lg transition-all duration-200 flex items-center gap-2"
                  disabled={!message.trim()}
                >
                  <Send size={18} />
                </Button>
              </div>
            </form>
          </div>
        ) : (
          // Welcome screen - this should be the last condition
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center mb-8">
              <UserIcon className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-4">
              Welcome to ChatApp
            </h1>
            <p className="text-gray-300 mb-8 max-w-md">
              Select a conversation to start messaging or create a new chat
            </p>
            <Button
              onClick={() => setShowNewChat(true)}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-medium px-8 py-3 rounded-lg transition-all duration-200 transform hover:scale-105 flex items-center gap-2"
            >
              <Plus size={18} /> Start New Chat
            </Button>
          </div>
        )}

        {/* New Chat Modal */}
        {showNewChat && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-gray-800/90 backdrop-blur-sm border border-gray-700/50 p-8 rounded-2xl shadow-2xl w-full max-w-md mx-4">
              <div className="font-semibold text-xl mb-6 text-center text-white">
                Start New Chat
              </div>
              <div className="flex flex-col gap-3 max-h-60 overflow-y-auto">
                {users
                  .filter((u) => u.id !== user?.id)
                  .map((u) => (
                    <button
                      key={u.id}
                      onClick={() => {
                        const existingChat = chats.find(
                          (c) =>
                            (c.userA.id === user?.id && c.userB.id === u.id) ||
                            (c.userB.id === user?.id && c.userA.id === u.id)
                        );
                        if (existingChat) {
                          setSelectedChatId(existingChat.id);
                          setPendingChatUser(null);
                        } else {
                          setPendingChatUser(u);
                          setSelectedChatId(null);
                        }
                        setShowNewChat(false);
                      }}
                      className="flex items-center gap-3 p-3 rounded-lg bg-gray-700/50 hover:bg-gray-700/70 transition-colors text-left"
                    >
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold">
                        {getInitials(u)}
                      </div>
                      <div className="text-white">{u.name || u.email}</div>
                    </button>
                  ))}
              </div>
              <Button
                onClick={() => setShowNewChat(false)}
                className="mt-6 w-full bg-gray-700/50 hover:bg-gray-700/70 text-white border border-gray-600"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
