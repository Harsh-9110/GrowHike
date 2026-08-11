import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Bot, Send, Sparkles, User, RefreshCw, FileText } from "lucide-react";
import type { Stock } from "@shared/schema";

interface AIAgentChatProps {
  stock: Stock | null;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  suggestedActions?: string[];
  sources?: string[];
}

export default function AIAgentChat({ stock }: AIAgentChatProps) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: stock
        ? `Hello! I am your **GenAI Financial Analyst Agent**. Ask me anything about **${stock.name} (${stock.symbol})**, such as technical indicators, 7-day price forecasts, earnings catalysts, or buy/sell recommendations.`
        : `Hello! I am your **GROW HIKE GenAI Agent**. Select a stock from the sidebar or ask any market research question to receive RAG-augmented insights!`,
      suggestedActions: [
        'Forecast 7-Day Target',
        'Should I Buy or Sell?',
        'Analyze Technical Signals',
      ],
    },
  ]);

  const chatMutation = useMutation({
    mutationFn: async (userQuery: string) => {
      const updatedMessages = [...messages, { role: 'user' as const, content: userQuery }];
      const response = await fetch('/api/ai/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          stockId: stock?.id || stock?.symbol,
        }),
      });
      if (!response.ok) throw new Error('Agent failed to process query');
      return response.json();
    },
    onSuccess: (data, userQuery) => {
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: userQuery },
        {
          role: 'assistant',
          content: data.content,
          suggestedActions: data.suggestedActions,
          sources: data.sources,
        },
      ]);
    },
  });

  const handleSend = (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || chatMutation.isPending) return;
    setInput('');
    chatMutation.mutate(text);
  };

  return (
    <Card className="flex flex-col h-[520px] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm">
      <CardHeader className="py-3 px-4 border-b border-gray-200 dark:border-gray-700 flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-green-700 dark:text-green-400">
          <Bot className="h-5 w-5 text-green-600 animate-pulse" />
          GenAI Financial Agent
        </CardTitle>
        {stock && (
          <Badge variant="outline" className="text-xs bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-300">
            {stock.symbol} Context Active
          </Badge>
        )}
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
            )}

            <div
              className={`max-w-[82%] rounded-xl p-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-green-600 text-white rounded-br-none'
                  : 'bg-gray-100 dark:bg-gray-700/70 text-gray-800 dark:text-gray-100 rounded-bl-none'
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.content}</div>

              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-600 flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                  <FileText className="h-3 w-3" />
                  <span>RAG Sources: {msg.sources.join(', ')}</span>
                </div>
              )}

              {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {msg.suggestedActions.map((action, aIdx) => (
                    <Button
                      key={aIdx}
                      variant="outline"
                      size="sm"
                      onClick={() => handleSend(action)}
                      className="text-xs py-1 h-7 bg-white dark:bg-gray-800 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800 hover:bg-green-50"
                    >
                      {action}
                    </Button>
                  ))}
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 text-xs font-bold">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}

        {chatMutation.isPending && (
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 italic">
            <RefreshCw className="h-3 w-3 animate-spin text-green-600" />
            GenAI Agent analyzing structured metrics & RAG context...
          </div>
        )}
      </CardContent>

      <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={stock ? `Ask AI about ${stock.symbol}...` : "Ask AI about stocks or market..."}
            className="flex-1 text-sm"
          />
          <Button
            type="submit"
            disabled={chatMutation.isPending || !input.trim()}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </Card>
  );
}
